/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { API_BASE_URL } from "@plane/constants";
import { APIService } from "@/services/api.service";

export type TGithubSyncStateMapping = {
  id?: string;
  project?: string;
  todo_state: string | null;
  in_progress_state: string | null;
  in_review_state: string | null;
  done_state: string | null;
};

export class GithubSyncService extends APIService {
  constructor() {
    super(API_BASE_URL);
  }

  async fetchStateMapping(workspaceSlug: string, projectId: string): Promise<TGithubSyncStateMapping> {
    return this.get(`/api/workspaces/${workspaceSlug}/projects/${projectId}/github-sync-config/`)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async updateStateMapping(
    workspaceSlug: string,
    projectId: string,
    data: Partial<TGithubSyncStateMapping>
  ): Promise<TGithubSyncStateMapping> {
    return this.put(`/api/workspaces/${workspaceSlug}/projects/${projectId}/github-sync-config/`, data)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }
}
