#!/bin/sh
# OWNER: DEV 1 — Backend; TASK: BE-01; STATUS: READY
# RESPONSIBILITIES: build existing React UI then package it with Spring Boot.
# DEPENDENCIES: JDK 21, Node/npm, frontend lockfile, Maven Wrapper.
# ACCEPTANCE CRITERIA: a single runnable JAR contains index.html and built assets.
set -eu
PROJECT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$PROJECT_DIR/frontend"
if [ ! -d node_modules ]; then
    npm ci --ignore-scripts --no-audit --no-fund
fi
npm run build
test -f dist/index.html
cd "$PROJECT_DIR"
./mvnw -Pfrontend clean verify "$@"
