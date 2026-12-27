# Stage 9 / 9.1 E2E harnesses (local)

These scripts were used for Stage 9, 9.1 (v0.4.1) and Stage 10 batch 1 (v0.4.2) verification on 2026-12-27. They are Node + Chrome/Electron DevTools Protocol harnesses (no extra npm package). They contain machine-local paths (`E:/班级王朝`, Chrome at `C:/Program Files/Google/Chrome/Application/chrome.exe`) and are kept as reproducible evidence for this workstation.

| Script | What it verifies |
|---|---|
| `stage9-web.mjs` | Fresh guide, new-game confirm, teacher marker/class status, portrait 390x844 dialogue, period advance/bell/auto-save, load confirm, guide → class panel, reload persistence, Service Worker + offline reload, 0 console errors |
| `stage9-landscape-seat.mjs` | 844x390 landscape + 740x360 reflow: no full-page scroll, 16:9 canvas fits, seat click → 讲课中, stand → 请回座位, advance seated (no penalty) / standing (discipline -1, leadership -1, teacher note), side drawer, 0 console errors |
| `stage9-desktop-seat.mjs` | 1440x900 desktop: seat/stand via real pointer, marker updates, advance seated (no penalty) / standing (penalty), 0 console errors |
| `stage9-electron.mjs` | Packaged Electron: launch/title/version, new game, advance, auto-save files, close + relaunch auto-load, 0 console errors |
| `stage10-teacher-card.mjs` | Three-teacher status card: marker shows course/teacher/role/status, click opens dialogue-box with teacher info/line, closes; guide lesson line uses teacher name; 0 console errors |

## Prereqs
- `npm run verify`
- `npm run preview` (serves `dist/` on http://127.0.0.1:4173) for the web/desktop/landscape harnesses.
- `npm run dist:win` has produced `release/win-unpacked/ClassDynasty.exe` for the Electron harness.
- No other harness Chrome using the same CDP port/profile is running; no other ClassDynasty.exe is running.
- If the shell env injects `ELECTRON_RUN_AS_NODE=1`, clear it before launching Electron. (This is a DSH tool-environment value, not a product issue.)

## Run
```powershell
node scripts/e2e/stage9-web.mjs
node scripts/e2e/stage9-landscape-seat.mjs
node scripts/e2e/stage9-desktop-seat.mjs
node scripts/e2e/stage9-electron.mjs
node scripts/e2e/stage10-teacher-card.mjs
```

Screenshots from the final runs are under `docs/assets/stage9/e2e/`, `docs/assets/stage9/e2e-landscape/`, `docs/assets/stage9/e2e-desktop/`. The harness copies write their newest run to `.tmp/s9-e2e-shots/`, `.tmp/landscape-shots/`, `.tmp/desktop-shots/` respectively.

## Notes
- These are headless Chrome / Electron via CDP. They are **not** real Android/iOS device tests.
- The portrait web harness (v0.4.1) drops one period without sitting, so it intentionally shows the classroom reminder (discipline -1, leadership -1) in the log; that is expected and proves the shared desktop/Android rule.
- Harness teardown after a successful Electron close can leave an unsettled websocket in the Node process; the recorded assertions/screenshots are the evidence.
