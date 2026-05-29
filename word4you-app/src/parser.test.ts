import {
  buildComposedSentenceMarkdown,
  parseComposedSentence,
  parseRawMdDefinition,
  parseSavedMdDefinitions,
} from "./parser";

describe("parser", () => {
  it("parses raw markdown definition", () => {
    const raw = `*/həˈloʊ/*\n> greeting word\n**你好**\n- Hello there.\n- 你好呀。\n*Use in friendly situations*\n<!-- timestamp=123 -->`;
    const parsed = parseRawMdDefinition(raw, "hello");
    expect(parsed).not.toBeNull();
    expect(parsed?.text).toBe("hello");
    expect(parsed?.pronunciation).toBe("həˈloʊ");
    expect(parsed?.timestamp).toBe("123");
  });

  it("parses multiple saved sections", () => {
    const notebook = `## hello\n\n*/həˈloʊ/*\n> greeting\n\n---\n## world\n\n*/wɜːrld/*\n> earth`;
    const parsed = parseSavedMdDefinitions(notebook);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].text).toBe("hello");
    expect(parsed[1].text).toBe("world");
  });

  it("parses composed sentence and rebuilds markdown", () => {
    const raw = `## calm + focus\n\n- Stay calm and keep focus during the exam.\n\n- 考试时保持冷静并专注。`;
    const sentence = parseComposedSentence(raw, "calm", "focus");
    expect(sentence).not.toBeNull();
    expect(sentence?.english).toContain("Stay calm");
    const markdown = buildComposedSentenceMarkdown(sentence!);
    expect(markdown).toContain("## calm + focus");
  });
});
