import { env } from "./env";

interface IssueLink {
  id: string;
  url: string;
  metadata?: Record<string, unknown> | null;
}

interface IssueByIdentifier {
  id: string;
  sequence_id: number;
}

interface ProjectListItem {
  id: string;
  identifier: string;
}

export interface StateMapping {
  todo_state: string | null;
  in_progress_state: string | null;
  in_review_state: string | null;
  done_state: string | null;
}

function workspaceUrl(): string {
  return `${env.planeApiBaseUrl}/workspaces/${env.planeWorkspaceSlug}`;
}

function baseUrl(projectId: string): string {
  return `${workspaceUrl()}/projects/${projectId}`;
}

async function planeFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": env.planeApiToken,
      ...init.headers,
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Plane API ${init.method ?? "GET"} ${path} failed: ${res.status} ${body}`);
  }
  return res;
}

/**
 * Finds an issue directly by its human-readable identifier (e.g. "BAKE-269").
 * This hits Plane's single-issue-by-identifier endpoint, which is a targeted
 * lookup — not the project's paginated issues list. That list endpoint was
 * measured at 13+ seconds for a project with a few hundred issues (and its
 * `sequence_id` query param doesn't actually filter server-side), which is
 * what caused GitHub's webhook delivery timeout in the first place.
 */
export async function findIssueByIdentifier(
  projectIdentifier: string,
  sequenceId: number
): Promise<IssueByIdentifier | null> {
  const res = await fetch(`${workspaceUrl()}/issues/${projectIdentifier}-${sequenceId}/`, {
    headers: { "X-Api-Key": env.planeApiToken },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Plane API GET issue-by-identifier failed: ${res.status} ${body}`);
  }
  return (await res.json()) as IssueByIdentifier;
}

/**
 * Finds a project's id by its identifier (e.g. "BAKE"). There's no
 * server-side identifier filter, so this lists all workspace projects and
 * matches client-side.
 */
export async function findProjectByIdentifier(identifier: string): Promise<{ id: string } | null> {
  const res = await planeFetch(`${workspaceUrl()}/projects/`);
  const data = (await res.json()) as { results?: ProjectListItem[] } | ProjectListItem[];
  const results = Array.isArray(data) ? data : (data.results ?? []);
  const project = results.find((p) => p.identifier === identifier);
  return project ? { id: project.id } : null;
}

/**
 * Fetches the admin-configured GitHub sync state mapping for a project.
 * Returns null if the project hasn't been configured yet (404).
 */
export async function getStateMapping(projectId: string): Promise<StateMapping | null> {
  const res = await fetch(`${baseUrl(projectId)}/github-sync-config/`, {
    headers: { "X-Api-Key": env.planeApiToken },
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Plane API GET github-sync-config failed: ${res.status} ${body}`);
  }
  return (await res.json()) as StateMapping;
}

export async function updateIssueState(projectId: string, issueId: string, stateId: string): Promise<void> {
  await planeFetch(`${baseUrl(projectId)}/issues/${issueId}/`, {
    method: "PATCH",
    body: JSON.stringify({ state: stateId }),
  });
}

export async function listIssueLinks(projectId: string, issueId: string): Promise<IssueLink[]> {
  const res = await planeFetch(`${baseUrl(projectId)}/issues/${issueId}/links/`);
  const data = (await res.json()) as { results?: IssueLink[] } | IssueLink[];
  return Array.isArray(data) ? data : (data.results ?? []);
}

/**
 * Plane's IssueLinkCreateSerializer only accepts title/url/issue_id (arbitrary
 * `metadata` is silently dropped) and already enforces one link per URL per
 * issue server-side, so the PR's html_url itself is the dedup key.
 */
export async function createIssueLink(
  projectId: string,
  issueId: string,
  params: { title: string; url: string }
): Promise<void> {
  const existing = await listIssueLinks(projectId, issueId);
  const alreadyLinked = existing.some((link) => link.url === params.url);
  if (alreadyLinked) return;

  await planeFetch(`${baseUrl(projectId)}/issues/${issueId}/links/`, {
    method: "POST",
    body: JSON.stringify({
      title: params.title,
      url: params.url,
    }),
  });
}
