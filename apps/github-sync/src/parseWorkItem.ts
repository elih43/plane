export interface WorkItemRef {
  projectIdentifier: string;
  sequenceId: number;
}

const WORK_ITEM_PATTERN = /\b([A-Za-z][A-Za-z0-9]*)-(\d+)\b/;

/**
 * Extracts a work item reference (e.g. "WEB-1234") from the PR title, falling
 * back to the branch name if the title doesn't contain one. The project
 * identifier is normalized to uppercase to match state-map.json keys.
 */
export function parseWorkItem(title: string, branchName: string): WorkItemRef | null {
  const match = WORK_ITEM_PATTERN.exec(title) ?? WORK_ITEM_PATTERN.exec(branchName);
  if (!match) return null;

  return {
    projectIdentifier: match[1].toUpperCase(),
    sequenceId: Number(match[2]),
  };
}
