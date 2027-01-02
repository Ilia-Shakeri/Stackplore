package inference

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"os"
	"strconv"
	"testing"

	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

const (
	candidateBatchCount   = 5
	candidateBatchSize    = 12
	candidateOutputTokens = 512
)

type candidateMeasurement struct {
	seedMeasurement
	CitedEvidenceIDs []string     `json:"cited_evidence_ids"`
	Review           *claimReview `json:"review"`
	answer           port.Answer
}

// Measure public candidate coverage while leaving release acceptance open.
func TestPinnedCandidateEvaluationIntegration(t *testing.T) {
	if os.Getenv("STACKPLORE_TEST_CANDIDATE_EVALUATION") != "true" {
		t.Skip("hosted candidate evaluation is not configured")
	}
	batch := candidateBatchNumber()
	if batch == 0 {
		t.Fatal("candidate_evaluation.configuration")
	}
	data := readEvaluationFile(t, "release/corpus.candidate.json")
	scenarios := candidateBatch(data, os.Getenv("STACKPLORE_TEST_CANDIDATE_SHA256"), batch)
	if len(scenarios) != candidateBatchSize {
		t.Fatal("candidate_evaluation.corpus")
	}
	local := pinnedIntegrationLocal(t)
	rows := make([]candidateMeasurement, 0, 2*len(scenarios))
	defer clear(rows[:cap(rows)])
	runEvaluation(t, local, scenarios, 1, candidateOutputTokens, func(row candidateMeasurement) {
		rows = append(rows, row)
	})
	// Finish generation before the isolated scorer sees any expected assertions.
	reviewCandidateAnswers(t, local, rows, data, batch)
	for _, row := range rows {
		encoded, err := json.Marshal(row)
		if err != nil {
			t.Fatal("candidate_evaluation.metadata")
		}
		t.Logf("candidate_measurement=%s", encoded)
	}
}

func candidateBatchNumber() int {
	if !hostedEvaluation() || os.Getenv("GITHUB_WORKFLOW") != "stage8-quality" ||
		os.Getenv("STACKPLORE_TEST_INFERENCE_CALL_TIMEOUT") != "40s" ||
		os.Getenv("STACKPLORE_TEST_SEED_EVALUATION") != "" || os.Getenv("STACKPLORE_TEST_SEED_PASS") != "" ||
		os.Getenv("STACKPLORE_TEST_SEED_OUTPUT_TOKENS") != "" ||
		os.Getenv("STACKPLORE_TEST_CANDIDATE_OUTPUT_TOKENS") != strconv.Itoa(candidateOutputTokens) {
		return 0
	}
	raw := os.Getenv("STACKPLORE_TEST_CANDIDATE_BATCH")
	batch, err := strconv.Atoi(raw)
	if err != nil || batch < 1 || batch > candidateBatchCount || strconv.Itoa(batch) != raw {
		return 0
	}
	return batch
}

func candidateBatch(data []byte, digest string, batch int) []evaluationScenario {
	if batch < 1 || batch > candidateBatchCount || len(data) > maxEvaluationBytes {
		return nil
	}
	sum := sha256.Sum256(data)
	if hex.EncodeToString(sum[:]) != digest {
		return nil
	}
	scenarios := decodeEvaluationScenarios(data)
	if len(scenarios) != candidateBatchCount*candidateBatchSize {
		return nil
	}
	start := (batch - 1) * candidateBatchSize
	end := start + candidateBatchSize
	return scenarios[start:end:end]
}
