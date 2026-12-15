
import { spawn } from "node:child_process";
import {
  mkdtemp,
  mkdir,
  writeFile,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import {
  dirname,
  join,
  resolve,
  relative,
  isAbsolute,
} from "node:path";

import type {
  StaticFinding,
  FindingMetadata,
} from "../types/analysis.types.js";

interface SemgrepFile {
  filename: string;
  content: string;
}

interface SemgrepResult {
  check_id: string;
  path: string;
  start: {
    line: number;
    col: number;
  };
  extra: {
    message: string;
    severity?: string;
    metadata?: FindingMetadata;
  };
}

interface SemgrepReport {
  results?: SemgrepResult[];
  errors?: Array<{
    message?: string;
  }>;
}

const semgrepBinary =
  process.env.SEMGREP_BINARY_PATH || "semgrep";

function normalizePath(filename: string): string {
  return filename.replace(/\\/g, "/").replace(/^\.\/+/, "");
}

function runSemgrep(scanDirectory: string): Promise<SemgrepReport> {
  return new Promise((resolvePromise, rejectPromise) => {
    const process = spawn(
      semgrepBinary,
      [
        "--config",
        "auto",
        "--json",
        scanDirectory,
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
        new Error(`Unable to start Semgrep: ${error.message}`)
      );
    });

    process.on("close", () => {
      if (!stdout.trim()) {
        rejectPromise(
          new Error(`Semgrep returned no JSON. ${stderr}`)
        );
        return;
      }

      try {
        const report = JSON.parse(stdout) as SemgrepReport;

        if (report.errors?.length) {
          rejectPromise(
            new Error(
              `Semgrep scan errors: ${report.errors
                .map((error) => error.message ?? "Unknown error")
                .join("; ")}`
            )
          );
          return;
        }

        resolvePromise(report);
      } catch (error) {
        rejectPromise(
          error instanceof Error
            ? error
            : new Error("Unable to parse Semgrep JSON output")
        );
      }
    });
  });
}

export async function analyzeWithSemgrep(
  files: SemgrepFile[]
): Promise<StaticFinding[]> {
  if (files.length === 0) {
    return [];
  }

  const tempDir = await mkdtemp(
    join(tmpdir(), "codeguardian-semgrep-")
  );

  try {
    const originalPaths = new Map<string, string>();

    for (const file of files) {
      const normalized = normalizePath(file.filename);

      if (
        isAbsolute(normalized) ||
        normalized.split("/").includes("..") ||
        !/\.(js|jsx|mjs|cjs|php|phtml)$/i.test(normalized)
      ) {
        continue;
      }

      const tempFile = resolve(tempDir, normalized);

      if (!tempFile.startsWith(resolve(tempDir) + "\\" ) &&
          !tempFile.startsWith(resolve(tempDir) + "/")) {
        continue;
      }

      await mkdir(dirname(tempFile), { recursive: true });
      await writeFile(tempFile, file.content, "utf8");

      originalPaths.set(normalizePath(normalized), file.filename);
    }

    if (originalPaths.size === 0) {
      return [];
    }

    const report = await runSemgrep(tempDir);

    return (report.results ?? []).map((result) => {
      const resultPath = isAbsolute(result.path)
        ? relative(tempDir, result.path)
        : result.path;

      const normalizedResultPath = normalizePath(resultPath);

      const severity = result.extra.severity?.toUpperCase();

      return {
        tool: "Semgrep",
        ruleId: result.check_id,
        severity:
          severity === "ERROR"
            ? "error"
            : severity === "WARNING"
              ? "warning"
              : "info",
        message: result.extra.message,
        filename:
          originalPaths.get(normalizedResultPath) ??
          normalizedResultPath,
        line: result.start.line ?? null,
        column: result.start.col ?? null,
        ...(result.extra.metadata
          ? { metadata: result.extra.metadata }
          : {}),
      };
    });
  } finally {
    await rm(tempDir, {
      recursive: true,
      force: true,
    });
  }
}
