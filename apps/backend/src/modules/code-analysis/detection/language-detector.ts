import type { SupportedLanguage } from "../types/analysis.types.js";

const LANGUAGE_EXTENSIONS: Record<string, SupportedLanguage> = {
  ".js": "javascript",
  ".jsx": "javascript",
  ".mjs": "javascript",
  ".cjs": "javascript",

  ".php": "php",
  ".phtml": "php",
};

export function detectLanguage(
  filename: string
): SupportedLanguage | null {
  const normalizedFilename = filename.toLowerCase();
  const lastDotIndex = normalizedFilename.lastIndexOf(".");

  if (lastDotIndex === -1) {
    return null;
  }

  const extension = normalizedFilename.slice(lastDotIndex);

  return LANGUAGE_EXTENSIONS[extension] ?? null;
}