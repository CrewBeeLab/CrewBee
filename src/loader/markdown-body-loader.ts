import type { LoadedBodySection, LoadedProfileDocument } from "../core";

function toSnakeCase(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_+/g, "_");
}

export function parseMarkdownBodySections(
  markdown: string,
  options: { strict?: boolean } = {},
): LoadedBodySection[] {
  const normalized = markdown.replace(/^\s+|\s+$/g, "");
  if (!normalized) {
    return [];
  }

  const matches = [...normalized.matchAll(/^##\s+(.+)$/gm)];
  if (options.strict && (matches.length === 0 || normalized.slice(0, matches[0].index).trim())) {
    throw new Error("Markdown body contains text outside ## sections; this text would not enter the prompt.");
  }
  if (matches.length === 0) {
    return [];
  }

  const sections = matches
    .map((match, index) => {
      const title = match[1].trim();
      const start = match.index! + match[0].length;
      const end = matches[index + 1]?.index ?? normalized.length;

      return {
        key: toSnakeCase(title),
        title,
        rawMarkdown: normalized.slice(start, end).trim(),
        order: index,
      };
    })
    .filter((section) => section.key.length > 0 && section.rawMarkdown.length > 0);

  if (options.strict) {
    if (sections.length !== matches.length) {
      throw new Error("Markdown body requires nonempty sections with ASCII-keyed ## headings.");
    }
    const keys = new Set<string>();
    for (const section of sections) {
      if (keys.has(section.key)) {
        throw new Error(`Duplicate markdown body section key '${section.key}' would overwrite earlier content.`);
      }
      keys.add(section.key);
    }
  }
  return sections;
}

export function attachMarkdownBodySections(
  document: LoadedProfileDocument,
  markdown: string,
): LoadedProfileDocument {
  const bodySections = parseMarkdownBodySections(markdown);
  const frontmatterKeys = new Set(document.sourceOrder);

  for (const section of bodySections) {
    if (frontmatterKeys.has(section.key)) {
      throw new Error(
        `${document.kind} markdown body section '${section.key}' conflicts with an existing frontmatter top-level key.`,
      );
    }
  }

  return {
    ...document,
    bodySections,
  };
}
