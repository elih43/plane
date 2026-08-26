# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Module imports
from .base import BaseSerializer
from plane.db.models import GithubSyncStateMapping


class GithubSyncStateMappingAPISerializer(BaseSerializer):
    """Read-only view of a project's GitHub sync state mapping for external
    integrations authenticating via API key."""

    class Meta:
        model = GithubSyncStateMapping
        fields = [
            "id",
            "project",
            "todo_state",
            "in_progress_state",
            "in_review_state",
            "done_state",
        ]
        read_only_fields = fields
