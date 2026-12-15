import { spawn } from "node:child_process";
import {
  mkdtemp,
  writeFile,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import {
  dirname,
  join,
  resolve,
} from "node:path";
import { fileURLToPath } from "node:url";

import type { StaticFinding } from "../types/analysis.types.js";

interface PhpcsMessage {
  message: string;
  source?: string;
  type?: string;
  line?: number;
  column?: number;
}

interface PhpcsReport {
  files?: Record<
    string,
    {
      messages?: PhpcsMessage[];
    }
  >;
}

const backendRoot = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../../../"
);

const phpcsPath = resolve(
  backendRoot,
  "vendor/squizlabs/php_codesniffer/bin/phpcs"
);

const phpBinary = process.env.PHP_BINARY_PATH || "php";

function runPhpcs(filePath: string): Promise<PhpcsReport> {
  return new Promise((resolvePromise, rejectPromise) => {
    const process = spawn(
      phpBinary,
      [
        phpcsPath,
        "--report=json",
        "--standard=PSR12",
        filePath,
      ],
      {
        windowsHide: true,
      }
    );

    let stdout = "";
    let stderr = "";

    process.stdout.setEncoding("utf8");
    process.stderr.setEncoding("utf8");

    process.stdout.on("data", (chunk: string) => {
      stdout += chunk;
    });

    process.stderr.on("data", (chunk: string) => {
      stderr += chunk;
    });

    process.on("error", (error) => {
      rejectPromise(
        new Error(`Unable to start PHP_CodeSniffer: ${error.message}`)
      );
    });

    process.on("close", (exitCode) => {
      if (!stdout.trim()) {
        rejectPromise(
          new Error(
            `PHP_CodeSniffer returned no JSON. Exit code: ${exitCode}. ${stderr}`
          )
        );
        return;
      }

      try {
        const report = JSON.parse(stdout) as PhpcsReport;
        resolvePromise(report);
      } catch {
        rejectPromise(
          new Error(
            `Unable to parse PHP_CodeSniffer JSON output. ${stderr}`
          )
        );
      }
    });
  });
}

export async function analyzePHP(
  filename: string,
  sourceCode: string
): Promise<StaticFinding[]> {
  const tempDir = await mkdtemp(
    join(tmpdir(), "codeguardian-phpcs-")
  );

  const tempFile = join(tempDir, "source.php");

  try {
    await writeFile(tempFile, sourceCode, "utf8");

    const report = await runPhpcs(tempFile);

    const fileReports = Object.values(report.files ?? {});

    return fileReports.flatMap((fileReport) =>
      (fileReport.messages ?? []).map((message) => ({
        tool: "PHP_CodeSniffer",
        ruleId: message.source ?? null,
        severity:
          message.type === "ERROR" ? "error" : "warning",
        message: message.message,
        filename,
        line: message.line ?? null,
        column: message.column ?? null,
      }))
    );
  } finally {
    await rm(tempDir, {
      recursive: true,
      force: true,
    });
  }
}