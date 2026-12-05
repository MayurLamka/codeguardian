import api from "./api";

export interface GitHubInstallation {
    id: string;
    installationId: string;
    accountLogin: string;
    accountType: string;
}

interface StartInstallationResponse {
    success: boolean;
    url: string;
}

interface InstallationsResponse {
    success: boolean;
    installations: GitHubInstallation[];
}

export const startGitHubInstallation = async (): Promise<string> => {
    const response = await api.get<StartInstallationResponse>("/github/install");
    return response.data.url;
};

export const getGitHubInstallations = async (): Promise<GitHubInstallation[]> => {
    const response = await api.get<InstallationsResponse>("/github/installations");
    return response.data.installations;
};

export const syncGitHubRepositories = async (
    installationId: string
): Promise<void> => {
    await api.post("/repositories/sync", { installationId });
};