# COCKTAILS（バーの手帳） — standalone iOS app

Capacitor app for the STUDIO **COCKTAILS** room. Canonical source:
`~/workspace/studio-portal-src/cocktails/` (local STUDIO source tree).
`tools/assemble.cjs` builds `www/` from that source with the declared
standalone transforms (see the assembler's header: BGM/account
snippets and the portal back button are cut; anything else differing
is drift). Project docs: `~/workspace/cocktails-app-2026-12-27/`
(DECISIONS.md / GAP-LEDGER.md / STORE-PREP.md).

## Pre-build gate (mandatory, C-06 案A — 2026-12-28)

Before starting ANY build (Codemagic) and before any store
submission, run the site⇔app drift check on the VM and confirm it
passes (exit code 0):

```
cd ~/workspace/app-sync-2026-12-28 && TMPDIR=~/workspace/app-sync-2026-12-28/tmp node check-sync.cjs --json runs/all.json
```

The check runs on the VM only (it reads the local canonical source
and `www/`), so it is a pre-flight step before triggering Codemagic.
Any unexplained drift blocks the build until resolved via canonical
→ re-assemble → re-check. Gate rules:
`~/workspace/app-sync-2026-12-28/BUILD-GATE.md`; spec: `SYNC-SPEC.md`
§3 in the same folder. Every `tools/assemble.cjs` run also records a
snapshot of the source files the bundle was cut from (`snapshots/`
in the project folder, identity in `bundle/bundle-meta.json`) via
the shared snapshot hook (C-06 案C).

## Build

Codemagic: see `codemagic.yaml` (`ios-unsigned` / `ios-testflight`,
the latter manual start only).
