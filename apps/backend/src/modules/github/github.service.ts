import "dotenv/config";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/prisma.js";
import { githubApp } from "../../config/github.js";

const GITHUB_APP_SLUG = process.env.GITHUB_APP_SLUG;
const STATE_SECRET = process.env.GITHUB_STATE_SECRET;

if (!GITHUB_APP_SLUG || !STATE_SECRET) {
  throw new Error("GitHub configuration is missing");
}

// Create the GitHub installation URL
export const createInstallationUrl = (userId: string) => {
  const state = jwt.sign(
    { userId, purpose: "github-install" },
    STATE_SECRET,
    { expiresIn: "10m" }
  );

  return `https://github.com/apps/${GITHUB_APP_SLUG}/installations/new?state=${encodeURIComponent(state)}`;
};

// Verify the state returned by GitHub
export const verifyInstallationState = (state: string) => {
  const decoded = jwt.verify(state, STATE_SECRET);

  if (
    typeof decoded === "string" ||
    decoded.purpose !== "github-install" ||
    typeof decoded.userId !== "string"
  ) {
    throw new Error("INVALID_INSTALLATION_STATE");
  }

  return decoded.userId;
};

// Verify installation with GitHub and save it in PostgreSQL
export const saveInstallation = async (
  userId: string,
  installationId: string
) => {
  if (!/^\d+$/.test(installationId)) {
    throw new Error("INVALID_INSTALLATION_ID");
  }

  const numericId = Number(installationId);

  if (!Number.isSafeInteger(numericId)) {
    throw new Error("INVALID_INSTALLATION_ID");
  }

  const { data } = await githubApp.octokit.request(
    "GET /app/installations/{installation_id}",
    { installation_id: numericId }
  );

  if (!data.account) {
    throw new Error("GITHUB_ACCOUNT_NOT_FOUND");
  }

  const account = data.account;

const accountLogin =
  "login" in account
    ? account.login
    : "slug" in account
      ? account.slug
      : "unknown";

const accountType =
  "type" in account
    ? account.type
    : "enterprise";

  const id = BigInt(data.id);

  const existing = await prisma.gitHubInstallation.findUnique({
    where: { installationId: id },
  });

  if (existing && existing.userId !== userId) {
    throw new Error("INSTALLATION_ALREADY_LINKED");
  }

  return prisma.gitHubInstallation.upsert({
    where: { installationId: id },
    update: {
      accountId: BigInt(data.account.id),
      accountLogin: accountLogin,
      accountType: accountType,
    },
    create: {
      installationId: id,
      accountId: BigInt(data.account.id),
      accountLogin: accountLogin,
      accountType: accountType,
      userId,
    },
  });
};

// Get installations belonging to the logged-in user
export const getUserInstallations = async (userId: string) => {
  const installations = await prisma.gitHubInstallation.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  return installations.map((installation) => ({
    ...installation,
    installationId: installation.installationId.toString(),
    accountId: installation.accountId.toString(),
  }));
};

// Get repositories for one of the user's installations
export const getInstallationRepositories = async (
  userId: string,
  installationId: string
) => {
  if (!/^\d+$/.test(installationId)) {
    throw new Error("INVALID_INSTALLATION_ID");
  }

  const installation = await prisma.gitHubInstallation.findFirst({
    where: {
      installationId: BigInt(installationId),
      userId,
    },
  });

  if (!installation) {
    throw new Error("INSTALLATION_NOT_FOUND");
  }

  const numericId = Number(installation.installationId);

  if (!Number.isSafeInteger(numericId)) {
    throw new Error("INVALID_INSTALLATION_ID");
  }

  const octokit = await githubApp.getInstallationOctokit(numericId);

  const repositories = await octokit.paginate(
    "GET /installation/repositories",
    { per_page: 100 }
  );

  return repositories.map((repo) => ({
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    private: repo.private,
    url: repo.html_url,
    defaultBranch: repo.default_branch,
    owner: repo.owner.login,
  }));
};