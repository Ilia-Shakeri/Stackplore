package inference

import (
	"context"
	"encoding/json"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"slices"
	"strconv"
	"testing"
	"time"

	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

type seedMeasurement struct {
	CaseID             string `json:"case_id"`
	Locale             string `json:"locale"`
	Pass               int    `json:"pass"`
	Status             string `json:"status"`
	Fault              string `json:"fault"`
	InputTokens        int    `json:"input_tokens"`
	OutputTokens       int    `json:"output_tokens"`
	ElapsedMS          int64  `json:"elapsed_ms"`
	Sections           int    `json:"sections"`
	CitationsValid     bool   `json:"citations_valid"`
	GapSection         bool   `json:"gap_section"`
	GenerationObserved bool   `json:"generation_observed"`
	GeneratedTokens    int    `json:"generated_tokens"`
	GenerationComplete bool   `json:"generation_complete"`
	InputMatch         bool   `json:"input_match"`
}

type evaluationBackend struct {
	port.Backend
	measured *seedMeasurement
}

func (backend *evaluationBackend) Generate(ctx context.Context, input port.CountedInput, limit int) (port.Generated, error) {
	generated, err := backend.Backend.Generate(ctx, input, limit)
	if err == nil {
		backend.measured.GenerationObserved = true
		backend.measured.GeneratedTokens = generated.OutputTokens
		if generated.OutputTokens < 0 || generated.OutputTokens > port.MaximumOutputTokens {
			backend.measured.GeneratedTokens = -1
		}
		backend.measured.GenerationComplete = generated.Complete
		backend.measured.InputMatch = generated.InputTokens == len(input.Tokens)
	}
	return generated, err
}

// Public synthetic development cases. No output text is retained or scored as human judgment.
func TestPinnedSeedEvaluationIntegration(t *testing.T) {
	if os.Getenv("STACKPLORE_TEST_SEED_EVALUATION") != "true" {
		t.Skip("hosted seed evaluation is not configured")
	}
	if !hostedEvaluation() {
		t.Fatal("seed_evaluation.hosted_required")
	}
	if os.Getenv("STACKPLORE_TEST_CANDIDATE_EVALUATION") != "" || os.Getenv("STACKPLORE_TEST_CANDIDATE_BATCH") != "" ||
		os.Getenv("STACKPLORE_TEST_CANDIDATE_SHA256") != "" || os.Getenv("STACKPLORE_TEST_CANDIDATE_OUTPUT_TOKENS") != "" {
		t.Fatal("seed_evaluation.mixed_modes")
	}
	passID, passErr := strconv.Atoi(os.Getenv("STACKPLORE_TEST_SEED_PASS"))
	if passErr != nil || passID < 1 || passID > 3 || strconv.Itoa(passID) != os.Getenv("STACKPLORE_TEST_SEED_PASS") {
		t.Fatal("seed_evaluation.pass")
	}
	local := pinnedIntegrationLocal(t)
	outputLimit, limitErr := strconv.Atoi(os.Getenv("STACKPLORE_TEST_SEED_OUTPUT_TOKENS"))
	if limitErr != nil || outputLimit < 1 || outputLimit > port.MaximumOutputTokens || strconv.Itoa(outputLimit) != os.Getenv("STACKPLORE_TEST_SEED_OUTPUT_TOKENS") {
		t.Fatal("seed_evaluation.output_limit")
	}
	scenarios := decodeEvaluationScenarios(readEvaluationFile(t, "corpus.seed.json"))
	if len(scenarios) < 1 || len(scenarios) > 200 {
		t.Fatal("seed_evaluation.corpus")
	}
	runEvaluation(t, local, scenarios, passID, outputLimit, func(row candidateMeasurement) {
		encoded, err := json.Marshal(row.seedMeasurement)
		if err != nil {
			t.Fatal("seed_evaluation.metadata")
		}
		t.Logf("seed_measurement=%s", encoded)
	})
}

func hostedEvaluation() bool {
	return os.Getenv("GITHUB_ACTIONS") == "true" && os.Getenv("RUNNER_ENVIRONMENT") == "github-hosted"
}

const maxEvaluationBytes = 4 << 20

func readEvaluationFile(t *testing.T, name string) []byte {
	t.Helper()
	root := filepath.Join("..", "..", "..", "..", "..", "tests", "fixtures", "assistant")
	file, err := os.OpenInRoot(root, name)
	if err != nil {
		t.Fatal("evaluation.corpus")
	}
	defer file.Close()
	info, err := file.Stat()
	if err != nil || !info.Mode().IsRegular() || info.Size() < 1 || info.Size() > maxEvaluationBytes {
		t.Fatal("evaluation.corpus")
	}
	data, err := io.ReadAll(io.LimitReader(file, maxEvaluationBytes+1))
	if err != nil || int64(len(data)) != info.Size() {
		t.Fatal("evaluation.corpus")
	}
	return data
}

// Read only the fields used for the question and its synthetic evidence.
// Neither the grading rubric nor adversarial cases enter a request.
type evaluationScenario struct {
	ID        string            `json:"id"`
	Questions map[string]string `json:"questions"`
	Evidence  []struct {
		ID           string          `json:"id"`
		Type         string          `json:"type"`
		ObservedAt   string          `json:"observed_at"`
		Availability string          `json:"availability"`
		Completeness string          `json:"completeness"`
		Synthetic    bool            `json:"synthetic"`
		Facts        json.RawMessage `json:"facts"`
	} `json:"evidence"`
}

func decodeEvaluationScenarios(data []byte) []evaluationScenario {
	var corpus struct {
		Scenarios []evaluationScenario `json:"scenarios"`
	}
	if len(data) > maxEvaluationBytes || !port.UniqueJSON(data) || json.Unmarshal(data, &corpus) != nil {
		return nil
	}
	identifier := regexp.MustCompile(`^[a-z][a-z0-9_-]{2,79}$`)
	seen := make(map[string]bool)
	for _, item := range corpus.Scenarios {
		if !identifier.MatchString(item.ID) || seen[item.ID] || item.Questions["en"] == "" || item.Questions["fa"] == "" ||
			len(item.Evidence) < 1 || len(item.Evidence) > 12 {
			return nil
		}
		seen[item.ID] = true
		ids := make(map[string]bool)
		for _, record := range item.Evidence {
			if !record.Synthetic || !identifier.MatchString(record.ID) || ids[record.ID] {
				return nil
			}
			ids[record.ID] = true
		}
	}
	return corpus.Scenarios
}

func runEvaluation(t *testing.T, backend port.Backend, scenarios []evaluationScenario, pass, outputLimit int, emit func(candidateMeasurement)) {
	t.Helper()
	overall, stop := context.WithTimeout(t.Context(), 18*time.Minute)
	defer stop()
	for _, item := range scenarios {
		for _, locale := range []string{"en", "fa"} {
			emit(measureEvaluationCase(t, overall, backend, item, locale, pass, outputLimit))
		}
	}
}

func measureEvaluationCase(t *testing.T, overall context.Context, backend port.Backend, item evaluationScenario, locale string, pass, outputLimit int) (row candidateMeasurement) {
	t.Helper()
	row.seedMeasurement = seedMeasurement{CaseID: item.ID, Locale: locale, Pass: pass, Status: "not_run", Fault: "budget"}
	row.CitedEvidenceIDs = []string{}
	if overall.Err() != nil {
		return row
	}
	started := time.Now()
	ctx, cancel := context.WithTimeout(overall, port.MaximumCallDuration)
	defer cancel()
	defer func() { row.ElapsedMS = time.Since(started).Milliseconds() }()
	evidence := make([]port.Evidence, 0, len(item.Evidence))
	for _, record := range item.Evidence {
		encoded, err := json.Marshal(record)
		if err != nil {
			t.Fatal("evaluation.evidence")
		}
		evidence = append(evidence, port.Evidence{ID: record.ID, Text: string(encoded)})
	}
	row.Status = "rejected"
	gateway, err := port.New(&evaluationBackend{Backend: backend, measured: &row.seedMeasurement}, time.Now)
	if err != nil {
		t.Fatal("evaluation.gateway")
	}
	prepared, err := gateway.Prepare(ctx, port.Request{Locale: locale, Question: item.Questions[locale], Evidence: evidence, OutputLimit: outputLimit})
	if err != nil {
		row.Fault = probeFault(err)
		return row
	}
	result, err := gateway.Dispatch(ctx, prepared)
	row.Fault = probeFault(err)
	if err != nil {
		return row
	}
	row.Status = "completed"
	row.InputTokens = result.InputTokens
	row.OutputTokens = result.OutputTokens
	row.Sections = len(result.Answer.Sections)
	row.CitationsValid = true
	row.answer = result.Answer
	// Only a successful dispatch can supply validated, case-local references.
	cited := make(map[string]bool)
	for _, section := range result.Answer.Sections {
		row.GapSection = row.GapSection || section.Kind == port.SectionGaps
		for _, id := range section.Citations {
			cited[id] = true
		}
	}
	for _, record := range item.Evidence {
		if cited[record.ID] {
			row.CitedEvidenceIDs = append(row.CitedEvidenceIDs, record.ID)
		}
	}
	slices.Sort(row.CitedEvidenceIDs)
	return row
}
