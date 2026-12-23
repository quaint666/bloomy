# Bloomy: where things stand

Last edited: 2026-12-23

State on 2026-12-23. Replace, do not append.

## Working rules in force

- **Run the full suites in CI; small single checks may run locally** (H, 2026-12-23): no image builds, full test runs or scans on H's laptop. Push a branch, open a draft pull request, let CI run it.

## Done [verified 2026-12-23]

- Production runs `6c2d69109afd`, past the findings the old build had, and the `PROD_` variables are set.
- CI split into `test.yml` and `images.yml`, `test` required on `main`.
- The image scan blocks; the upgrade test runs and was shown to fail on a renamed column; `upgrade.yml` has passed.
- A weekly scan of `main` and of production's image; the scanner and PostgreSQL pins are in `.github/pins`, which Dependabot reads.

## Queue

Empty.

## Known limits

- The schema image has scan findings inside pgschema; no release seen that fixes them (v2.0.2 lists the same Go dependencies).
- The image build downloads a jar from Maven Central, which answered `429` twice on 2026-12-23; re-run the job later. A retry or a cached copy in `Dockerfile.schema` would fix it.
- `campaign_editor_test` once failed because its own server did not start within 10 s (2026-12-23, cause unknown: the test discards the server's output).
- The promote step in the homelab does not yet read the `upgrade tested:` line [stated 2026-12-23].

## Not verified

- Whether a Dependabot pull request can read the `PROD_` variables.
- A real Dependabot update to `.github/pins/Dockerfile`: it has checked the file and found nothing newer.
- The scheduled run of `scan.yml`: it has run only on pull requests.
- `deploy/scripts/ci_dryrun.py` since the workflow split.
- How any page looks: the suites cannot see layout.
