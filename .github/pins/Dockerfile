# The images CI runs but never builds from, one line each, here so that Dependabot proposes their updates
# (dependabot.yml). Workflows and scripts read a line by its name (.github/pin.sh). Nothing builds this file. Node is not
# repeated here: its version is the root Dockerfile's. Majors are bumped by hand.
#
# Trivy had a compromised release (March 2026): read its security advisories before merging a new one.
FROM aquasec/trivy:0.77.0@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36 AS trivy
# Tests and CI's throwaway databases. The major is production's: change both together.
FROM postgres:18@sha256:5bf055c7e002b432aea71501b03b09c53097f68e4456a87529efb48637fae579 AS postgres
