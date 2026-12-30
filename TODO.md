# 14-Day Improvement Backlog (health-tracker-system)

## Week 1: Hygiene & Mesh API Foundation
- [x] **Day 1 (Light · 1–2 commits):** Add `.env.example` with `MESH_API_KEY=` and `MESH_BASE_URL=`, and verify `.env`, `node_modules/`, and `dist/` are in `.gitignore`.
- [x] **Day 2 (Dark · 4–5 commits):** Create `src/lib/meshClient.ts` wrapper, add request timeout/error handling, export TypeScript response types, and add basic input sanitization.
- [x] **Day 3 (Light · 1 commit):** Update `README.md` with project overview, local setup steps, and environment variable instructions.
- [ ] **Day 4 (Medium · 3 commits):** Add strict TypeScript types for health metrics (workouts, sleep, calories, hydration) in `src/types/health.ts` and refactor existing handlers to use them.
- [ ] **Day 5 (Light · 1–2 commits):** Add a reusable validation helper for numeric ranges (e.g., non-negative calories, valid sleep hours).
- [ ] **Day 6 (Dark · 4–5 commits):** Build an AI summary helper (`src/services/insightService.ts`) that sends weekly health logs to `meshClient.ts` for concise feedback, plus error fallback when no key is set.
- [ ] **Day 7 (Light · 1 commit):** Clean up unused imports, dead code, and format files consistently.

## Week 2: Polish, Testing & Reliability
- [ ] **Day 8 (Medium · 3 commits):** Add unit tests for input validation and `meshClient.ts` error paths (mocking `fetch`).
- [ ] **Day 9 (Light · 1–2 commits):** Add a `test` and `lint` script to `package.json` if missing.
- [ ] **Day 10 (Dark · 4–5 commits):** Add a prompt template module for different insight modes (weekly recap, hydration check, workout trend) and wire them to the service layer.
- [ ] **Day 11 (Light · 1 commit):** Add rate-limit / retry handling note and example API output to `README.md`.
- [ ] **Day 12 (Medium · 2–3 commits):** Add structured console logging (without ever printing API keys or raw user tokens).
- [ ] **Day 13 (Light · 1–2 commits):** Add a short `CONTRIBUTING.md` or architecture overview section in `docs/architecture.md`.
- [ ] **Day 14 (Medium · 3 commits):** Run final build + tests, check off completed items in `TODO.md`, and push a clean release summary commit.
