// Compare the public file schema with the typed embedded schema. The parser
// canonicalizes legacy example shapes, optional empty templates, and extension
// sections; none of these transformations translate or discard prompt text.
export function canonicalDefinition(value) {
  if (Array.isArray(value)) return value.map(canonicalDefinition);
  if (!value || typeof value !== 'object') return value;
  const result = Object.fromEntries(Object.entries({ ...value.extraSections, ...value })
    .filter(([key, entry]) => !['documentation', 'extraSections'].includes(key) && entry !== undefined)
    .map(([key, entry]) => [key.replace(/[A-Z]/g, c => `_${c.toLowerCase()}`), canonicalDefinition(entry)]));
  if (result.examples && !result.examples.fit && (result.examples.good_fit || result.examples.bad_fit)) {
    result.examples = { fit: result.examples };
  }
  if (result.templates) {
    for (const key of ['execution_plan', 'exploration_checklist', 'final_report']) {
      if (result.templates[key]?.length === 0) delete result.templates[key];
    }
  }
  if (result.agents && Array.isArray(result.agents)) {
    result.agents.sort((a, b) => a.metadata.id.localeCompare(b.metadata.id));
  }
  return Object.fromEntries(Object.entries(result).sort(([a], [b]) => a.localeCompare(b)));
}
