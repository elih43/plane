# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Django imports
from django.db import models

# Module imports
from .project import ProjectBaseModel


class GithubSyncStateMapping(ProjectBaseModel):
    """
    Per-project mapping of GitHub PR lifecycle phases to Plane work item
    states, consumed by the external github-sync service via the public API.
    """

    todo_state = models.ForeignKey(
        "db.State", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    in_progress_state = models.ForeignKey(
        "db.State", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    in_review_state = models.ForeignKey(
        "db.State", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    done_state = models.ForeignKey(
        "db.State", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )

    class Meta:
        unique_together = ["project", "deleted_at"]
        verbose_name = "Github Sync State Mapping"
        verbose_name_plural = "Github Sync State Mappings"
        db_table = "github_sync_state_mappings"
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.project.identifier} github-sync state mapping"
