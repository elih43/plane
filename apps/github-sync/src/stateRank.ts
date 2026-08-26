import { StateKey } from "./stateMap";

const RANK: Record<StateKey, number> = {
  todo: 0,
  in_progress: 1,
  in_review: 2,
  done: 3,
};

/**
 * Tracks the last known lifecycle phase per PR node_id so a stale/duplicate
 * webhook can't move a work item backward (e.g. a late "review_requested"
 * arriving after the PR was already merged).
 */
const lastKnownRank = new Map<string, number>();

export function shouldApplyState(prNodeId: string, target: StateKey): boolean {
  const targetRank = RANK[target];
  const currentRank = lastKnownRank.get(prNodeId) ?? -1;
  if (targetRank < currentRank) return false;
  lastKnownRank.set(prNodeId, targetRank);
  return true;
}
