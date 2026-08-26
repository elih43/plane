import { parseWorkItem } from "./parseWorkItem";
import { getProjectConfig, StateKey } from "./stateMap";
import { createIssueLink, findIssueByIdentifier, updateIssueState } from "./planeClient";
import { shouldApplyState } from "./stateRank";

export interface PullRequestPayload {
  action: string;
  pull_request: {
    node_id: string;
    title: string;
    html_url: string;
    draft: boolean;
    merged: boolean;
    head: { ref: string };
  };
}

function targetState(payload: PullRequestPayload): StateKey | null {
  const { action, pull_request: pr } = payload;

  switch (action) {
    case "opened":
      return pr.draft ? "todo" : "in_progress";
    case "ready_for_review":
      return "in_progress";
    case "converted_to_draft":
      return "todo";
    case "review_requested":
      return "in_review";
    case "closed":
      return pr.merged ? "done" : null;
    default:
      return null;
  }
}

export async function handlePullRequestEvent(payload: PullRequestPayload): Promise<void> {
  const { pull_request: pr } = payload;

  const ref = parseWorkItem(pr.title, pr.head.ref);
  if (!ref) {
    console.log(`No work item reference found in PR "${pr.title}"`);
    return;
  }

  const [projectConfig, issue] = await Promise.all([
    getProjectConfig(ref.projectIdentifier),
    findIssueByIdentifier(ref.projectIdentifier, ref.sequenceId),
  ]);

  if (!projectConfig) {
    console.log(`No GitHub sync config found for project "${ref.projectIdentifier}", skipping`);
    return;
  }
  if (!issue) {
    console.log(`No issue found for ${ref.projectIdentifier}-${ref.sequenceId}, skipping`);
    return;
  }

  await createIssueLink(projectConfig.projectId, issue.id, {
    title: pr.title,
    url: pr.html_url,
  });

  const state = targetState(payload);
  if (!state) return;

  if (!shouldApplyState(pr.node_id, state)) {
    console.log(`Ignoring stale/out-of-order transition to "${state}" for PR ${pr.node_id}`);
    return;
  }

  await updateIssueState(projectConfig.projectId, issue.id, projectConfig.states[state]);
}
