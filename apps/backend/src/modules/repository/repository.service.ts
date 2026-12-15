
import { prisma } from "../../config/prisma.js";
import { getInstallationRepositories } from "../github/github.service.js";
import { githubApp } from "../../config/github.js";

// 1. Sync repositories from GitHub into PostgreSQL
export const syncGitHubRepositories = async (
  userId: string,
  installationId: string
) => {
  const githubRepositories = await getInstallationRepositories(
    userId,
    installationId
  );

  const savedRepositories = [];

  for (const repo of githubRepositories) {
    const githubRepoId = BigInt(repo.id);

    const existingRepository = await prisma.repository.findUnique({
      where: { githubRepoId },
    });

    if (existingRepository && existingRepository.userId !== userId) {
      throw new Error("REPOSITORY_ALREADY_LINKED");
    }

    const savedRepository = await prisma.repository.upsert({
      where: { githubRepoId },

      create: {
        githubRepoId,
        name: repo.name,
        fullName: repo.fullName,
        owner: repo.owner,
        isPrivate: repo.private,
        htmlUrl: repo.url,
        defaultBranch: repo.defaultBranch,
        installationId: BigInt(installationId),
        userId,
      },

      update: {
        name: repo.name,
        fullName: repo.fullName,
        owner: repo.owner,
        isPrivate: repo.private,
        htmlUrl: repo.url,
        defaultBranch: repo.defaultBranch,
        installationId: BigInt(installationId),
      },
    });

    savedRepositories.push(savedRepository);
  }

  return savedRepositories;
};


// 2. Get all repositories belonging to a user
export const getUserRepositories = async (userId: string) => {
  return await prisma.repository.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
  });
};


// 3. Get one repository belonging to a user
export const getUserRepositoryById = async (
  userId: string,
  repositoryId: string
) => {
  return await prisma.repository.findFirst({
    where: {
      id: repositoryId,
      userId,
    },
  });
};


// 4. Get Pull Requests for a repository owned by the logged-in user
export const getRepositoryPullRequests = async (
  userId: string,
  repositoryId: string
) => {
  const repository = await prisma.repository.findFirst({
    where: {
      id: repositoryId,
      userId,
    },
    select: {
      id: true,
      fullName: true,
      installationId: true,
    },
  });

  if (!repository) {
    throw new Error("REPOSITORY_NOT_FOUND");
  }

  const installation = await prisma.gitHubInstallation.findFirst({
    where: {
      installationId: repository.installationId,
      userId,
    },
  });

  if (!installation) {
    throw new Error("INSTALLATION_NOT_FOUND");
  }

  const installationId = Number(installation.installationId);

  if (!Number.isSafeInteger(installationId)) {
    throw new Error("INVALID_INSTALLATION_ID");
  }

  const octokit = await githubApp.getInstallationOctokit(installationId);

  const [owner, repo] = repository.fullName.split("/");

  if (!owner || !repo) {
    throw new Error("INVALID_REPOSITORY_NAME");
  }

  const pullRequests = await octokit.paginate(
    "GET /repos/{owner}/{repo}/pulls",
    {
      owner,
      repo,
      state: "all",
      sort: "updated",
      direction: "desc",
      per_page: 100,
    }
  );

  return pullRequests.map((pr) => ({
    id: String(pr.id),
    number: pr.number,
    title: pr.title,
    body: pr.body,
    state: pr.state,
    htmlUrl: pr.html_url,
    author: pr.user?.login ?? "Unknown",
    createdAt: pr.created_at,
    updatedAt: pr.updated_at,
    draft: pr.draft,
    baseBranch: pr.base.ref,
    headBranch: pr.head.ref,
  }));
};


// 5. Get changed files and code diffs from a Pull Request
export const getPullRequestFiles = async (
  userId: string,
  repositoryId: string,
  pullNumber: number
) => {
  // Step 1: Verify repository ownership.
  const repository = await prisma.repository.findFirst({
    where: {
      id: repositoryId,
      userId,
    },
    select: {
      id: true,
      fullName: true,
      installationId: true,
    },
  });

  if (!repository) {
    throw new Error("REPOSITORY_NOT_FOUND");
  }

  // Step 2: Verify GitHub installation ownership.
  const installation = await prisma.gitHubInstallation.findFirst({
    where: {
      installationId: repository.installationId,
      userId,
    },
  });

  if (!installation) {
    throw new Error("INSTALLATION_NOT_FOUND");
  }

  const installationId = Number(installation.installationId);

  if (!Number.isSafeInteger(installationId)) {
    throw new Error("INVALID_INSTALLATION_ID");
  }

  // Step 3: Get authenticated GitHub client.
  const octokit = await githubApp.getInstallationOctokit(installationId);

  const [owner, repo] = repository.fullName.split("/");

  if (!owner || !repo) {
    throw new Error("INVALID_REPOSITORY_NAME");
  }

  // Step 4: Fetch all changed files from GitHub.
  const files = await octokit.paginate(
    "GET /repos/{owner}/{repo}/pulls/{pull_number}/files",
    {
      owner,
      repo,
      pull_number: pullNumber,
      per_page: 100,
    }
  );

  // Step 5: Return only the information our application needs.
  return files.map((file) => ({
    sha: file.sha,
    filename: file.filename,
    status: file.status,
    additions: file.additions,
    deletions: file.deletions,
    changes: file.changes,
    patch: file.patch ?? null,
    previousFilename: file.previous_filename ?? null,
    blobUrl: file.blob_url,
    rawUrl: file.raw_url,
  }));
};

// 6. Fetch complete source code for changed PR files
export const getPullRequestFileContents = async (
  userId: string,
  repositoryId: string,
  files: Array<{
    sha: string | null;
    filename: string;
  }>
) => {
  // Verify repository ownership.
  const repository = await prisma.repository.findFirst({
    where: {
      id: repositoryId,
      userId,
    },
    select: {
      fullName: true,
      installationId: true,
    },
  });

  if (!repository) {
    throw new Error("REPOSITORY_NOT_FOUND");
  }

  // Verify installation ownership.
  const installation = await prisma.gitHubInstallation.findFirst({
    where: {
      installationId: repository.installationId,
      userId,
    },
  });

  if (!installation) {
    throw new Error("INSTALLATION_NOT_FOUND");
  }

  const installationId = Number(installation.installationId);

  if (!Number.isSafeInteger(installationId)) {
    throw new Error("INVALID_INSTALLATION_ID");
  }

  const octokit = await githubApp.getInstallationOctokit(
    installationId
  );

  const [owner, repo] = repository.fullName.split("/");

  if (!owner || !repo) {
    throw new Error("INVALID_REPOSITORY_NAME");
  }

  const results = [];

  for (const file of files) {
    // A missing SHA means GitHub cannot identify this blob.
    if (!file.sha) {
      results.push({
        filename: file.filename,
        content: null,
        skippedReason: "MISSING_FILE_SHA",
      });

      continue;
    }

    const blob = await octokit.rest.git.getBlob({
      owner,
      repo,
      file_sha: file.sha,
    });

    // Avoid processing very large files.
    if (
      blob.data.size === null ||
      blob.data.size > 1_000_000
    ) {
      results.push({
        filename: file.filename,
        content: null,
        skippedReason: "FILE_TOO_LARGE",
      });

      continue;
    }

    if (blob.data.encoding !== "base64") {
      results.push({
        filename: file.filename,
        content: null,
        skippedReason: "UNSUPPORTED_ENCODING",
      });

      continue;
    }

    const content = Buffer.from(
      blob.data.content,
      "base64"
    ).toString("utf-8");

    results.push({
      filename: file.filename,
      content,
      skippedReason: null,
    });
  }

  return results;
};