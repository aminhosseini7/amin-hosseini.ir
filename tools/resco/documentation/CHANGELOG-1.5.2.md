# RESCO Studio 1.5.2 — Defensive validation candidate

- Enforce CSV row limits with or without final newline.
- Require normalized weights for weighted LP export; reject malformed matrices before solve/export.
- Reject nonfinite row activity in primal audit.
- Reject invalid provenance keys without inherited-property lookup.
- Require explicit boolean for shortfall-enabled service objective.
- Schema 2 and HiGHS 1.16.0 unchanged. Versioned app assets; preserve previous sources and release caches.
- Regression: 23 reference runs unchanged; 2,000 analytical random cases and 58 SciPy matrix solves matched; 17 edge checks passed. Browser E2E not verified.
