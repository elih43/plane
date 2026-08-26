import { findProjectByIdentifier, getStateMapping, StateMapping } from "./planeClient";

export type StateKey = "todo" | "in_progress" | "in_review" | "done";

export interface ProjectStateConfig {
  projectId: string;
  states: Record<StateKey, string>;
}

const CACHE_TTL_MS = 60_000;
const cache = new Map<string, { config: ProjectStateConfig | null; expiresAt: number }>();

function toStates(mapping: StateMapping): Record<StateKey, string> | null {
  if (!mapping.todo_state || !mapping.in_progress_state || !mapping.in_review_state || !mapping.done_state) {
    return null;
  }
  return {
    todo: mapping.todo_state,
    in_progress: mapping.in_progress_state,
    in_review: mapping.in_review_state,
    done: mapping.done_state,
  };
}

/**
 * Resolves a project's identifier to its project id and GitHub sync state
 * mapping, both configured live in Plane (workspace Settings → Developer
 * Settings → GitHub Sync) rather than a static local config file. Cached
 * briefly per identifier to avoid a project list + config fetch per webhook.
 */
export async function getProjectConfig(projectIdentifier: string): Promise<ProjectStateConfig | null> {
  const cached = cache.get(projectIdentifier);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.config;
  }

  const config = await resolveProjectConfig(projectIdentifier);
  cache.set(projectIdentifier, { config, expiresAt: Date.now() + CACHE_TTL_MS });
  return config;
}

async function resolveProjectConfig(projectIdentifier: string): Promise<ProjectStateConfig | null> {
  const project = await findProjectByIdentifier(projectIdentifier);
  if (!project) return null;

  const mapping = await getStateMapping(project.id);
  if (!mapping) return null;

  const states = toStates(mapping);
  if (!states) return null;

  return { projectId: project.id, states };
}
