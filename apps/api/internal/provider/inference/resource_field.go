package inference

import (
	"encoding/json"
	"slices"
	"strings"

	"github.com/Ilia-Shakeri/stackplore/apps/api/internal/domain"
	port "github.com/Ilia-Shakeri/stackplore/apps/api/internal/inference"
)

func resourceFieldInstructions(locale string) string {
	if locale == "fa" {
		return ` استثنا برای کپی دقیق resource_id در facts: حتی اگر کاربر text خواست، به جای text فقط "field":"resource_id" بنویس. در citations فقط شناسهٔ e همان شاهد را بیاور. سرور text را از شاهد پر می‌کند.`
	}
	return ` Exact resource_id facts are an exception. Replace text with "field":"resource_id" even when asked for text. Cite only the owning observation's e ID. The server fills text from that record.`
}

// Only the private schema gains a field selection. The values stay local to
// this dispatch. Preserve the regular section schemas, including guide limits.
func localAnswerSchema(aliases, guides []string, resources []domain.ResourceID) (json.RawMessage, map[string]domain.ResourceID, error) {
	base, err := port.AnswerSchemaForGuidedReferences(aliases, guides)
	if err != nil || resources == nil {
		return base, nil, err
	}
	if len(resources) != len(aliases) {
		return nil, nil, port.ErrInvalid
	}
	fields := make(map[string]domain.ResourceID)
	var eligible []string
	for i, id := range resources {
		if id == "" {
			continue
		}
		alias := aliases[i]
		if id.Validate() != nil || !strings.HasPrefix(alias, "e") || slices.Contains(guides, alias) {
			return nil, nil, port.ErrInvalid
		}
		eligible = append(eligible, alias)
		fields[alias] = id
	}
	if len(eligible) == 0 {
		return nil, nil, port.ErrInvalid
	}
	handles, err := json.Marshal(eligible)
	if err != nil {
		return nil, nil, port.ErrInvalid
	}
	field := `{"type":"object","additionalProperties":false,"required":["kind","field","citations"],"properties":{"kind":{"type":"string","enum":["facts"]},"field":{"type":"string","enum":["resource_id"]},"citations":{"type":"array","minItems":1,"maxItems":1,"items":{"type":"string","enum":` + string(handles) + `}}}}`
	var root map[string]json.RawMessage
	var properties map[string]map[string]json.RawMessage
	if json.Unmarshal(base, &root) != nil || json.Unmarshal(root["properties"], &properties) != nil {
		return nil, nil, port.ErrInvalid
	}
	sections := properties["sections"]
	ordinary := sections["items"]
	if len(ordinary) == 0 {
		return nil, nil, port.ErrInvalid
	}
	sections["items"] = json.RawMessage(`{"anyOf":[` + field + "," + string(ordinary) + `]}`)
	root["properties"], err = json.Marshal(properties)
	if err != nil {
		return nil, nil, port.ErrInvalid
	}
	schema, err := json.Marshal(root)
	if err != nil {
		return nil, nil, port.ErrInvalid
	}
	return schema, fields, nil
}

// Decode the exact field variant before restoring canonical citations. Literal
// text never supplies a selector, and no citation is added or changed here.
func resolveResourceFields(contents []byte, bindings map[string]string, fields map[string]domain.ResourceID) ([]byte, error) {
	if len(fields) == 0 {
		return canonicalAnswer(contents, bindings)
	}
	if len(contents) > port.MaximumOutputBytes {
		return nil, port.ErrOutputLimit
	}
	var answer map[string][]map[string]json.RawMessage
	if decodeClosed(contents, &answer) != nil || len(answer) != 1 || len(answer["sections"]) < 1 || len(answer["sections"]) > port.MaximumSections {
		return nil, port.ErrInvalidOutput
	}
	changed := false
	for _, section := range answer["sections"] {
		if len(section) != 3 || section["kind"] == nil || section["citations"] == nil {
			return nil, port.ErrInvalidOutput
		}
		if section["text"] != nil {
			continue
		}
		var kind, field string
		var citations []string
		if json.Unmarshal(section["kind"], &kind) != nil || kind != "facts" ||
			json.Unmarshal(section["field"], &field) != nil || field != "resource_id" ||
			json.Unmarshal(section["citations"], &citations) != nil || len(citations) != 1 {
			return nil, port.ErrInvalidOutput
		}
		value, ok := fields[citations[0]]
		if !ok {
			return nil, port.ErrInvalidOutput
		}
		text, err := json.Marshal(string(value))
		if err != nil {
			return nil, port.ErrInvalidOutput
		}
		delete(section, "field")
		section["text"] = text
		changed = true
	}
	if !changed {
		return canonicalAnswer(contents, bindings)
	}
	expanded, err := json.Marshal(answer)
	if err != nil {
		return nil, port.ErrInvalidOutput
	}
	defer clear(expanded)
	return canonicalAnswer(expanded, bindings)
}
