# Owner-reported browser acceptance — 2.0.4

Date: 9 December 2026. Browser: Microsoft Edge (version and OS build not recorded). URL: https://amin-hosseini.ir/tools/resco/v2.0.4/ . Evidence: owner-supplied conversation and screenshots, not an independently witnessed browser execution.

| Test | Result | Evidence |
|---|---|---|
| Initial download | two chunks 003.bin and 037.bin failed | owner screenshot; failure was reported instead of false readiness |
| Retry and resource verification | 139/139 | owner screenshot: `Offline ready: all required files and engine chunks verified. (139/139)` |
| Network disconnected; ordinary F5 reload | passed | owner confirmation |
| Facility Location solve offline | passed | owner confirmed expected objective 260 CU, relative gap 0, optimal status |
| Save, close and reopen Edge, recover project and solve offline | passed (owner report) | owner confirmed final combined test; no separate log or output screenshot supplied |

Prior versions: 2.0.2 recovered a saved project online but failed offline refresh; 2.0.3 failed offline preparation; 2.0.4 resolved the observed workflow. The exact cause of transient server fetch failures is not independently established. The screenshot is of the readiness result, not a proof of every subsequent action. No claim is made for all browsers, OSes, storage policies, or industrial usage. Clearing storage, eviction, and live-data services are outside the verified offline scope. The local release files match the supplied 2.0.4 website ZIP, not an independently downloaded production snapshot. Historical DOI 10.5281/zenodo.24982147 remains v2.0.2 only.
