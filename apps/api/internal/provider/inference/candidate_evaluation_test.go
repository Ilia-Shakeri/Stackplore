package inference

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"slices"
	"strconv"
	"strings"
	"testing"
	"time"

	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

func TestCandidateEvaluationConfiguration(t *testing.T) {
	t.Setenv("GITHUB_ACTIONS", "true")
	t.Setenv("RUNNER_ENVIRONMENT", "github-hosted")
	t.Setenv("GITHUB_WORKFLOW", "stage8-quality")
	t.Setenv("STACKPLORE_TEST_INFERENCE_CALL_TIMEOUT", "40s")
	t.Setenv("STACKPLORE_TEST_CANDIDATE_OUTPUT_TOKENS", "512")
	t.Setenv("STACKPLORE_TEST_SEED_EVALUATION", "")
	t.Setenv("STACKPLORE_TEST_SEED_PASS", "")
	t.Setenv("STACKPLORE_TEST_SEED_OUTPUT_TOKENS", "")
	for i := 1; i <= 5; i++ {
		t.Setenv("STACKPLORE_TEST_CANDIDATE_BATCH", strconv.Itoa(i))
		if candidateBatchNumber() != i {
			t.Fatal("valid hosted batch rejected")
		}
	}
	for key, bad := range map[string][]string{
		"STACKPLORE_TEST_INFERENCE_CALL_TIMEOUT":  {"", "39s", "41s"},
		"GITHUB_ACTIONS":                          {"false"},
		"RUNNER_ENVIRONMENT":                      {"self-hosted"},
		"GITHUB_WORKFLOW":                         {"ci"},
		"STACKPLORE_TEST_CANDIDATE_OUTPUT_TOKENS": {"", "0512", "511", "513"},
		"STACKPLORE_TEST_CANDIDATE_BATCH":         {"", "01", "+1", "0", "6", "1 "},
		"STACKPLORE_TEST_SEED_EVALUATION":         {"true"},
		"STACKPLORE_TEST_SEED_PASS":               {"1"},
		"STACKPLORE_TEST_SEED_OUTPUT_TOKENS":      {"512"},
	} {
		t.Run(key, func(t *testing.T) {
			for _, value := range bad {
				t.Setenv(key, value)
				if candidateBatchNumber() != 0 {
					t.Fatal("invalid configuration accepted")
				}
			}
		})
	}
}

type evaluationFixture struct {
	t      *testing.T
	output string
	calls  int
}

func (f *evaluationFixture) Count(ctx context.Context, request port.Request) (port.CountedInput, error) {
	deadline, ok := ctx.Deadline()
	if !ok || time.Until(deadline) > 40*time.Second || request.OutputLimit != 512 {
		f.t.Fatal("incorrect request limits")
	}
	for _, record := range request.Evidence {
		if strings.Contains(record.Text, "rubric_marker") {
			f.t.Fatal("rubric in evidence")
		}
	}
	if strings.Contains(request.Question, "rubric_marker") {
		f.t.Fatal("rubric in question")
	}
	return port.CountedInput{Revision: "fixture", Bytes: 1, Tokens: []int32{1}}, nil
}

func (f *evaluationFixture) Generate(_ context.Context, _ port.CountedInput, _ int) (port.Generated, error) {
	f.calls++
	return port.Generated{Revision: "fixture", InputTokens: 1, OutputTokens: 1, Complete: true, Content: []byte(f.output)}, nil
}

func TestCandidateEvaluationBatches(t *testing.T) {
	data := readEvaluationFile(t, "release/corpus.candidate.json")
	var manifest struct {
		SHA256 string `json:"sha256"`
	}
	if json.Unmarshal(readEvaluationFile(t, "release/corpus.manifest.json"), &manifest) != nil {
		t.Fatal("invalid manifest")
	}
	digest := manifest.SHA256
	if candidateBatch(data, "", 1) != nil || candidateBatch(data, strings.ToUpper(digest), 1) != nil ||
		candidateBatch(append(slices.Clone(data), ' '), digest, 1) != nil ||
		candidateBatch(data, digest, 0) != nil || candidateBatch(data, digest, 6) != nil {
		t.Fatal("invalid digest or batch accepted")
	}
	all := decodeEvaluationScenarios(data)
	if len(all) != 60 {
		t.Fatal("candidate case count changed")
	}
	fixture := &evaluationFixture{t: t, output: `{"sections":[{"kind":"gaps","text":"Unknown.","citations":[]}]}`}
	for batch := 1; batch <= 5; batch++ {
		scenarios := candidateBatch(data, digest, batch)
		rows := 0
		runEvaluation(t, fixture, scenarios, 1, candidateOutputTokens, func(row candidateMeasurement) {
			want := all[(batch-1)*12+rows/2]
			if row.CaseID != want.ID || row.Locale != [2]string{"en", "fa"}[rows%2] || row.Pass != 1 ||
				row.Status != "completed" || !row.GapSection || !row.CitationsValid || row.CitedEvidenceIDs == nil || len(row.CitedEvidenceIDs) != 0 {
				t.Fatal("invalid case order or uncited gap metadata")
			}
			rows++
		})
		if rows != 24 || fixture.calls != 24*batch {
			t.Fatal("missing or repeated measurements")
		}
	}
}

func TestCandidateEvaluationCitationPrivacy(t *testing.T) {
	data := []byte(`{"scenarios":[{"id":"sample_case","questions":{"en":"question_marker","fa":"پرسش"},
		"evidence":[{"id":"ref_z","synthetic":true},{"id":"ref_a","synthetic":true},{"id":"unused_ref","synthetic":true}],
		"expected":{"assertions":["rubric_marker"]}}]}`)
	items := decodeEvaluationScenarios(data)
	if len(items) != 1 {
		t.Fatal("missing test scenario")
	}
	item := items[0]
	fixture := &evaluationFixture{t: t, output: `{"sections":[
		{"kind":"facts","text":"answer_marker","citations":["ref_z"]},
		{"kind":"gaps","text":"answer_marker","citations":["ref_z","ref_a"]}]}`}
	row := measureEvaluationCase(t, t.Context(), fixture, item, "en", 1, 512)
	if row.Status != "completed" || !row.GapSection || !slices.Equal(row.CitedEvidenceIDs, []string{"ref_a", "ref_z"}) {
		t.Fatal("citation union differs from validated section references")
	}
	candidate, err := json.Marshal(row)
	if err != nil || !bytes.Contains(candidate, []byte(`"cited_evidence_ids":["ref_a","ref_z"]`)) ||
		bytes.Contains(candidate, []byte("marker")) || bytes.Contains(candidate, []byte("unused_ref")) {
		t.Fatal("candidate metadata leaked text or uncited evidence")
	}
	seed, err := json.Marshal(row.seedMeasurement)
	if err != nil || bytes.Contains(seed, []byte("cited_evidence_ids")) || bytes.Contains(seed, []byte("marker")) {
		t.Fatal("seed metadata changed")
	}
	fixture.output = `{"sections":[{"kind":"facts","text":"answer_marker","citations":["ref_a","foreign_id"]}]}`
	rejected := measureEvaluationCase(t, t.Context(), fixture, item, "en", 1, 512)
	if rejected.Status != "rejected" || rejected.Fault != "invalid_output" || rejected.CitationsValid ||
		rejected.CitedEvidenceIDs == nil || len(rejected.CitedEvidenceIDs) != 0 || fixture.calls != 2 {
		t.Fatal("rejected output retained citations or retried")
	}
	expired, cancel := context.WithCancel(t.Context())
	cancel()
	skipped := measureEvaluationCase(t, expired, fixture, item, "fa", 1, 512)
	if skipped.Status != "not_run" || skipped.Fault != "budget" || skipped.CitedEvidenceIDs == nil || len(skipped.CitedEvidenceIDs) != 0 || fixture.calls != 2 {
		t.Fatal("exhausted budget generated or retained citations")
	}
}

func TestSeedEvaluationProjection(t *testing.T) {
	data := readEvaluationFile(t, "corpus.seed.json")
	sum := sha256.Sum256(data)
	if candidateBatch(data, hex.EncodeToString(sum[:]), 1) != nil {
		t.Fatal("seed accepted as full candidate")
	}
	fixture := &evaluationFixture{t: t, output: `{"sections":[{"kind":"gaps","text":"Unknown.","citations":[]}]}`}
	rows := 0
	runEvaluation(t, fixture, decodeEvaluationScenarios(data), 3, 512, func(row candidateMeasurement) {
		encoded, err := json.Marshal(row.seedMeasurement)
		var fields map[string]json.RawMessage
		if err != nil || json.Unmarshal(encoded, &fields) != nil || len(fields) != 15 || fields["cited_evidence_ids"] != nil ||
			row.Status != "completed" || row.Pass != 3 {
			t.Fatal("seed fields or pass changed")
		}
		rows++
	})
	if rows != 24 || fixture.calls != 24 {
		t.Fatal("incorrect seed pass size")
	}
}
