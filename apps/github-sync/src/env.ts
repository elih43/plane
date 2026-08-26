function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  githubWebhookSecret: required("GITHUB_WEBHOOK_SECRET"),
  planeApiToken: required("PLANE_API_TOKEN"),
  planeApiBaseUrl: required("PLANE_API_BASE_URL"),
  planeWorkspaceSlug: required("PLANE_WORKSPACE_SLUG"),
};
