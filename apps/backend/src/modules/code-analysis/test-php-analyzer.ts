import { analyzePHP } from "./analyzers/php-analyzer.js";

async function testPHPAnalyzer() {
  const phpCode = `<?php

$name="Mayur";

function greet($name){
echo "Hello ".$name;
}

`;

  const findings = await analyzePHP(
    "src/test.php",
    phpCode
  );

  console.log("\nPHP_CodeSniffer Findings:");
  console.log(JSON.stringify(findings, null, 2));

  console.log("\nTotal findings:", findings.length);
}

testPHPAnalyzer().catch(console.error);