/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useState } from "react";
import { observer } from "mobx-react";
import useSWR from "swr";
// plane imports
import { useTranslation } from "@plane/i18n";
import { Button } from "@makeplane/propel/components/button";
import { Select } from "@plane/blocks/select";
import { Spinner } from "@plane/blocks/spinner";
import { setToast } from "@plane/blocks/toast";
import type { IProject, IState } from "@plane/types";
// hooks
import { useProject } from "@/hooks/store/use-project";
import { useProjectState } from "@/hooks/store/use-project-state";
// services
import { GithubSyncService, type TGithubSyncStateMapping } from "@/services/github-sync.service";

type TProps = {
  workspaceSlug: string;
};

const githubSyncService = new GithubSyncService();

type TStateKey = "todo_state" | "in_progress_state" | "in_review_state" | "done_state";

const STATE_FIELDS: { key: TStateKey; i18n_label: string }[] = [
  { key: "todo_state", i18n_label: "workspace_settings.settings.github_sync.states.todo" },
  { key: "in_progress_state", i18n_label: "workspace_settings.settings.github_sync.states.in_progress" },
  { key: "in_review_state", i18n_label: "workspace_settings.settings.github_sync.states.in_review" },
  { key: "done_state", i18n_label: "workspace_settings.settings.github_sync.states.done" },
];

export const GithubSyncRoot = observer(function GithubSyncRoot(props: TProps) {
  const { workspaceSlug } = props;
  // plane hooks
  const { t } = useTranslation();
  // mobx stores
  const { workspaceProjectIds, getProjectById } = useProject();
  const { fetchProjectStates, stateMap } = useProjectState();
  // local state
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [mapping, setMapping] = useState<TGithubSyncStateMapping | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch this project's states whenever the selected project changes
  const { isLoading: isLoadingStates } = useSWR(
    selectedProjectId ? `PROJECT_STATES_${workspaceSlug}_${selectedProjectId}` : null,
    selectedProjectId ? () => fetchProjectStates(workspaceSlug, selectedProjectId) : null
  );

  // Fetch the existing mapping for the selected project
  useSWR(
    selectedProjectId ? `GITHUB_SYNC_CONFIG_${workspaceSlug}_${selectedProjectId}` : null,
    selectedProjectId ? () => githubSyncService.fetchStateMapping(workspaceSlug, selectedProjectId) : null,
    {
      onSuccess: (data) => setMapping(data),
    }
  );

  useEffect(() => {
    if (!selectedProjectId) setMapping(null);
  }, [selectedProjectId]);

  const projects = (workspaceProjectIds ?? [])
    .map((projectId) => getProjectById(projectId))
    .filter((project): project is IProject => !!project);
  const selectedProject = selectedProjectId ? (getProjectById(selectedProjectId) ?? null) : null;

  const projectStates = selectedProjectId
    ? Object.values(stateMap).filter((state) => state.project_id === selectedProjectId)
    : [];

  const handleSave = async () => {
    if (!selectedProjectId || !mapping) return;
    setIsSaving(true);
    try {
      const updated = await githubSyncService.updateStateMapping(workspaceSlug, selectedProjectId, mapping);
      setMapping(updated);
      setToast({
        type: "success",
        title: t("workspace_settings.settings.github_sync.toasts.updated.title"),
        message: t("workspace_settings.settings.github_sync.toasts.updated.message"),
      });
    } catch (error: unknown) {
      const message =
        (error as { error?: string } | undefined)?.error ??
        t("workspace_settings.settings.github_sync.toasts.not_updated.message");
      setToast({
        type: "error",
        title: t("workspace_settings.settings.github_sync.toasts.not_updated.title"),
        message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-col gap-2">
        <span className="text-sm font-medium text-secondary">
          {t("workspace_settings.settings.github_sync.project")}
        </span>
        <Select<IProject>
          getValues={() => projects}
          value={selectedProject}
          onChange={(value) => setSelectedProjectId(value)}
          getOptionValue={(project) => project.id}
          getOptionLabel={(project) => `${project.name} (${project.identifier})`}
          placeholder={t("workspace_settings.settings.github_sync.select_project")}
        >
          <Select.Trigger variant="select-lg">
            <Select.Value />
          </Select.Trigger>
        </Select>
      </div>

      {selectedProjectId && (
        <>
          {isLoadingStates || !mapping ? (
            <div className="flex items-center justify-center py-10">
              <Spinner />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {STATE_FIELDS.map(({ key, i18n_label }) => (
                <div key={key} className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-secondary">{t(i18n_label)}</span>
                  <Select<IState>
                    getValues={() => projectStates}
                    value={projectStates.find((state) => state.id === mapping[key]) ?? null}
                    onChange={(value) => setMapping({ ...mapping, [key]: value })}
                    getOptionValue={(state) => state.id}
                    getOptionLabel={(state) => state.name}
                    placeholder={t("workspace_settings.settings.github_sync.select_state")}
                    pinSelected={false}
                  >
                    <Select.Trigger variant="select-lg">
                      <Select.Value />
                    </Select.Trigger>
                  </Select>
                </div>
              ))}

              <div className="mt-2">
                <Button
                  variant="primary"
                  size="md"
                  stretch="auto"
                  label={t("workspace_settings.settings.github_sync.save")}
                  onClick={handleSave}
                  loading={isSaving}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
});
