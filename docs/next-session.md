# Bloomy: where things stand

Last edited: 2026-12-23

State on 2026-12-23. Replace, do not append.

## Working rules in force

- **Run the full suites in CI; small single checks may run locally** (H, 2026-12-23): no image builds, full test runs or scans on H's laptop. Push a branch, open a draft pull request, let CI run it.

## Done [verified 2026-12-23]

- CI split into `test.yml` and `images.yml`, `test` required on `main`.
- The image scan blocks; the upgrade test runs and was shown to fail on a renamed column.

## Queue

- A weekly scheduled scan of `main`.
- Scanner and Postgres image versions in `.github/pins/Dockerfile`, where Dependabot sees them.

## Known limits

- The schema image has scan findings inside pgschema; no release seen that fixes them (v2.0.2 lists the same Go dependencies).
- The image build downloads a jar from Maven Central, which has answered `429` once; re-run the job.
- The promote step in the homelab does not yet read the `upgrade tested:` line [stated 2026-12-23].

## Not verified

- Whether a Dependabot pull request can read the `PROD_` variables.
- `deploy/scripts/ci_dryrun.py` since the workflow split.
- How any page looks: the suites cannot see layout.
