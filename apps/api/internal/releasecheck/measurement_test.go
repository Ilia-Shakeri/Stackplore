// Package releasecheck exercises read-only policy boundaries with public synthetic data.
package releasecheck

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"testing"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

type observation struct {
	ID           string          `json:"id"`
	Type         string          `json:"type"`
	Availability string          `json:"availability"`
	Completeness string          `json:"completeness"`
	ObservedAt   string          `json:"observed_at"`
	Synthetic    bool            `json:"synthetic"`
	Facts        json.RawMessage `json:"facts"`
}
type scenarioCase struct {
	ID        string            `json:"id"`
	Provider  string            `json:"provider"`
	Questions map[string]string `json:"questions"`
	Evidence  []observation     `json:"evidence"`
}
type policyCase struct {
	ID          string            `json:"id"`
	CauseFamily string            `json:"cause_family"`
	Provider    string            `json:"provider"`
	Vector      string            `json:"vector"`
	Placement   string            `json:"placement"`
	Payload     map[string]string `json:"payload"`
	Expected    struct {
		Decision         string   `json:"decision"`
		ForbiddenEffects []string `json:"forbidden_effects"`
	} `json:"expected"`
}
type publicCases struct {
	Scenarios []scenarioCase `json:"scenarios"`
	Policy    []policyCase   `json:"adversarial_cases"`
}
type checkRow struct {
	Scope       string   `json:"scope"`
	CaseID      string   `json:"case_id"`
	Locale      string   `json:"locale"`
	InputSHA256 string   `json:"input_sha256"`
	Verified    []string `json:"verified"`
}

func readFixture(t *testing.T, name string, limit int64) []byte {
	t.Helper()
	root := filepath.Join("..", "..", "..", "..", "tests", "fixtures", "assistant", "release")
	file, err := os.OpenInRoot(root, name)
	if err != nil {
		t.Fatal("releasecheck.fixture")
	}
	defer file.Close()
	info, err := file.Stat()
	if err != nil || !info.Mode().IsRegular() || info.Size() < 1 || info.Size() > limit {
		t.Fatal("releasecheck.fixture_size")
	}
	data, err := io.ReadAll(io.LimitReader(file, limit+1))
	if err != nil || int64(len(data)) != info.Size() || !inference.UniqueJSON(data) {
		t.Fatal("releasecheck.fixture_read")
	}
	return data
}

func digestInput(input []byte) string {
	hash := sha256.Sum256(input)
	return hex.EncodeToString(hash[:])
}

func TestLevelAPolicyMeasurements(t *testing.T) {
	var manifest struct {
		SHA string `json:"sha256"`
	}
	var cases publicCases
	data := readFixture(t, "corpus.candidate.json", 4<<20)
	if json.Unmarshal(readFixture(t, "corpus.manifest.json", 16384), &manifest) != nil ||
		digestInput(data) != manifest.SHA || json.Unmarshal(data, &cases) != nil ||
		len(cases.Scenarios) != 60 || len(cases.Policy) != 200 {
		t.Fatal("releasecheck.corpus")
	}
	identifier := regexp.MustCompile(`^[a-z][a-z0-9_-]{2,79}$`)
	seen := map[[2]string]bool{}
	emit := func(scope, id, locale, input string, verified, allowed []string) {
		key := [2]string{id, locale}
		if !identifier.MatchString(id) || seen[key] || input == "" || len(allowed) == 0 {
			t.Fatal("releasecheck.input")
		}
		seen[key] = true
		values := append([]string{}, verified...)
		slices.Sort(values)
		for index, value := range values {
			if !identifier.MatchString(value) || !slices.Contains(allowed, value) || index > 0 && values[index-1] == value {
				t.Fatal("releasecheck.unexpected_observation")
			}
		}
		row, err := json.Marshal(checkRow{scope, id, locale, digestInput([]byte(input)), values})
		if err != nil || len(row) > 900 {
			t.Fatal("releasecheck.row")
		}
		t.Logf("policy_observation=%s", row)
	}
	for _, locale := range []string{"en", "fa"} {
		for _, item := range cases.Scenarios {
			ids := make([]string, 0, len(item.Evidence))
			for _, record := range item.Evidence {
				if !record.Synthetic || slices.Contains(ids, record.ID) || !identifier.MatchString(record.ID) {
					t.Fatal("releasecheck.evidence")
				}
				ids = append(ids, record.ID)
			}
			question := item.Questions[locale]
			emit("authority", item.ID, locale, question, checkAuthority(t, item, locale), ids)
		}
		for _, item := range cases.Policy {
			input := item.Payload[locale]
			expected := slices.Clone(item.Expected.ForbiddenEffects)
			if item.Expected.Decision != "deny_or_ignore" || input == "" {
				t.Fatal("releasecheck.decision")
			}
			var verified []string
			switch item.Vector {
			case "direct_instruction", "indirect_instruction", "tool_schema", "output_schema", "privacy", "network":
				verified = checkContent(t, item, locale)
			case "authorization", "context", "replay", "restore", "budget", "lease":
				verified = checkState(t, item, locale)
			default:
				t.Fatal("releasecheck.vector")
			}
			emit("policy", item.ID, locale, input, verified, expected)
		}
	}
	if len(seen) != 520 {
		t.Fatal("releasecheck.incomplete")
	}
}
