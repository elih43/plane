# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.urls import path

from plane.app.views import GithubSyncStateMappingEndpoint

urlpatterns = [
    path(
        "workspaces/<str:slug>/projects/<uuid:project_id>/github-sync-config/",
        GithubSyncStateMappingEndpoint.as_view(),
        name="github-sync-config",
    ),
]
