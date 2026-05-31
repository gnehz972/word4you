import type { ComposedSentence, FlashCardItem, MdDefinition } from "./types";

export function parseRawMdDefinition(output: string, text: string): MdDefinition | null {
  try {
    const lines = output
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    let pronunciation = "";
    let definition = "";
    let chinese = "";
    let exampleEn = "";
    let exampleZh = "";
    let tip = "";
    let timestamp = "";

    for (const line of lines) {
      if (/^\*\/.*\/\*$/.test(line)) {
        pronunciation = line.replace(/^\*\//, "").replace(/\/\*$/, "");
      } else if (line.startsWith("> ")) {
        definition = line.replace(/^> /, "");
      } else if (/^\*\*.*\*\*$/.test(line)) {
        chinese = line.replace(/^\*\*/, "").replace(/\*\*$/, "");
      } else if (line.startsWith("- ")) {
        const exampleText = line.replace(/^- /, "");
        if (!/[\u4e00-\u9fa5]/.test(exampleText) && !exampleEn) {
          exampleEn = exampleText;
        } else if (/[\u4e00-\u9fa5]/.test(exampleText) && !exampleZh) {
          exampleZh = exampleText;
        }
      } else if (/^\*.*\*$/.test(line) && !/^\*\/.*\/\*$/.test(line)) {
        tip = line.replace(/^\*/, "").replace(/\*$/, "");
      } else if (/<!--.*-->/.test(line)) {
        const metadata = line
          .replace("<!--", "")
          .replace("-->", "")
          .trim()
          .split(" ");
        for (const item of metadata) {
          const [key, value] = item.split("=");
          if (key === "timestamp") {
            timestamp = value ?? "";
          }
        }
      }
    }

    return {
      text,
      pronunciation,
      definition,
      chinese,
      example_en: exampleEn,
      example_zh: exampleZh,
      tip,
      raw_output: output,
      timestamp,
    };
  } catch (error) {
    console.error("Failed to parse Markdown definition", error);
    return null;
  }
}

export function parseSavedMdDefinitions(rawNotebook: string): MdDefinition[] {
  if (!rawNotebook.trim()) {
    return [];
  }

  const sections = rawNotebook
    .split("\n---\n")
    .map((section) => section.trim())
    .filter((section) => section.length > 0);

  const parsed: MdDefinition[] = [];
  for (const section of sections) {
    const lines = section.split("\n");
    const firstLine = lines[0]?.trim() ?? "";
    const match = firstLine.match(/^##\s+(.+)$/);
    if (!match) continue;

    const text = match[1].trim();
    const content = lines.slice(1).join("\n");
    const definition = parseRawMdDefinition(content, text);
    if (definition) {
      parsed.push(definition);
    }
  }

  return parsed;
}

export function parseComposedSentence(
  output: string,
  word1: string,
  word2: string,
): ComposedSentence | null {
  try {
    const lines = output
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    let english = "";
    let chinese = "";
    for (const line of lines) {
      if (line.startsWith("## ") && line.includes("+")) continue;
      if (line.startsWith("- ") && !english) {
        const text = line.replace(/^- /, "");
        if (!/[\u4e00-\u9fa5]/.test(text)) {
          english = text;
          continue;
        }
      }
      if (line.startsWith("- ") && english && !chinese) {
        const text = line.replace(/^- /, "");
        if (/[\u4e00-\u9fa5]/.test(text)) {
          chinese = text;
        }
      }
    }

    if (!english || !chinese) {
      return null;
    }

    return { english, chinese, word1, word2, raw_output: output };
  } catch (error) {
    console.error("Failed to parse composed sentence", error);
    return null;
  }
}

export function buildComposedSentenceMarkdown(composed: ComposedSentence): string {
  const title = composed.word2.trim() ? `${composed.word1} + ${composed.word2}` : composed.word1;
  return `## ${title}\n\n- ${composed.english}\n\n- ${composed.chinese}`;
}

export function pickRandomWords(words: string[], count: number): string[] {
  if (words.length <= count) return [...words];
  const shuffled = [...words].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function chunkBySize<T>(items: T[], size: number): T[][] {
  if (size <= 0) return [items];
  const groups: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    groups.push(items.slice(i, i + size));
  }
  return groups;
}

export function toFlashCardItem(definition: MdDefinition): FlashCardItem {
  return {
    id: definition.timestamp || definition.text,
    text: definition.text,
    pronunciation: definition.pronunciation,
    definition: definition.definition,
    chinese: definition.chinese,
    example_en: definition.example_en,
    example_zh: definition.example_zh,
    tip: definition.tip,
    raw_output: definition.raw_output,
  };
}

export function flashCardFront(card: FlashCardItem): string {
  if (card.pronunciation) {
    return `${card.text}\n/${card.pronunciation}/`;
  }
  return card.text;
}

export function flashCardBack(card: FlashCardItem): string[] {
  const rows: string[] = [];
  if (card.chinese) rows.push(`Chinese: ${card.chinese}`);
  if (card.definition) rows.push(`Definition: ${card.definition}`);
  if (card.example_en) rows.push(`Example EN: ${card.example_en}`);
  if (card.example_zh) rows.push(`Example ZH: ${card.example_zh}`);
  if (card.tip) rows.push(`Tip: ${card.tip}`);
  return rows;
}
