# Community & Help

`zero` is open source, and we build it in the open. Here's where to go for help, to report a bug, or to help shape the roadmap.

## Get help

- **GitHub Discussions** — ask questions and share how you're using:
  [github.com/im-ng/zero/discussions](https://github.com/im-ng/zero/discussions)
- **GitHub Issues** — report bugs or request features:
  [github.com/im-ng/zero/issues](https://github.com/im-ng/zero/issues)
- **Source** — `zero` lives at
  [github.com/im-ng/zero](https://github.com/im-ng/zero), the docs site you're reading
  is in the repo under [github.com/im-ng/zero-docs](https://github.com/im-ng/zero-docs).

## Before you ask

1. Check the [Getting Started](/started) quickstart and the relevant
   [Built-in solutions](/) page.
2. Search [Discussions](https://github.com/im-ng/zero/discussions). Your question may
   already be answered.
3. When reporting a bug, include your `zig version`, the `zero` revision, and the
   relevant `configs/.env` (redact secrets) plus the failing route/handler.

## Contributing

We welcome pull requests against the `experimental` branch for both docs and framework changes. The docs build with `bun run docs:build`.

See `AGENTS.md` in the repo root for conventions: new pages must be registered in the sidebar/nav, and `docs/0.15.2/` and `docs/0.16/` are frozen snapshots.

## Support cadence

`zero` is a learning-and-building framework today; this is the cadence we
commit to once it reaches 1.0. Until then, treat every release as potentially
breaking and pin your Zig version.

### Releases

- **Monthly patch releases** (`0.x.y`): security fixes and crash/regression
  fixes only, backported to the latest minor. No API changes.
- **Quarterly minor releases** (`0.x.0`): new backends, new middleware, new
  `Options` fields, deprecations. Backward-compatible at the interface level.
- **Six months of security backports** for the current minor line after a new
  minor ships. Older minors are community-supported only.

### Zig toolchain policy

`zero` tracks a pinned Zig version in `build.zig.zon` (`minimum_zig_version`).

- The **latest two Zig releases** are supported at any time.
- A new Zig major that breaks the build triggers a new `zero` minor within one
  quarter; the previous Zig line keeps getting security backports for six
  months.
- We do **not** promise support for Zig nightly / dev builds.

### How to stay supported

- Pin `minimum_zig_version` and the `zero` commit in your `build.zig.zon`.
- Watch the [Upgrade policy](/public-api#upgrade-policy) between minors — that
  is where breaking interface changes are announced.
- Report CVEs / security issues privately first (see the repository's
  `SECURITY.md`); they ship in the next patch, not in the public issue tracker.

## Issue triage

We use the same P0/P1/P2 language in triage as in code review, so a reported
issue maps directly to how fast it gets looked at.

### Response time

**Within 7 days** we respond to every newly opened issue or PR with a label, a
severity, and either a question or a plan. No issue stays unacknowledged.

### Severity labels

- **P0 — outage / data-loss / security**: breaks a documented feature in
  production or leaks secrets. Same-day acknowledgment, fix in the next patch.
- **P1 — correctness / major**: a feature returns wrong results or crashes on a
  supported path, no workaround. Next minor or patch.
- **P2 — quality / convenience**: missing docs, a sharper error message, an
  example gap, a nice-to-have API. Scheduled into the next minor or a backlog
  sweep.

### Closing work

- We **close explicitly**, never by silence. A closed issue states *why*: fixed
  (with commit), won't-fix (with rationale), duplicate (with link), or stale.
- **Stale policy**: no activity for 90 days on a P2 with no assignee → labeled
  `stale`, then closed 30 days later if still silent. P0/P1 are never
  auto-closed.
- A fix references the issue number in the commit so the changelog is traceable.

### What helps us help you

- Zig version (`zig version`), `zero` commit, and which backend (`DB_DIALECT`,
  `PUBSUB_BACKEND`, …).
- A minimal repro — a handler that fails — not a full app.
- The exact error and a stack trace (`std_options.logFn = zero.logger.custom`
  plus the `panic` hook already prints one). See [Error Handling](/error-handling).
