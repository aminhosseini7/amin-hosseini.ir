# RESCO Studio 1.5.1 — Deployment reliability

Base: uploaded site snapshot ZIP, commit comment e91e0ab3f23d997dcc13c6930d21f4db4ec87542. Scientific models, datasets and HiGHS 1.16.0 unchanged. Project schema remains 2 (schema 1 is accepted and normalized).

- Versioned module tree `src-1.5.1/` and stylesheet; retain previous `src/` and stylesheet for rollout/rollback.
- Worker startup handshake verifies release, schema and solver identity before sending input.
- 1,354,300 bytes gzip payload split into 42 independent static files (32 KiB, last smaller); per-part, assembled and original WASM SHA-256 checks.
- Dedicated IndexedDB engine store, verified completed-part reuse, retries with backoff, configurable inactivity windows (65/120/180 seconds), progress, cancel/resume, raw WASM manual import, optional persistent storage request.
- Release-scoped Service Worker verifies complete shell before installation, defers activation while older tabs are active, avoids chunk interception, preserves original release cache for rollback, and never clears the projects database.
- Diagnostics export includes structured codes and coarse connection/context state only, no project input.
- Online release not verified on the real host. Browser end-to-end testing blocked by environment policy; Node and local HTTP tests passed. See accompanying reports and deployment instructions.
