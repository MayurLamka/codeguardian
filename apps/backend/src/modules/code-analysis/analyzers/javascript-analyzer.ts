import { ESLint } from "eslint";
import type { StaticFinding } from "../types/analysis.types.js";

// export interface StaticFinding {
//   tool: string;
//   ruleId: string | null;
//   severity: "error" | "warning";
//   message: string;
//   filename: string;
//   line: number | null;
//   column: number | null;
// }

const eslint = new ESLint({
  overrideConfigFile: "eslint.config.js",
  ignore: false,
});

export async function analyzeJavaScript(
  filename: string,
  sourceCode: string
): Promise<StaticFinding[]> {
  const results = await eslint.lintText(sourceCode, {
    filePath: filename,
  });

  return results.flatMap((result) =>
    result.messages.map((message) => ({
      tool: "ESLint",
      ruleId: message.ruleId,
      severity: message.severity === 2 ? "error" : "warning",
      message: message.message,
      filename,
      line: message.line ?? null,
      column: message.column ?? null,
    }))
  );
}