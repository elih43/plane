FROM python:3.13.9-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PIP_DISABLE_PIP_VERSION_CHECK=1
ENV PIP_NO_CACHE_DIR=1

# Pin the server so a rebuild never silently picks up a new release.
ARG PLANE_MCP_SERVER_VERSION=0.3.5
RUN pip install "plane-mcp-server==${PLANE_MCP_SERVER_VERSION}"

RUN useradd --system --no-create-home mcp
USER mcp

# HTTP mode listens on 8211. Only the api-key endpoint (/http/api-key/mcp) is
# usable here: the OAuth endpoints need Plane's OAuth provider, which the
# community edition does not ship. The proxy injects the key; see Caddyfile.ce.
EXPOSE 8211
CMD ["plane-mcp-server", "http"]
