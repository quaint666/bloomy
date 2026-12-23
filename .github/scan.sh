#!/usr/bin/env bash
# Scans a local image for HIGH and CRITICAL vulnerabilities that have a fix. images.yml runs it before an image is
# published, scan.yml every week.
#
# Usage: scan.sh IMAGE [report]. It fails on any finding that .trivyignore.yaml does not let through; with `report` it
# only prints. The scanner reads the image from a file and never gets the Docker socket.
set -euo pipefail

# The scanner, pinned by version and digest and bumped by hand: read its security advisories first
# (github.com/aquasecurity/trivy/security/advisories). Dependabot does not see this line.
TRIVY_IMAGE=aquasec/trivy:0.77.0@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36

code=1
[ "${2:-}" = report ] && code=0
tar=$(mktemp "${RUNNER_TEMP:-/tmp}/scan.XXXXXX")
trap 'rm -f "$tar"' EXIT
docker save "$1" -o "$tar"
chmod 0644 "$tar"
docker run --rm -v "$tar:/image.tar:ro" -v "$PWD/.trivyignore.yaml:/trivyignore.yaml:ro" \
  "$TRIVY_IMAGE" image --input /image.tar --ignorefile /trivyignore.yaml --show-suppressed \
  --scanners vuln --severity HIGH,CRITICAL --ignore-unfixed --no-progress --exit-code "$code"
