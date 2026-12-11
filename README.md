# openworkflow-pocketbase

An [OpenWorkflow](https://openworkflow.dev) backend implementation for [PocketBase](https://github.com/pocketbase/pocketbase).

## Install

```sh
npm install openworkflow-pocketbase openworkflow
```

`openworkflow` is a peer dependency (ESM-only, Node ≥ 22.22). The PocketBase JS SDK is a regular
dependency, so an app that only has `pocketbase-sveltekit` installed needs nothing else.

## Usage

```ts
import { OpenWorkflow } from "openworkflow";
import { BackendPocketBase } from "openworkflow-pocketbase";

const backend = new BackendPocketBase({
  url: "http://localhost:8090",
  email: process.env.PB_SUPERUSER_EMAIL!,
  password: process.env.PB_SUPERUSER_PASSWORD!,
  namespaceId: "default", // optional; defaults to "default"
});

const ow = new OpenWorkflow({ backend });
// defineWorkflow / run / newWorker exactly as with BackendSqlite / BackendPostgres —
// the Worker + replay engine are unchanged.
```

Advanced — pass a pre-authed client you own (e.g. one shared across namespaces):

```ts
import PocketBase from "pocketbase";

const pb = new PocketBase("http://localhost:8090");
await pb.collection("_superusers").authWithPassword(email, password);

const backend = new BackendPocketBase({ client: pb, namespaceId: "team-a" });
```

The binding sets `autoCancellation(false)` (workers poll repeatedly), authenticates lazily,
and re-authenticates once on a `401`.

## Compatibility

- Requires `openworkflow` **0.12** (`^0.12.0`). The `Backend` contract is imported from
  `openworkflow/backend`, the entry point 0.12.0 added for custom backends. OpenWorkflow marks
  it experimental: it can change in a minor release before 1.0, so each minor is supported
  explicitly.
- Targets PocketBase's OpenWorkflow plugin **schema v7** (`pocketbase-openworkflow` v0.2.0+, velabase v0.40.6-beta.1+).

## Development & tests

```sh
npm install
npm run build        # tsc -> dist/ (ESM + .d.ts)
npm run test:unit    # unit tests only (no server needed)
```

**Conformance** runs OpenWorkflow's shared backend suite against a live PocketBase instance. Start a
server and point the tests at it:

```sh
# from a PocketBase checkout (with the openworkflow plugin):
go build -o /tmp/pocketbase ./examples/base
/tmp/pocketbase superuser upsert test@example.com openworkflow-test-pw --dir /tmp/pb_data
/tmp/pocketbase serve --dir /tmp/pb_data --http 127.0.0.1:8090 &

PB_URL=http://127.0.0.1:8090 \
PB_SUPERUSER_EMAIL=test@example.com \
PB_SUPERUSER_PASSWORD=openworkflow-test-pw \
  npm test
```

CI does the same against the newest velabase release, betas included
(`.github/workflows/conformance.yml`, which can also be run by hand against a given release).

### Conformance suite

`test/conformance.test.ts` runs `testBackend()` from `openworkflow/testing`: the suite
OpenWorkflow's own PostgreSQL and SQLite backends run, published with the package since
0.12.0. It comes from the installed `openworkflow`, so upgrading the dependency upgrades the
suite with it.

One test (`…older than the idempotency period`) is skipped by name in `vitest.config.ts`: it
moves time with `vi.spyOn(Date, "now")`, which cannot reach the remote server's clock.

## Releasing

Publishing is done by `.github/workflows/release.yml` via npm trusted publishing (OIDC, with
provenance); no npm token is stored in the repo. Bump the version, then push a matching tag:

```sh
npm version patch   # or minor / major; commits and tags vX.Y.Z
git push --follow-tags
```

The workflow refuses to publish if the tag and `package.json` version disagree, and runs the
full conformance suite against the newest velabase release first.
