import "dotenv/config";
import { App } from "octokit";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appId = process.env.GITHUB_APP_ID;
const privateKeyPath = process.env.GITHUB_PRIVATE_KEY_PATH;

if (!appId || !privateKeyPath) {
  throw new Error("GitHub App credentials are missing");
}

const currentDir = dirname(fileURLToPath(import.meta.url));

const privateKey = readFileSync(
  resolve(currentDir, "../../", privateKeyPath),
  "utf8"
);

export const githubApp = new App({
  appId: Number(appId),
  privateKey,
});