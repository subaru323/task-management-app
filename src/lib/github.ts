const GITHUB_HEADERS_BASE = {
  Accept: "application/vnd.github+json",
  "User-Agent": "task-management-app",
};

function encodePath(path: string) {
  return path
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
}

export type GithubEntry = {
  name: string;
  path: string;
  type: "file" | "dir" | "symlink" | "submodule";
  size: number;
  sha: string;
};

export type GithubFileContent = {
  name: string;
  path: string;
  type: "file";
  size: number;
  content?: string;
  encoding?: "base64";
};

export async function fetchRepoMetadata(owner: string, repo: string, token?: string) {
  const res = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers: { ...GITHUB_HEADERS_BASE, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return (await res.json()) as { default_branch: string; description: string | null; private: boolean };
}

export async function fetchRepoContents(
  owner: string,
  repo: string,
  path: string,
  ref: string,
  token?: string
): Promise<
  | { kind: "dir"; entries: GithubEntry[] }
  | { kind: "file"; file: GithubFileContent }
  | { kind: "not_found" }
  | { kind: "error"; message: string }
> {
  const url = new URL(`https://api.github.com/repos/${owner}/${repo}/contents/${encodePath(path)}`);
  if (ref) url.searchParams.set("ref", ref);

  const res = await fetch(url, {
    headers: { ...GITHUB_HEADERS_BASE, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    cache: "no-store",
  });

  if (res.status === 404) return { kind: "not_found" };
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    return { kind: "error", message: `GitHub API error ${res.status}: ${body.slice(0, 200)}` };
  }

  const data = await res.json();
  if (Array.isArray(data)) {
    return { kind: "dir", entries: data as GithubEntry[] };
  }
  return { kind: "file", file: data as GithubFileContent };
}
