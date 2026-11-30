# RetainIQ MERN – Development log

Every step taken while building `web-mern/`, in order. The PDFs in `docs/pdf/` are generated from this log plus the code.

## 2026-11-30 · Session 1

### 0. Ground rules agreed with the owner
- Nothing in the original project (`data/`, `Notebooks/`, `outputs/`, `docs/RetainIQ_Technical_Report.pdf`) is modified. New work lives only in `web-mern/`.
- Anything needing a big change is done on a **copy**.
- Architecture: **Option B**: MongoDB + Express + React + Node, plus a small Python FastAPI service for live scoring (the models are scikit-learn/XGBoost and cannot run in Node).
- All six pages: Dashboard, Customers, Customer detail, Score / what-if, Campaign planner, Models.
- Visual style: a fusion of design C "Bold Mono" (ink borders, Space Grotesk, one orange accent, uppercase labels) and F "Bento Grid" (tile grid, dark hero tile, donut and decile charts).

### 1. Environment check
- Node 24.21, npm 11.4, MongoDB 7.0.32 (Windows service, running on 27017), Python 3.14 with FastAPI 0.135.
- Colab-trained models in `outputs/` cannot be loaded locally: `AttributeError: _RemainderColsList` (scikit-learn version mismatch).

### 2. Model rebuild on copies (`ml-service/build_models.py`)
- Copies `data/` and notebooks Data_prep, M1, M3, M4, M5 into `ml-service/_build/` and executes the copies with nbconvert.
- Copies the resulting model files into `ml-service/models/`.
- M2 is skipped because it only produces plots.
- Result: all files rebuilt in about 6 minutes; the script reported "Original project files were not modified."

### 3. Python ML service (`ml-service/app/`)
- `recommender.py`: `Engine` class loads the churn, CLV and uplift models plus `pipeline_config.json`; builds and caches the SHAP model; `recommend()` copies the rules of `pipeline.ipynb` exactly.
- `main.py`: FastAPI with `/health`, `/meta`, `/score`. A Pydantic `Customer` schema validates every input field (allowed categories, numeric ranges), so bad input is rejected with a 422 that explains which field failed.
- Models load once at start-up (`startup` hook), not on the first request.

### 4. Batch scoring and MongoDB seed
- `ml-service/score_all.py` scores all 7,043 customers in chunks of 500 (about 30 s) and writes `seed/scored_customers.json`.
- The database name `retainiq` was checked first: it did not exist (existing databases: admin, blogDatabase, config, local, office, test), so seeding cannot overwrite anything of the owner's.
- `server/src/seed.js` loads the file into `retainiq.customers` and stores the decision config in `retainiq.settings`.

### 5. Express API (`server/`)
- Routes: `/api/health`, `/api/dashboard`, `/api/customers`, `/api/customers/:id`, `/api/score` (proxied to Python), `/api/planner`, `/api/models`.
- `services/analytics.js`: pure functions (quantile, offer rules, deciles, policy comparison, planner with budget cap, live ROC-AUC / PR-AUC / Brier).
- Unit tests (`node --test`): 6/6 pass. Fix along the way: `node --test test/` treated the folder as a file, so the script now uses a glob.
- End-to-end checks against the real database:
  - health: api ok, mongo ok, ml ok, 7,043 customers
  - test-set KPIs: predicted churn 26.65% vs actual 26.54%; 282 targeted; spend $3,760; expected net $520,940
  - policy comparison (simulated truth): blanket $451,059 net (69 sleeping dogs hit); top-risk $467,381; RetainIQ $471,146 (ROI 125×, 0 sleeping dogs)
  - Note: with the locally retrained models RetainIQ now beats top-risk on total net; in the Colab run it did not ($449k vs $487k). The difference comes from library versions and retraining.
  - live churn metrics on the test set: ROC-AUC 0.8553, PR-AUC 0.678, Brier 0.132, precision in top 5% = 84%
  - what-if: customer 2254-DLXRI switched to a two-year contract → churn 0.86 → 0.30, segment Persuadable → Sure Thing, 282 ms
  - errors: unknown customer → 404; bad split → 400; invalid gender → 422 with the field path; planner topShare = 3 → 400; unknown route → 404

### 6. React client (`client/`)
- Scaffolded with `npm create vite@latest` (React template); the template's demo files (logo images, demo CSS) were deleted because they were new files created by the scaffold, not part of the project.
- Libraries: `react-router-dom` (pages and URLs), `@tanstack/react-query` (fetching, caching, loading and error states). No chart library: the charts are plain styled elements, so they match the design exactly and need no extra package.
- Vite dev proxy: `/api` → `http://localhost:5000`, so the browser only talks to one origin (no CORS problems in development).
- Design system in `src/styles/app.css` (CSS variables): the Bold Mono × Bento fusion: off-white `#f2f2f0` page, white tiles with 2px ink borders and 16px radius, black hero tile, a single orange accent `#ff6a1f` (used only as a fill; text-safe orange `#b84300`), Space Grotesk plus JetBrains Mono for figures.
- Structure: `api/client.js` (fetch wrapper + `ApiError`), `api/hooks.js` (one hook per endpoint), `components/` (Layout, ui primitives, charts), `pages/` (6 pages + 404).
- Build: `npm run build` → 80 modules, JS 328 kB (102 kB gzipped), CSS 10 kB.

### 7. Browser testing (Playwright, 1440 px and 390 px)
Issues found and fixed:
1. The sidebar background stopped at the bottom of the viewport on long pages → the shell now draws the sidebar colour as a background gradient.
2. The dashboard grid left an empty gap, and the policy tile stretched → reordered so the ranked list spans two rows and the Targeted/Actions tiles sit under the policy tile.
3. Action badges wrapped onto a second line in the ranked list → the list now uses its own column for the badge.
4. Badges on the dark Prediction tile were white text on white → badges now always set their own ink colour.
5. Grey helper text on the orange tile had low contrast → it now uses ink inside orange tiles.
6. "1 months" → singular/plural handled; ROI rounded to a whole number on the detail page.
7. Planner assumptions mixed cost inputs and sliders in one row → split into two rows.
8. What-if: an emptied number box would have sent `""` to the model (a 422) → scoring waits until every field has a value.
- What-if check in the browser: 2254-DLXRI with a two-year contract → churn 86% → 30% (−56 pts), Persuadable → Sure Thing, SHAP shows "contract = Two year ↓ lowers risk".
- Planner check: a $1,000 budget funds 68 customers (214 eligible ones cut by the budget), expected net $165k.
- Console: no errors or warnings. The only error recorded was a `/api/health` 502 during an API restart, which the status dots display correctly.
- Phone width (390 px): the menu wraps to the top and the tiles stack into one column.

### 8. Performance
- Timings: `/customers` 58 ms, `/customers/:id` 16 ms, `/planner` 344 ms, `/models` 398 ms, `/dashboard?split=test` 309 ms, `/dashboard?split=all` 1.9 s.
- Fix 1: a lighter projection for the dashboard (no `features`) made no noticeable difference, because the cost is MongoDB reading 7,043 documents.
- Fix 2: an in-memory cache with a 5-minute TTL (scores only change on re-seed). Now: first load 1.38 s (`X-Cache: MISS`), then 11 ms and 4 ms (`HIT`).
- Process issue found: stopping the backgrounded `npm start` killed only npm, leaving orphaned `node` servers on port 5000, so the old code kept answering. The three orphaned processes (all started in this session) were killed and the API restarted with `node` directly. Lesson recorded in the integration PDF: start the server with `node`, or use `npm run dev` (watch mode).
- Finding: `curl localhost:8000/health` took 215 ms but `127.0.0.1:8000` took 4 ms, because Windows resolves `localhost` to IPv6 first and Uvicorn listens on IPv4. `ML_URL` already uses `127.0.0.1`, so the API is not affected.
- Python-down behaviour verified: `ml.health()` against a closed port → `503 ML service unreachable at http://127.0.0.1:8999 (TypeError)`.

### 9. Documentation
- `docs/docgen/lib.py` (shared styling, tables, SVG diagrams, sequence diagrams, code snippets quoted from the real source files) plus `part1_3.py` and `part4_6.py` (content) → `docs/build_docs.py` → six PDFs in `docs/pdf/`, printed with headless Edge.
- Screenshots for the frontend PDF captured with Playwright into `docs/img/`.

## 2026-12-01 · Session 2: motion and polish (owner request)
Request: "smooth transitions … the data should transition to the new data when any parameter changes … bars should move … the graph on the homepage should react to hovering, maybe a glow … smooth and polished, not jerky."

### 10. Motion design decisions (per the animate skill: Emil Kowalski's rules)
- Purpose: preventing jarring changes (data morphs), state indication (hover focus), and feedback (button press). Hover happens tens of times a day, so it is quick and subtle (160 ms).
- Tokens added to `app.css`: `--ease-out: cubic-bezier(0.23,1,0.32,1)`, `--ease-in-out: cubic-bezier(0.77,0,0.175,1)`, `--dur-data: 420ms`.
- Tools: CSS transitions on `transform` for every bar (scaleX / scaleY with the right `transform-origin`), so they retarget smoothly when values change mid-animation; SVG stroke transitions for the donut arcs; a small `requestAnimationFrame` tween (`useTween` / `AnimatedNumber`) for counting numbers; CSS keyframes only for the once-per-page tile entrance (360 ms rise, 40 ms stagger).
- No layout jumps:
  - dashboard query uses `placeholderData: keepPreviousData`;
  - planner and what-if keep the last result with `useSticky`, so the screen never falls back to a skeleton;
  - busy states dim to 60% opacity instead of swapping content;
  - the decile chart has fixed-height positive and negative areas (only the bars scale);
  - action lists always show the same 5 rows;
  - policy labels are shortened and `nowrap`;
  - numbers use `tabular-nums` so digits don't jiggle while counting.
- Hover: decile columns are real `<button>`s. Hover or focus gives the bar an orange glow (box-shadow + slight brightness), dims the other bars to 38%, and fills a readout line ("Decile 9 · true effect +0.362 · predicted +0.360 · offer helps"). The donut highlights a segment from either the arc or its legend button; the centre shows that segment's count; the others dim and the arc gets a drop-shadow glow.
- Buttons: `scale(.97)` press, 120 ms ease-out. Colour changes 160 ms `ease`.
- Reduced motion: `--dur-data: 1ms`, entrance becomes a plain fade, no press scale, and the number tween jumps straight to the value.
- Resilience: added `PageErrorBoundary` around the routed pages (resets on navigation).

### 11. Bugs found while testing the motion
1. What-if: `useSticky` (a hook) had been placed after the page's early `return`s, so React raised a hook-order error in the what-if page (seen in the Vite log). Moved above the returns.
2. Switching test → all customers grew the grid by 20 px because a policy label wrapped. Fixed with short labels and `nowrap` + ellipsis → measured 1030 px → 1030 px → 1030 px.
3. The donut centre label "Sleeping Dog" overflowed the hole → smaller, two-line centre label.
4. The Playwright test tab twice dropped to `about:blank` mid-session (a test-tool issue, not the app); tests were re-run in single evaluate calls.

### 12. Motion measurements (sampled every animation frame in the browser)
- Dashboard test → all: the hero number counts $520,940 → $1,151,213 → $2,286,883 → $2,615,489 in about 420 ms once the data arrives; the decile-10 bar eases 110.0 → 105.8 px; the grid height stays 1030 px.
- Planner budget $2,000 then $500: "Targeted" counts 282 → 196 → 136, then 136 → 65 → 34; height steady at 1304 px; no skeleton shown during updates (checked with a MutationObserver).
- What-if contract → Two year: the old result stays dimmed while scoring, then churn counts 86% → 82% → 49% → 30%.
- Console: 0 errors, 0 warnings after the fixes. Build: JS 332 kB (103 kB gzipped), CSS 14 kB.
