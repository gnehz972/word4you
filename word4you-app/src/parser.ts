import type { MdDefinition } from "./types";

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
