import {
  buildComposedSentenceMarkdown,
  chunkBySize,
  flashCardBack,
  flashCardFront,
  parseRawMdDefinition,
  parseSavedMdDefinitions,
  toFlashCardItem,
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

  it("renders a structured composition for saving in the notebook", () => {
    const raw = `## calm + focus\n\n- Stay calm and keep focus during the exam.\n\n- 考试时保持冷静并专注。`;
    const markdown = buildComposedSentenceMarkdown({
      word1: "calm",
      word2: "focus",
      english: "Stay calm and keep focus during the exam.",
      chinese: "考试时保持冷静并专注。",
    });
    expect(markdown).toBe(raw);
  });

  it("chunks list and derives flash card text", () => {
    const groups = chunkBySize([1, 2, 3, 4, 5], 2);
    expect(groups).toHaveLength(3);
    expect(groups[2]).toEqual([5]);

    const definition = parseRawMdDefinition(`> def\n**中文**`, "sample")!;
    const card = toFlashCardItem(definition);
    expect(flashCardFront(card)).toContain("sample");
    expect(flashCardBack(card)[0]).toContain("Chinese");
  });
});
