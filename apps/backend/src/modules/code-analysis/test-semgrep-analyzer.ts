import { analyzeWithSemgrep } from "./analyzers/semgrep-analyzer.js";

async function testSemgrepAnalyzer() {
  const findings = await analyzeWithSemgrep([
    {
      filename: "src/semgrep-test.js",
      content: `
const express = require("express");
const app = express();

app.get("/user", (req, res) => {
    const query = "SELECT * FROM users WHERE id = " + req.query.id;
    database.query(query, (error, result) => {
        res.send(result);
    });
});
`,
    },
  ]);

  console.log("\nSemgrep Findings:");
  console.log(JSON.stringify(findings, null, 2));

  console.log("\nTotal findings:", findings.length);
}

testSemgrepAnalyzer().catch(console.error);