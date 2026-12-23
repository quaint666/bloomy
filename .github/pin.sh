#!/usr/bin/env bash
# Prints the image pinned under a name in .github/pins/Dockerfile, so each is written in one place. Fails when there is none.
set -euo pipefail
value=$(awk -v name="$1" '$1 == "FROM" && $NF == name { print $2 }' "$(dirname "${BASH_SOURCE[0]}")/pins/Dockerfile")
[ -n "$value" ] || { echo "pin.sh: nothing pinned as $1" >&2; exit 1; }
echo "$value"
