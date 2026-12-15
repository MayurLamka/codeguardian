import { detectLanguage } from "../detection/language-detector.js";

import type {
  ChangedFileInput,
  AnalyzableFile,
} from "../types/analysis.types.js";

// Directories that should not be scanned.
const IGNORED_DIRECTORIES = new Set([
  ".git",
  "node_modules",
  "vendor",
  "dist",
  "build",
  "coverage",
  ".next",
  "out",
  "target",
  "bower_components",
]);

// Files that should not be scanned.
const IGNORED_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "composer.lock",
]);

const IGNORED_SUFFIXES = [
  ".min.js",
  ".bundle.js",
  ".generated.js",
];

export function filterChangedFiles(
  files: ChangedFileInput[]
): AnalyzableFile[] {
  const analyzableFiles: AnalyzableFile[] = [];

  for (const file of files) {
    const filename = file.filename.replace(/\\/g, "/");
    const normalizedFilename = filename.toLowerCase();

    // 1. Skip deleted files.
    if (file.status === "removed") {
      continue;
    }

    // 2. Skip ignored directories.
    const pathSegments = normalizedFilename.split("/");

    const containsIgnoredDirectory = pathSegments.some(
      (segment) => IGNORED_DIRECTORIES.has(segment)
    );

    if (containsIgnoredDirectory) {
      continue;
    }

    // 3. Skip lockfiles and known generated files.
    const basename = pathSegments[pathSegments.length - 1];

    if (IGNORED_FILES.has(basename)) {
      continue;
    }

    if (
      IGNORED_SUFFIXES.some((suffix) =>
        normalizedFilename.endsWith(suffix)
      )
    ) {
      continue;
    }

    // 4. Detect language.
    const language = detectLanguage(filename);

    if (!language) {
      continue;
    }

    // 5. Keep supported files.
    analyzableFiles.push({
      ...file,
      language,
    });
  }

  return analyzableFiles;
}