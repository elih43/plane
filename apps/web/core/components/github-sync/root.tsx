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
import { Button } from "@plane/propel/button";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import { CustomSelect, Spinner } from "@plane/ui";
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
        type: TOAST_TYPE.SUCCESS,
        title: t("workspace_settings.settings.github_sync.toasts.updated.title"),
        message: t("workspace_settings.settings.github_sync.toasts.updated.message"),
      });
    } catch (error: unknown) {
      const message =
        (error as { error?: string } | undefined)?.error ??
        t("workspace_settings.settings.github_sync.toasts.not_updated.message");
      setToast({
        type: TOAST_TYPE.ERROR,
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
        <span className="text-sm text-custom-text-200 font-medium">
          {t("workspace_settings.settings.github_sync.project")}
        </span>
        <CustomSelect
          value={selectedProjectId}
          label={
            selectedProjectId
              ? getProjectById(selectedProjectId)?.name
              : t("workspace_settings.settings.github_sync.select_project")
          }
          onChange={(value: string) => setSelectedProjectId(value)}
          input
        >
          {(workspaceProjectIds ?? []).map((projectId) => {
            const project = getProjectById(projectId);
            if (!project) return null;
            return (
              <CustomSelect.Option key={projectId} value={projectId}>
                {project.name} ({project.identifier})
              </CustomSelect.Option>
            );
          })}
        </CustomSelect>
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
                  <span className="text-sm text-custom-text-200 font-medium">{t(i18n_label)}</span>
                  <CustomSelect
                    value={mapping[key]}
                    label={
                      projectStates.find((state) => state.id === mapping[key])?.name ??
                      t("workspace_settings.settings.github_sync.select_state")
                    }
                    onChange={(value: string) => setMapping({ ...mapping, [key]: value })}
                    input
                  >
                    {projectStates.map((state) => (
                      <CustomSelect.Option key={state.id} value={state.id}>
                        {state.name}
                      </CustomSelect.Option>
                    ))}
                  </CustomSelect>
                </div>
              ))}

              <div className="mt-2">
                <Button variant="primary" size="lg" onClick={handleSave} loading={isSaving}>
                  {t("workspace_settings.settings.github_sync.save")}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
});
