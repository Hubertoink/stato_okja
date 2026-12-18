# Container security

## Build and publication policy

- The daily scan runs at 05:23 UTC on the default branch. It rebuilds the current
  source with fresh base images and runtime package layers on native AMD64 and
  ARM64 runners. It never deploys. Both jobs must pass the required check.
- SARIF reports retain all vulnerability severities, including findings without
  a published fix. AMD64 keeps the three existing Code Scanning categories.
  ARM64 reports are attached as the trivy-arm64 workflow artifact so identical
  package alerts are not imported twice. Check this artifact for ARM-only issues.
- Scanner errors and fixable HIGH/CRITICAL findings block publication. LOW/MEDIUM
  findings remain visible for triage and are not silently suppressed.
- Publishing jobs first upload an untagged candidate by its content digest. Every
  requested architecture is scanned before deployment/release tags are assigned
  to that same digest. SBOM/provenance attestations are retained; no rebuild takes
  place after approval by the scanner. A failed candidate may remain untagged in
  GHCR but is never promoted by this workflow.
- Manual and automatic `latest` promotions resolve release tags to immutable
  digests, scan AMD64 and ARM64, and verify local frontend proxy routing on
  both platforms. Only these jobs may assign latest. Automatic latest tags
  from the image metadata action are disabled, including for On-Prem builds.
- A green scan of rebuilt source does not certify previously deployed images.
  Existing installations need a new tested release and container replacement.

## Runtime images

All three runtimes use Alpine 3.25. Docker runs the package update in the
runner stage, which is rebuilt for scans and publication. The final stage copies
the complete resulting filesystem, including the APK database and release
metadata. This leaves the original BusyBox layer out of the shipped image.
Both the CI and registry checks validate the target architecture and OS
package inventory. The scanner must detect musl and the appropriate service
dependencies (Nginx, libpq or the sharp Node package). Missing inventories
fail the check even when Trivy reports zero vulnerabilities. Previously
published Debian images are recognized by their Debian package inventory.

- Backend compiles TypeScript on the build host. Node 24 and the production
  modules come from the target architecture's Alpine image so native libraries
  use musl throughout. The non-root build step checks dependency resolution
  and encodes a PNG. Keep the node user at UID 1000, writable uploads, tar,
  gzip and find for existing installers and restores.
- Frontend uses Alpine's stable Nginx package as UID 101. The main config puts
  runtime files under /tmp for read-only deployments. Keep wget and sleep
  for the health and installer probes. Access logs omit URLs and referrers
  because links can contain private tokens. Release and On-Prem builds use /api with the local
  proxy. Branch builds retain their configured modes. The workflow compares
  each platform's actual Nginx configuration with the checked-in source.
- Backup takes the four PostgreSQL 16 clients from the matching official
  Alpine image. Alpine supplies libpq.so.5 as a tracked package. The tests
  used libpq 19 with PostgreSQL 16.16 tools and a local PostgreSQL 16 server.
  Keep the locking and archive tools. Test real dumps, restores, permission
  handling and retention when updating this image.

### Support and upgrades

The original ARM64 BusyBox packages lagged the AMD64 fixes. The runtimes use
the signed oils-for-unix-binsh package as /bin/sh and install the command-line
utilities required by each service. The [Alpine release feed](https://alpinelinux.org/releases.json)
lists 2027-05-01 as the community support deadline for 3.25. The main
repository has a longer support period. Trivy 0.70.0 did not know this
branch's end-of-life date during testing. The daily Dependency health workflow
checks the community date separately, warns during the last 45 days and fails
at expiry or when support data is missing.

Before expiry, evaluate the next supported release or a return to the default
shell once both platforms have patched packages. Keep the Alpine versions of
Node production dependencies and PostgreSQL clients aligned with their runners.
Repeat both platform scans, installation, proxy and restore tests. The exact
Node and PostgreSQL versions still need upstream maintenance because the APK
inventory does not track binaries copied from the official images.

### Alpine comparison on 2026-12-18

Local Trivy 0.70.0 with the same database as the Debian comparison below.
AMD64 and emulated ARM64 reported the same results. Counts apply to rebuilt
images. Deployed installations and previously published tags are unchanged.

| Runtime | Debian findings | Alpine findings | Alpine packages | AMD64 size before / after (MB) |
| --- | ---: | ---: | ---: | ---: |
| Backend | 213 | 0 | 33 | 132.8 / 103.3 |
| Frontend | 214 | 0 | 34 | 79.9 / 13.3 |
| Backup | 253 | 0 | 38 | 43.1 / 8.1 |

The AMD64 installation took 23.7 seconds to become ready. Median
/api/health latency was 2.72 ms for 50 warm requests. Memory after the first
backup was 75.76 MiB for the backend, 12.88 MiB for Nginx and 2.32 MiB for the
backup service. Both platforms passed the installation and restore tests on
Docker Desktop with ARM64 under emulation.

The backend scan additionally identified 298 Node packages. The old ARM64
BusyBox images failed the same gate as a negative control. A zero result is
specific to the database snapshot and [Alpine advisory coverage](https://trivy.dev/docs/latest/coverage/os/alpine/).
It is not proof of the absence of vulnerabilities.

### Earlier Debian comparison on 2026-12-18

Local Trivy 0.70.0 results per architecture with one frozen vulnerability DB.
Both architectures had the same counts for the release and selected builds.

| Runtime | 1.27.2 | Selected | HIGH before / after | CRITICAL before / after |
| --- | ---: | ---: | ---: | ---: |
| Backend | 213 | 213 | 9 / 9 | 1 / 1 |
| Frontend | 393 | 214 | 64 / 50 | 1 / 0 |
| Backup | 253 | 253 | 52 / 52 | 0 / 0 |
| Total | 859 | 680 | 125 / 111 | 2 / 1 |

The number of distinct vulnerability identifiers fell from 243 to 173.
No finding in the selected images had a fixed version in that snapshot.
Recheck when updated packages appear. The remaining CRITICAL zlib1g finding
is [CVE-2023-45853](https://security-tracker.debian.org/tracker/CVE-2023-45853).
Debian records that Bookworm's zlib does not build the affected MiniZip code.
The separate MiniZip library was absent from the backend. Keep the report visible.

The Trixie backend trial raised HIGH findings to 48. A Bookworm backup required
extra dependencies and raised the total for that image to 355. Alpine returned
zero on AMD64 but 39 findings on ARM64, including 12 fixable HIGH findings for
BusyBox packages. The tested ARM64 repositories still served older versions.
Reconsider Alpine when both architectures pass with supported packages and
the installation, image processing, proxy and restore tests pass. Compare
[vendor coverage](https://trivy.dev/docs/latest/coverage/os/alpine/) before
drawing conclusions from differences in counts across distributions.

### Earlier Debian AMD64 smoke measurements

Local Docker Desktop, using onprem-1.27.2 for the reference installation.
Image sizes are decimal MB reported by Docker. Memory is a docker stats sample
after the first successful scheduled backup and the HTTP probes.

| Runtime | MB before / after | MiB before / after |
| --- | ---: | ---: |
| Backend | 187.7 / 132.8 | 95.27 / 80.28 |
| Frontend | 81.1 / 79.9 | 14.14 / 13.23 |
| Backup | 43.1 / 43.1 | 1.00 / 0.97 |

Warm HTTP medians (50 requests per endpoint after five warm-ups) were 3.03
vs 2.94 ms for /api/health, 4.05 vs 3.80 ms for /api/auth/public-config
and 1.37 vs 1.16 ms for /. Earlier probes before synchronization measured
82.04 vs 82.21 MiB for the backend and 1.27 vs 6.23 MiB for the backup
process. Treat these samples as smoke checks only. They are sensitive to
background work and do not establish a performance improvement. ARM64 images
were tested under emulation against an isolated native PostgreSQL 16 instance.
The CI matrix provides the native ARM64 checks on the next workflow run.

## Validation

```sh
node --test scripts/container-security.test.mjs scripts/check-runtime-security.test.cjs scripts/security-tooling.test.mjs
bash scripts/test-backup-image.sh stato-backup:security-scan
```

The backup test creates an isolated database, network and volume, verifies dump
checksums, restores into a second database and compares restored upload contents.
It removes its disposable resources on exit. On Windows/Git Bash, set
`MSYS_NO_PATHCONV=1` when calling it to preserve Docker mount paths.

## Triage on 2026-09-05

The original 40 alerts were ten OpenSSL CVEs repeated for libssl3 and libcrypto3
in the backend and backup images. Updating 3.5.7-r0 to 3.5.8-r0 addresses them.
Fresh scans also exposed util-linux findings inherited through unused libuuid
dependencies (removed with the unused server/image-filter components), and two
qs findings (CVE-2026-82417, CVE-2026-82562), addressed with qs 6.16.0.

Dependabot alerts, automated security fixes, secret scanning and push protection
were enabled in GitHub. Newly visible npm alerts also cover build tooling and
other application dependencies. Review the generated Dependabot PRs separately;
a clean final container scan does not establish that the complete npm dependency
tree is free of vulnerabilities. Frontend lint is now part of the quality gate.

## Dependency follow-up

The follow-up updates React Router to 7.18.2 and Vite to the security-supported
6.4 line, plus the compatible minor/patch dependency group. The lockfile includes
fast-uri 3.1.7, postcss-selector-parser 6.1.4, fflate 0.8.3 and nanoid 3.3.18.
js-yaml 3/4 stay on their respective patched major versions; Swagger 11.4.7
brings patched js-yaml 5.3.0, replacing the Docker-only npm installation.
The Trivy setup action is pinned to 0.3.1, including its script-injection fix.

Router regressions cover public survey links, protected deep links, navigation,
restricted admin routes and password/terms gates. ELK compatibility tests check
branch layouts in both application directions for non-overlapping nodes.

Node 26 Docker updates are deferred while the project requires Node 24 LTS.
TypeScript 7 is deferred because ts-jest still needs the TypeScript 5 compiler API.
Dependabot ignores those major updates until a deliberate toolchain migration.
The optional Lucide and concurrently major updates remain separate reviews.

## Triage on 2026-11-17

The default-branch scan reported 227 open Trivy findings: 226 Debian Bookworm
package findings and one npm finding, representing 105 distinct vulnerability
identifiers. Frontend and backup scans were empty. The increase followed the
2026-11-11 backend switch from Alpine to Bookworm for the Node security release;
the scan immediately before that change contained only the npm finding.

### npm dependencies

The root and desktop manifests override only affected minimatch versions
(`>=7 <11.0.1`) to 11.0.1. This covers the runtime archiver/readdir-glob chain,
Nest CLI, lint/test/build tooling and electron-builder, including nested 9.x
copies. Unaffected 3.x and 5.x consumers retain their existing major-version API.
The root also overrides affected glob versions (`>=9 <=14.0.1`) to 14.0.2 after
the follow-up audit identified its cancellation bug in development dependencies.
Keep these overrides until the parent packages require patched versions.

- [minimatch advisory, CVE-2026-118764](https://github.com/advisories/GHSA-g3hv-75wg-m249)
- [glob advisory, CVE-2026-118773](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)

Both lockfile audits reported zero vulnerabilities after these changes. This is
a point-in-time result, not a guarantee against future advisories. Validation
covered backend tests (including streamed ZIP exports), frontend tests and PWA
build, and desktop tests and Windows directory packaging.

### Desktop runtime

Electron 44.11.1 and 44.11.3 still embed Node 24.22.2, so the existing runtime
gate correctly blocks their installers. Desktop moves to Electron 45.3.3,
whose embedded Node 24.22.3 passes the unchanged gate. This is a major Electron
upgrade; the real Electron smoke suite covers startup, server connections,
sandbox/IPC isolation, previews/downloads, updater integrity, saved credentials,
offline recovery and window controls.
Source: [Electron 45.3.3 release](https://github.com/electron/electron/releases/tag/v45.3.3).

### Bookworm findings that do not affect the reported binary packages

| Finding | GitHub alerts | Vendor evidence |
| --- | --- | --- |
| CVE-2023-45853, zlib1g | #812 | Debian does not build the affected contrib/minizip code into the Bookworm zlib binaries. |
| CVE-2026-3184, util-linux binaries | #421, #492, #699, #718, #756, #767, #801, #809 | Bookworm's util-linux source does not build the affected login program; it moved there only in 2.40.2-3. |

Sources: [Debian zlib assessment](https://security-tracker.debian.org/tracker/CVE-2023-45853)
and [Debian util-linux assessment](https://security-tracker.debian.org/tracker/CVE-2026-3184).
These conclusions apply to those specific Bookworm packages, not every package
or future version with the same CVE. A missing fixed version alone is not a
reason to dismiss an alert. For example, Bookworm's PAM CVE-2025-6020 and zlib
CVE-2026-85091 remain vendor-confirmed package issues, whose exploitability also
depends on which functionality the application invokes.

All-severity reporting and publication gates remain enabled. No blanket CVE
ignore list or bulk alert dismissal is introduced by this triage.

### Backend runtime

The official Node 24 Alpine images now supply Node 24.22.3 for AMD64 and ARM64.
The backend returns to that image family, updates Alpine packages, and rejects
any base below the existing Node 24.22.3 security baseline. No manually downloaded
Node binary or curl dependency stack is added. The native sharp smoke test still
runs inside every built architecture before publication.

Both AMD64 and ARM64 backend candidates had zero Trivy findings across all
severities with the 2026-11-17 database and passed native sharp image processing.
The AMD64 backend also started against an isolated PostgreSQL 16 database,
applied all 53 migrations and served a healthy API with a read-only rootfs,
non-root user and all capabilities dropped.
A Trixie comparison still had 202 findings, including
46 HIGH, so switching to newer Debian alone was not selected. Scan counts are
vendor/package-based and do not substitute for compatibility tests or prove that
every reported CVE is reachable from StatO. Existing Bookworm deployments need
an updated image; source changes alone do not remediate installed containers.

## 2026-12-12 dependency update

- Root and Desktop use minimatch 11.0.10 for consumers of versions 7 through
  11.0.9. Consumers of versions 3 and 5 retain their original major.
  The root build and Desktop use glob 14.0.6.
- The standalone Windows build uses NSIS. Its local npm configuration skips
  automatic peer installation to avoid the unused Squirrel installer and
  its temp/rimraf/glob 7 chain. This applies to every peer in Desktop.
  The Desktop test suite runs npm ls with peer validation enabled and
  permits only the missing Squirrel peer. Remove the setting when
  app-builder-lib makes Squirrel optional or no longer pulls in legacy glob.
- The Desktop overrides select ASAR 4.3.4 and tar 8.1.7 for build tools
  still requesting ASAR 3 and tar 7. Check the real NSIS build and updater
  smoke suite after changing these overrides. Retire them once upstream
  dependencies include the fixes.
- Check both lockfiles with `npm audit` and `npm audit --prefix desktop`.
  CodeQL checks JavaScript, TypeScript and Actions on pull requests, pushes
  to main and dev, and weekly. Trivy remains the image publication gate.
