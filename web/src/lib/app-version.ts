export function getAppVersion(): string {
    return process.env.NEXT_PUBLIC_APP_VERSION || "v0.1.0-base";
}

export function getGitCommitSha(): string {
    return process.env.NEXT_PUBLIC_GIT_COMMIT_SHA || "dev";
}

export function getGitCommitDate(): string {
    return process.env.NEXT_PUBLIC_GIT_COMMIT_DATE || "";
}
