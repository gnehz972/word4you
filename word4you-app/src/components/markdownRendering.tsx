import type { ReactNode } from "react";

export interface MarkdownDefinitionLike {
  text?: string;
  pronunciation?: string;
  definition?: string;
  chinese?: string;
  example_en?: string;
  example_zh?: string;
  tip?: string;
}

export function buildDefinitionMarkdown(definition: MarkdownDefinitionLike): string {
  const lines = [
    definition.text ? `## ${definition.text}` : "",
    definition.pronunciation ? `/${definition.pronunciation}/` : "",
    definition.definition || "",
    definition.chinese ? `> ${definition.chinese}` : "",
    "",
    definition.example_en || "",
    definition.example_zh || "",
    "",
    definition.tip || "",
  ];

  return lines.filter((line, index, arr) => line.length > 0 || (index > 0 && arr[index - 1].length > 0)).join("\n");
}

function renderInlineMarkdown(text: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g)
    .filter(Boolean)
    .map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        return <strong key={`strong-${index}`}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
        return <em key={`em-${index}`}>{part.slice(1, -1)}</em>;
      }
      return <span key={`text-${index}`}>{part}</span>;
    });
}

export function renderMarkdown(content: string): ReactNode[] {
  const lines = content
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("<!--") && !line.trim().endsWith("-->"));
  const nodes: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const rawLine = lines[index] ?? "";
    const line = rawLine.trim();

    if (!line) {
      index += 1;
      continue;
    }

    if (line.startsWith("# ")) {
      nodes.push(
        <h2 key={`h2-${index}`} className="md-h2">
          {renderInlineMarkdown(line.slice(2).trim())}
        </h2>,
      );
      index += 1;
      continue;
    }

    if (line.startsWith("## ")) {
      nodes.push(
        <h3 key={`h3-${index}`} className="md-h3">
          {renderInlineMarkdown(line.slice(3).trim())}
        </h3>,
      );
      index += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      nodes.push(
        <blockquote key={`quote-${index}`} className="md-quote">
          {renderInlineMarkdown(line.slice(2).trim())}
        </blockquote>,
      );
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (index < lines.length) {
        const current = (lines[index] ?? "").trim();
        if (!/^[-*]\s+/.test(current)) break;
        items.push(
          <li key={`ul-item-${index}`}>{renderInlineMarkdown(current.replace(/^[-*]\s+/, ""))}</li>,
        );
        index += 1;
      }
      nodes.push(
        <ul key={`ul-${index}`} className="md-list">
          {items}
        </ul>,
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: ReactNode[] = [];
      while (index < lines.length) {
        const current = (lines[index] ?? "").trim();
        if (!/^\d+\.\s+/.test(current)) break;
        items.push(
          <li key={`ol-item-${index}`}>{renderInlineMarkdown(current.replace(/^\d+\.\s+/, ""))}</li>,
        );
        index += 1;
      }
      nodes.push(
        <ol key={`ol-${index}`} className="md-list">
          {items}
        </ol>,
      );
      continue;
    }

    nodes.push(
      <p key={`p-${index}`} className="md-p">
        {renderInlineMarkdown(line)}
      </p>,
    );
    index += 1;
  }

  return nodes;
}

export function stripLeadingHeading(content: string): string {
  const headingPattern = /^(#|##)\s+/;
  return content
    .split(/\r?\n/)
    .filter((line, index) => {
      if (index !== 0) return true;
      return !headingPattern.test(line.trim());
    })
    .join("\n");
}
