# Node.js 22 LTS (Debian Bookworm / glibc) — matches Runtime: nodejs22.x in
# AxisCommunications/acap-integration-examples-aws (images-to-aws-s3/template.yaml)
FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive

# Install prerequisites from the Axis guide (git) plus tools needed for
# downloading/running the official AWS CLI v2 and AWS SAM CLI installers
RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        git \
        groff-base \
        less \
        unzip \
    && rm -rf /var/lib/apt/lists/*

# Install AWS CLI v2 (supports both x86_64 and arm64/aarch64)
RUN set -eux; \
    ARCH="$(uname -m)"; \
    case "${ARCH}" in \
        x86_64)        AWS_ARCH="x86_64" ;; \
        aarch64|arm64) AWS_ARCH="aarch64" ;; \
        *) echo "Unsupported architecture: ${ARCH}" >&2; exit 1 ;; \
    esac; \
    curl -fsSL "https://awscli.amazonaws.com/awscli-exe-linux-${AWS_ARCH}.zip" -o /tmp/awscliv2.zip; \
    unzip -q /tmp/awscliv2.zip -d /tmp; \
    /tmp/aws/install; \
    rm -rf /tmp/aws /tmp/awscliv2.zip

# Install AWS SAM CLI (supports both x86_64 and arm64/aarch64)
RUN set -eux; \
    ARCH="$(uname -m)"; \
    case "${ARCH}" in \
        x86_64)        SAM_ARCH="x86_64" ;; \
        aarch64|arm64) SAM_ARCH="arm64" ;; \
        *) echo "Unsupported architecture: ${ARCH}" >&2; exit 1 ;; \
    esac; \
    curl -fsSL "https://github.com/aws/aws-sam-cli/releases/latest/download/aws-sam-cli-linux-${SAM_ARCH}.zip" -o /tmp/aws-sam-cli.zip; \
    unzip -q /tmp/aws-sam-cli.zip -d /tmp/sam-installation; \
    /tmp/sam-installation/install; \
    rm -rf /tmp/sam-installation /tmp/aws-sam-cli.zip

# Verify all required tools are installed and on PATH
RUN node --version \
    && npm --version \
    && git --version \
    && aws --version \
    && sam --version

WORKDIR /workspace

ENTRYPOINT []
CMD ["/bin/bash"]
