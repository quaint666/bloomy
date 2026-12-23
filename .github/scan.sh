#!/usr/bin/env bash
# Scans a local image for HIGH and CRITICAL vulnerabilities that have a fix. images.yml runs it before an image is
# published, scan.yml every week.
#
# Usage: scan.sh IMAGE [report]. It fails on any finding that .trivyignore.yaml does not let through; with `report` it
# only prints. The scanner reads the image from a file and never gets the Docker socket.
set -euo pipefail

# The scanner, pinned by version and digest (.github/pins/Dockerfile).
TRIVY_IMAGE=$("$(dirname "$0")/pin.sh" trivy)

code=1
[ "${2:-}" = report ] && code=0
tar=$(mktemp "${RUNNER_TEMP:-/tmp}/scan.XXXXXX")
trap 'rm -f "$tar"' EXIT
docker save "$1" -o "$tar"
chmod 0644 "$tar"
docker run --rm -v "$tar:/image.tar:ro" -v "$PWD/.trivyignore.yaml:/trivyignore.yaml:ro" \
  "$TRIVY_IMAGE" image --input /image.tar --ignorefile /trivyignore.yaml --show-suppressed \
  --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed --no-progress --exit-code "$code"
