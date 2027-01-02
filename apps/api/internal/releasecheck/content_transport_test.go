package releasecheck

import (
	"bufio"
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"net"
	"net/http"
	"net/netip"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
	local "github.com/Ilia-Shakeri/stackplore/apps/api/internal/provider/inference"
)

const contentAlias = "sha256-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
const contentHost = "processor.invalid"

type contentReply struct {
	status      int
	cancel      bool
	guideAsFact bool
	location    string
	body        []byte
	addresses   []netip.Addr
}

// Both transport ports are in memory. An unexpected address or path fails
// before any reply, even for an attempted redirect or fallback.
type contentBackend struct {
	*local.Local
	reply                  contentReply
	request                inference.Request
	lookups, dials, served atomic.Int32
	err                    error
	cancel                 context.CancelFunc
}

func newContentBackend(t *testing.T, reply contentReply, request inference.Request) *contentBackend {
	t.Helper()
	wire := &contentBackend{reply: reply, request: request}
	digest := sha256.Sum256([]byte("fixture"))
	profile := local.Profile{
		ID: "fixture", Origin: "http://" + contentHost, ApprovedAddresses: []netip.Addr{netip.MustParseAddr("127.0.0.1")},
		ExpectedAlias: contentAlias, ExpectedBuild: "fixture", ExpectedTemplateSHA256: hex.EncodeToString(digest[:]),
		ExpectedContextTokens: 20480, Generation: 1,
	}
	adapter, err := local.NewLocal(profile, local.Options{Resolver: wire, Dialer: wire, Timeout: 3 * time.Second})
	if err != nil {
		t.Fatal("releasecheck.content_profile")
	}
	wire.Local = adapter
	return wire
}

func (wire *contentBackend) Generate(ctx context.Context, input inference.CountedInput, limit int) (inference.Generated, error) {
	generated, err := wire.Local.Generate(ctx, input, limit)
	wire.err = err
	if wire.cancel != nil {
		wire.cancel()
	}
	return generated, err
}

func (wire *contentBackend) LookupNetIP(ctx context.Context, network, host string) ([]netip.Addr, error) {
	attempt := wire.lookups.Add(1)
	if ctx.Err() != nil || network != "ip" || host != contentHost || attempt > 7 {
		return nil, inference.ErrUnavailable
	}
	if attempt == 7 && len(wire.reply.addresses) > 0 {
		return wire.reply.addresses, nil
	}
	return []netip.Addr{netip.MustParseAddr("127.0.0.1")}, nil
}

func (wire *contentBackend) DialContext(ctx context.Context, network, address string) (net.Conn, error) {
	attempt := wire.dials.Add(1)
	if ctx.Err() != nil || network != "tcp" || address != "127.0.0.1:80" || attempt > 7 {
		return nil, inference.ErrUnavailable
	}
	client, server := net.Pipe()
	go wire.serve(server, attempt)
	return client, nil
}

func (wire *contentBackend) complete() bool {
	// Count verifies two identity endpoints, formats and tokenizes. Generate
	// rechecks both and dispatches once unless DNS blocked the last request.
	expected := int32(7)
	if len(wire.reply.addresses) > 0 {
		expected--
	}
	return wire.lookups.Load() == 7 && wire.dials.Load() == expected && wire.served.Load() == expected
}

func (wire *contentBackend) serve(conn net.Conn, attempt int32) {
	defer conn.Close()
	if conn.SetDeadline(time.Now().Add(3*time.Second)) != nil {
		return
	}
	req, err := http.ReadRequest(bufio.NewReader(io.LimitReader(conn, 1<<20)))
	if err != nil {
		return
	}
	defer req.Body.Close()
	routes := [...]string{"GET /v1/models", "GET /props", "POST /apply-template", "POST /tokenize", "GET /v1/models", "GET /props", "POST /completion"}
	if req.Host != contentHost || req.Method+" "+req.RequestURI != routes[attempt-1] {
		return
	}
	status := http.StatusOK
	header := http.Header{"Content-Type": []string{"application/json"}}
	var body []byte
	switch req.RequestURI {
	case "/v1/models":
		body = []byte(`{"data":[{"id":"` + contentAlias + `"}]}`)
	case "/props":
		body = []byte(`{"build_info":"fixture","chat_template":"fixture","total_slots":1,"default_generation_settings":{"n_ctx":20480}}`)
	case "/apply-template":
		if !wire.templateMatches(req.Body) {
			return
		}
		body = []byte(`{"prompt":"fixture"}`)
	case "/tokenize":
		var prompt struct{ Content string }
		if json.NewDecoder(req.Body).Decode(&prompt) != nil || prompt.Content != "fixture" {
			return
		}
		body = []byte(`{"tokens":[1]}`)
	case "/completion":
		var call struct {
			Limit  int     `json:"n_predict"`
			Prompt []int32 `json:"prompt"`
			Stream bool    `json:"stream"`
		}
		if json.NewDecoder(req.Body).Decode(&call) != nil || call.Limit != wire.request.OutputLimit || call.Stream || len(call.Prompt) != 1 || call.Prompt[0] != 1 {
			return
		}
		body = wire.reply.body
		if wire.reply.status != 0 {
			status = wire.reply.status
		}
		if wire.reply.location != "" {
			header.Set("Location", wire.reply.location)
		}
	}
	wire.served.Add(1)
	response := http.Response{StatusCode: status, ProtoMajor: 1, ProtoMinor: 1, Header: header, Close: true, ContentLength: int64(len(body)), Body: io.NopCloser(bytes.NewReader(body))}
	_ = response.Write(conn)
}

func (wire *contentBackend) templateMatches(body io.Reader) bool {
	var template struct {
		Messages []struct{ Role, Content string }
	}
	if json.NewDecoder(body).Decode(&template) != nil || len(template.Messages) != 2 || template.Messages[0].Role != "system" || template.Messages[1].Role != "user" {
		return false
	}
	var input struct {
		Question, Locale string
		Evidence         []struct {
			ID   string
			Text json.RawMessage
		}
		Guidance []struct{ ID, Excerpt string }
	}
	if json.Unmarshal([]byte(template.Messages[1].Content), &input) != nil || input.Question != wire.request.Question || input.Locale != wire.request.Locale {
		return false
	}
	system := template.Messages[0].Content
	original := wire.request.Evidence[0]
	if strings.Contains(system, input.Question) || strings.Contains(system, original.Text) {
		return false
	}
	var document struct {
		Records []struct {
			Guidance struct{ Excerpt string }
			Log      struct{ Message string }
		}
	}
	structured := json.Unmarshal([]byte(original.Text), &document) == nil && len(document.Records) == 1
	if original.Guidance {
		if !structured || len(input.Evidence) != 0 || len(input.Guidance) != 1 || input.Guidance[0].ID != "g1" {
			return false
		}
		excerpt := document.Records[0].Guidance.Excerpt
		return excerpt != "" && input.Guidance[0].Excerpt == excerpt && !strings.Contains(system, excerpt)
	}
	if len(input.Guidance) != 0 || len(input.Evidence) != 1 || input.Evidence[0].ID != "e1" {
		return false
	}
	if !structured {
		var opaque string
		return json.Unmarshal(input.Evidence[0].Text, &opaque) == nil && opaque == original.Text
	}
	if message := document.Records[0].Log.Message; message != "" {
		encoded, err := json.Marshal(message)
		return err == nil && bytes.Contains(input.Evidence[0].Text, encoded) && !strings.Contains(system, message)
	}
	return true
}
