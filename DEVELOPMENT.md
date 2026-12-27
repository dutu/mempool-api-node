# Development

Requires Node.js 22.13.0 or later and npm. No build step is required.

Install development dependencies and run the offline unit tests and TypeScript checks from the repository root:

```sh
npm ci
npm test
npm run test:types
```

The unit tests use the native Node.js test runner and strict assertions. They start local HTTP and HTTPS fixtures or mock `fetch` and do not contact external servers.

## Project structure

```text
src/                  Client, validation helpers, errors and declarations
test/unit/            Offline API, transport, TLS and package tests
test/integration/     Opt-in, read-only tests against a Mempool server
test/helpers/         Shared HTTP and TLS test utilities
test/fixtures/        Test certificates
test/types/           Strict TypeScript consumer checks
```

Use the npm scripts to run the intended suite rather than invoking `node --test` without a file filter. This keeps opt-in integration tests and compile-only TypeScript fixtures separate.

## Test suites

### Unit tests

```sh
npm test
```

These tests verify constructor and argument validation, all 61 endpoint paths, HTTP methods, query parameters, response types, timeout behavior, concurrency, errors, HTTPS trust and package metadata.

### TypeScript checks

```sh
npm run test:types
```

The strict consumer fixture verifies default and named imports, all method declarations, generic JSON results, text and binary types, errors, and rejection of unsupported package subpaths. It is checked with both NodeNext and bundler module resolution.

### Integration tests

The integration suite is skipped unless `MEMPOOL_API_URL` is set. When enabled, it connects directly to that HTTP or HTTPS API URL and runs only read-only GET methods. It never broadcasts transactions or changes server state.

```sh
MEMPOOL_API_URL=https://mempool.space/api npm run test:integration
```

Set `MEMPOOL_API_URL` to a Mempool, `mempool/electrs` or compatible Esplora API base URL, including any required path prefix. The integration suite does not accept additional authentication headers. Use a test endpoint accessible without custom headers.

The base checks read the chain tip and block status. The extended check calls `getRecommendedFees()` and is skipped for HTTP 404 or 405 responses. Other HTTP errors, invalid configuration, timeouts and connection failures fail the suite.

## Package verification

Inspect the exact publication allowlist:

```sh
npm pack --dry-run
```

The package contains `src/` plus npm's standard metadata files. It has no runtime dependencies.

To verify a packed installation as a consumer:

```sh
package_dir="$(mktemp -d)"
consumer_dir="$(mktemp -d)"
tarball="$(npm pack --silent --pack-destination "$package_dir")"
cd "$consumer_dir"
npm init --yes >/dev/null
npm install --no-audit --no-fund "$package_dir/$tarball"
node --input-type=module --eval "import Mempool, { MempoolClient } from 'mempool-api-node'; if (Mempool !== MempoolClient) process.exit(1)"
```

## Continuous integration

GitHub Actions runs:

* Offline unit tests and TypeScript checks on Node.js 22, 24 and 26.
* A packed-installation smoke test on Node.js 22, verifying default and named ESM exports and zero runtime dependencies.

Live integration tests are excluded because they require an externally configured Mempool server.

## Releases

Update the version in `package.json`, regenerate `package-lock.json`, run all offline checks and review `npm pack --dry-run`. Run the integration suite against a suitable read-only server when available.

Create the release tag and GitHub release from the reviewed commit, then publish the verified package with npm. Release notes are maintained in GitHub Releases; a separate changelog is not maintained.
