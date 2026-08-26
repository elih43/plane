# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Third party imports
from rest_framework import status
from rest_framework.response import Response

# Module imports
from plane.api.serializers import GithubSyncStateMappingAPISerializer
from plane.app.permissions import ProjectEntityPermission
from plane.db.models import GithubSyncStateMapping
from .base import BaseAPIView


class GithubSyncStateMappingAPIEndpoint(BaseAPIView):
    """Read-only lookup of a project's configured GitHub sync state mapping,
    for the external github-sync service to consume via API key."""

    permission_classes = [ProjectEntityPermission]

    def get(self, request, slug, project_id):
        mapping = GithubSyncStateMapping.objects.filter(
            workspace__slug=slug, project_id=project_id
        ).first()
        if mapping is None:
            return Response(
                {"detail": "No GitHub sync state mapping configured for this project."},
                status=status.HTTP_404_NOT_FOUND,
            )
        serializer = GithubSyncStateMappingAPISerializer(mapping)
        return Response(serializer.data, status=status.HTTP_200_OK)
