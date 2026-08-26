# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Third party imports
from rest_framework import status
from rest_framework.response import Response

# Module imports
from plane.db.models import GithubSyncStateMapping, Project
from .base import BaseAPIView
from plane.app.permissions import allow_permission, ROLE
from plane.app.serializers import GithubSyncStateMappingSerializer


class GithubSyncStateMappingEndpoint(BaseAPIView):
    @allow_permission(allowed_roles=[ROLE.ADMIN], level="PROJECT")
    def get(self, request, slug, project_id):
        project = Project.objects.get(workspace__slug=slug, pk=project_id)
        mapping, _ = GithubSyncStateMapping.objects.get_or_create(project=project)
        serializer = GithubSyncStateMappingSerializer(mapping)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @allow_permission(allowed_roles=[ROLE.ADMIN], level="PROJECT")
    def put(self, request, slug, project_id):
        project = Project.objects.get(workspace__slug=slug, pk=project_id)
        mapping, _ = GithubSyncStateMapping.objects.get_or_create(project=project)
        serializer = GithubSyncStateMappingSerializer(mapping, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
