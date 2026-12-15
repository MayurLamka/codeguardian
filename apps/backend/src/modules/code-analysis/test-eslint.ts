import assert from "node:assert/strict";

import { analyzeJavaScript } from "./analyzers/javascript-analyzer.js";

async function testESLint() {
  const sampleCode = `
    const unusedVariable = 42;

    missingFunction();
  `;

  const findings = await analyzeJavaScript(
    "sample.js",
    sampleCode
  );

  console.log("\nESLint findings:");

  for (const finding of findings) {
    console.log({
      rule: finding.ruleId,
      severity: finding.severity,
      message: finding.message,
      line: finding.line,
    });
  }

  assert.ok(
    findings.some((finding) => finding.ruleId === "no-unused-vars"),
    "Should detect unused variables"
  );

  assert.ok(
    findings.some((finding) => finding.ruleId === "no-undef"),
    "Should detect undefined variables"
  );

  console.log("\nAll ESLint tests passed!");
}

testESLint().catch((error) => {
  console.error("ESLint test failed:", error);
  process.exitCode = 1;
});