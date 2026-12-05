export interface Repository {
    id: string;
    githubRepoId: string;
    name: string;
    fullName: string;
    owner: string;
    isPrivate: boolean;
    htmlUrl: string;
    defaultBranch: string;
    installationId: string;
    userId: string;
}