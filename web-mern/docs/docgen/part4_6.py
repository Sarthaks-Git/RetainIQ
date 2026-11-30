from lib import *


# =====================================================================
# PART 4 · EXPRESS API
# =====================================================================
def d_routes():
    s = SVG(920, 360)
    s.box(10, 150, 150, 60, ['Express app', 'cors · json · morgan'], 'server')
    routes = [('GET /api/health', 'Mongo + ML status, doc count', 'db'), ('GET /api/dashboard', 'summarize() · 5-min cache', 'db'),
              ('GET /api/customers', 'filter · sort · paginate', 'db'), ('GET /api/customers/:id', 'one full document', 'db'),
              ('POST /api/score', 'proxy → FastAPI /score', 'ml'), ('POST /api/planner', 'plan() over stored scores', 'db'),
              ('GET /api/models', 'churnMetrics() + /meta', 'ml')]
    for i, (a, b, k) in enumerate(routes):
        y = 8 + i * 50
        s.box(230, y, 250, 42, [a, b], 'server', size=11, align='start')
        s.arrow([(160, 180), (195, 180), (195, y + 21), (230, y + 21)])
        tgt = (560, 'MongoDB', 'db') if k == 'db' else (760, 'FastAPI', 'ml')
        s.arrow([(480, y + 21), (tgt[0], y + 21)], color='#1b7f4b' if k == 'db' else '#6d3fb3')
    s.box(560, 10, 150, 340, ['MongoDB', 'customers', 'settings'], 'db')
    s.box(760, 200, 150, 150, ['FastAPI', '/score', '/meta · /health'], 'ml')
    s.box(10, 260, 150, 70, ['Error middleware', 'one JSON shape', '{error, details}'], 'dark', size=11)
    return s.render()


def d_planner():
    s = SVG(920, 300)
    st = [('Load scores', ['test or all customers', 'from MongoDB'], 'db'), ('Cut-offs', ['quantile(uplift, 1−top)', 'quantile(uplift, dog)'], 'server'),
          ('Segment', ['Persuadable / Sleeping', 'Dog / Lost Cause / Sure'], 'server'), ('Offer & value', ['chooseOffer(features)', 'net = uplift×CLV − cost'], 'server'),
          ('Budget', ['sort eligible by net,', 'fund until money runs out'], 'acc'), ('Evaluate', ['KPIs · segments · actions', 'policies on truth · top 15'], 'server')]
    w, g = 135, 21
    for i, (a, b, k) in enumerate(st):
        x = 5 + i * (w + g)
        s.box(x, 70, w, 80, [a] + b, k, size=11)
        if i < len(st) - 1: s.arrow([(x + w, 110), (x + w + g, 110)])
    s.text(460, 30, 'plan(customers, params): the M5 decision rules with user-chosen assumptions', 13, INK, 'middle', True)
    s.box(160, 190, 600, 80, ['params (all optional; defaults = M5)', 'costs {Discount 15, Call 5, Loyalty perk 8} · topShare 0.20 · dogShare 0.07',
                              'churnHigh 0.50 · budget null (= no cap)'], 'plain', size=11)
    return s.render()


def part4():
    P = [cover(4, 'Express API', 'Every endpoint, the analytics behind it, error handling, caching and unit tests.',
               [('1', 'Server set-up'), ('2', 'Route map'), ('3', 'Endpoints in detail'), ('4', 'Analytics algorithms'), ('5', 'Campaign planner algorithm'),
                ('6', 'Talking to Python'), ('7', 'Errors and caching'), ('8', 'Unit tests')])]
    P.append(f'''<div class="section"><h1><span class="num">1</span>Server set-up</h1>
    <p class="lead">The backend is a standard Express 5 app (ES modules, Node 24) with Mongoose 9. Configuration comes from <code>.env</code>,
    loaded by Node's built-in <code>--env-file-if-exists</code> flag, so no <code>dotenv</code> package is needed.</p>
    {table(['Variable', 'Default', 'Meaning'], [['PORT', '5000', 'API port'], ['MONGO_URI', 'mongodb://127.0.0.1:27017/retainiq', 'database'],
        ['ML_URL', 'http://127.0.0.1:8000', 'Python service'], ['CLIENT_ORIGIN', 'http://localhost:5173', 'the only origin CORS allows']])}
    {snippet('server/src/index.js', 'export function createApp', 'if (process')}
    {table(['npm script', 'Command', 'Use'], [['start', 'node --env-file-if-exists=.env src/index.js', 'run the API'],
        ['dev', 'node --watch …', 'auto-restart on file changes'], ['seed', 'node … src/seed.js', 'load MongoDB'], ['test', 'node --test "test/**/*.test.js"', 'unit tests']])}
    <h1 style="margin-top:18px"><span class="num">2</span>Route map</h1>
    {fig(d_routes(), 'Figure 1. All API routes and what each one talks to. Green = MongoDB, purple = Python.')}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">3</span>Endpoints in detail</h1>
    {table(['Endpoint', 'Query / body', 'Returns', 'Measured'], [
        ['GET /api/health', '–', '{api, mongo, ml, customers}', '&lt; 20 ms'],
        ['GET /api/dashboard', 'split = test | all | train', 'kpis, segments, actions, risk, deciles[10], policies[3], top[8], config', '309 ms test · 1.38 s all (cold) · 4–11 ms cached'],
        ['GET /api/customers', 'split, segment, action (or "Targeted"), risk, contract, search, sort, order, page, limit ≤ 100', '{items, total, page, pages, limit}', '58 ms'],
        ['GET /api/customers/:id', '–', 'full document or 404', '16 ms'],
        ['POST /api/score', '{features:{…19}}', '{result, ms}; 400 / 422 / 503 on errors', '≈ 280 ms'],
        ['POST /api/planner', '{split, costs, topShare, dogShare, churnHigh, budget}', 'params, cutoffs, kpis, segments, actions, cutByBudget, policies, top[15]', '344 ms'],
        ['GET /api/models', '–', '{meta (from Python), churnEval, uplift deciles}', '398 ms']])}
    <h3>Customers list: filters become a MongoDB query</h3>
    {snippet('server/src/routes/index.js', "api.get('/customers', h(", '// ---------- customer detail')}
    <ul><li>The search text is stripped to letters, digits and dashes and anchored (<code>^</code>) before being used in a regex. That prevents regex injection and lets the ID index help.</li>
    <li><code>sort</code> is checked against an allow-list, so users cannot sort on arbitrary fields.</li>
    <li>A secondary sort on <code>customerId</code> keeps paging stable when values tie.</li></ul>
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">4</span>Analytics algorithms (<code>services/analytics.js</code>)</h1>
    <p>All analytics are <b>pure functions</b>: plain objects in, plain objects out, with no database or network. That makes them easy to unit-test and to reason about.</p>
    {table(['Function', 'What it computes', 'Mirrors'], [
        ['<code>quantile(values, q)</code>', 'Linear-interpolated quantile, identical to numpy / pandas', 'M5 percentile cut-offs'],
        ['<code>chooseOffer(f)</code>', 'Discount / Call / Loyalty perk from contract, bill and tenure', 'M5 offer rules'],
        ['<code>upliftDeciles(cs)</code>', 'Sort by predicted uplift, 10 equal groups, mean TRUE effect in each', 'M4 decile chart'],
        ['<code>evaluatePolicy()</code>', 'Spend, true benefit = Σ effect × dataset CLV, net, ROI, sleeping dogs hit', 'M5 policy table'],
        ['<code>comparePolicies()</code>', 'Blanket $15 to all · top-risk same N · RetainIQ', 'M5 policy table'],
        ['<code>kpis()</code>', 'Predicted vs actual churn, revenue at risk, targeted, spend, net, ROI', 'M5 KPIs'],
        ['<code>summarize()</code>', 'Everything the dashboard needs in one object', 'dashboard'],
        ['<code>plan()</code>', 'Full re-run of the decision rules with new parameters + budget', 'new'],
        ['<code>churnMetrics()</code>', 'ROC-AUC (rank statistic with tie handling), PR-AUC (average precision), Brier, precision / recall / lift at top 5/10/20%', 'M1 evaluation']])}
    <h3>ROC-AUC without a library</h3>
    <p>ROC-AUC equals the probability that a random churner gets a higher score than a random stayer. It is computed with the Mann–Whitney rank formula:
    rank all predictions (averaging ties), then <code>AUC = (Σ ranks of churners − P(P+1)/2) / (P·N)</code>. On the test set this gives <b>0.8553</b>,
    consistent with scikit-learn on the same predictions.</p>
    <h1 style="margin-top:18px"><span class="num">5</span>Campaign planner algorithm</h1>
    {fig(d_planner(), 'Figure 2. The planner pipeline. Every step is plain JavaScript over the stored scores; Python is not called.')}
    {snippet('server/src/services/analytics.js', '  // Budget cap:', '  const mask = decisions')}
    <p><b>Why greedy by expected net value?</b> All offers cost $5–$15 and budgets are far larger, so funding the highest-value customers first is close to
    the best possible use of the budget. A $1,000 cap funds 68 customers and leaves 214 eligible ones unfunded.</p>
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">6</span>Talking to Python (<code>services/ml.js</code>)</h1>
    {snippet('server/src/services/ml.js', 'async function call', 'export const ml')}
    <ul><li><b>Timeouts</b> via <code>AbortSignal.timeout</code> (3 s for health, 20 s for scoring), so a hung Python process never hangs the API.</li>
    <li><b>Network failure → 503</b> "ML service unreachable", which the UI shows as a readable message.</li>
    <li><b>Validation failure → 422</b> with Pydantic's field-level details passed through.</li></ul>
    <h1 style="margin-top:18px"><span class="num">7</span>Errors and caching</h1>
    {table(['Situation', 'Status', 'Body'], [['Unknown customer', '404', '{"error":"Customer NOPE not found"}'], ['split=bad', '400', '{"error":"split must be test, train or all"}'],
        ['planner topShare = 3', '400', '{"error":"topShare must be between 0 and 1"}'], ['invalid gender', '422', '{"error":"ML service rejected the request","details":[…]}'],
        ['Python down', '503', '{"error":"ML service unreachable at http://127.0.0.1:8000 (TypeError)"}'], ['Unknown route', '404', '{"error":"Unknown API route"}']])}
    <p>An async wrapper <code>h()</code> passes every thrown error to one error middleware, so every failure has the same JSON shape.</p>
    {snippet('server/src/routes/index.js', '// Scores only change', '// ---------- customers list')}
    {callout('Why the cache was added', 'The all-customers dashboard took about 1.9 s because MongoDB has to read and hydrate 7,043 documents. A slimmer projection did not help noticeably. '
             'Scores only change when the database is re-seeded, so a 5-minute in-memory cache is safe: 1.38 s on the first call, then 11 ms and 4 ms (header <code>X-Cache: HIT</code>).', 'good')}
    <h1 style="margin-top:18px"><span class="num">8</span>Unit tests</h1>
    {table(['Test', 'What it proves'], [['quantile matches numpy linear interpolation', 'cut-offs equal M5 for the same data'],
        ['offer rules follow M5', 'all three branches of the offer rule'], ['planner segments by uplift percentile and respects budget', 'segment counts, eligibility, $15 budget funds exactly one, highest net funded first'],
        ['churn metrics: perfect ranking gives AUC 1', 'AUC and PR-AUC maths'], ['deciles cover every customer once', 'no customer lost or double-counted (n = 23, uneven split)'],
        ['policy comparison counts sleeping dogs hit', 'harm counting and net = benefit − spend']])}
    {code('$ npm test\n✔ quantile matches numpy linear interpolation\n✔ offer rules follow M5\n✔ planner segments by uplift percentile and respects budget\n✔ churn metrics: perfect ranking gives AUC 1\n✔ deciles cover every customer once\n✔ policy comparison counts sleeping dogs hit\nℹ tests 6  ℹ pass 6  ℹ fail 0', 'server/ · node:test')}
    </div>''')
    return ''.join(P)


# =====================================================================
# PART 5 · REACT FRONTEND
# =====================================================================
def d_tree():
    s = SVG(920, 330)
    s.box(360, 5, 200, 40, ['main.jsx', 'QueryClient + BrowserRouter'], 'client', size=11)
    s.box(360, 65, 200, 36, ['App.jsx · <Routes>'], 'client', size=11.5)
    s.box(360, 120, 200, 40, ['Layout', 'sidebar · status dots · <Outlet>'], 'client', size=11)
    s.arrow([(460, 45), (460, 65)]); s.arrow([(460, 101), (460, 120)])
    pages = ['Dashboard', 'Customers', 'CustomerDetail', 'WhatIf', 'Planner', 'Models']
    for i, p in enumerate(pages):
        x = 10 + i * 152
        s.box(x, 190, 140, 34, [p], 'dark', size=11.5)
        s.arrow([(460, 160), (460, 175), (x + 70, 175), (x + 70, 190)])
    s.box(10, 260, 290, 56, ['components/ui.jsx', 'PageHead · Tile · Kpi · badges · SplitToggle', 'Loading · ErrorBox · Empty'], 'plain', size=10.5)
    s.box(315, 260, 290, 56, ['components/charts.jsx', 'DecileChart · SegmentDonut · BarList', 'PolicyBars · ReasonBars'], 'plain', size=10.5)
    s.box(620, 260, 290, 56, ['api/hooks.js → api/client.js', 'useDashboard · useCustomers · useCustomer', 'useScore · usePlanner · useModels · useHealth'], 'server', size=10.5)
    return s.render()


def part5():
    P = [cover(5, 'React Frontend', 'The Bold Mono × Bento design system, the component structure, and how every page gets its data.',
               [('1', 'Stack and structure'), ('2', 'Design system'), ('3', 'Data layer'), ('4', 'Charts'), ('5', 'Pages one by one'), ('6', 'Accessibility and responsiveness'), ('7', 'Motion and transitions')])]
    P.append(f'''<div class="section"><h1><span class="num">1</span>Stack and structure</h1>
    <p class="lead">A Vite + React 19 single-page app. React Router handles the six pages, and TanStack Query handles every request. The app uses no UI kit and no chart
    library, so it looks exactly like the chosen design.</p>
    {fig(d_tree(), 'Figure 1. Component tree. Pages compose shared UI and chart components and get data only through hooks.')}
    {table(['Route', 'Page component', 'Data hook(s) → endpoint'], [['/', 'Dashboard', 'useDashboard(split) → GET /api/dashboard'],
        ['/customers', 'Customers', 'useCustomers(params) → GET /api/customers'], ['/customers/:id', 'CustomerDetail', 'useCustomer(id) → GET /api/customers/:id'],
        ['/what-if?from=id', 'WhatIf', 'useCustomer, useModels (categories), useScore → POST /api/score'], ['/planner', 'Planner', 'usePlanner → POST /api/planner'],
        ['/models', 'Models', 'useModels → GET /api/models'], ['(every page)', 'Layout', 'useHealth (polls every 15 s) → GET /api/health'], ['*', 'NotFound', '–']])}
    <p>Build output: 80 modules · JavaScript 328 kB (102 kB gzipped) · CSS 10 kB.</p>
    </div>''')
    sw = lambda c, n, u: f'<tr><td><span class="swatch" style="background:{c}"></span><code>{c}</code></td><td>{n}</td><td>{u}</td></tr>'
    P.append(f'''<div class="section"><h1><span class="num">2</span>Design system: Bold Mono × Bento</h1>
    <p>From <b>Bold Mono</b>: 2px ink borders, Space Grotesk type, UPPERCASE micro-labels, big tight numbers, one orange accent.
    From <b>Bento Grid</b>: a 4-column tile grid with tiles spanning 1–4 columns and 1–2 rows, a dark hero tile, a donut and a decile chart.
    The result is calm enough to present and still distinctive.</p>
    <table><thead><tr><th>Token</th><th>Name</th><th>Used for</th></tr></thead><tbody>
    {sw('#f2f2f0', '--bg', 'page background')}{sw('#ffffff', '--surface', 'tiles, inputs')}{sw('#111111', '--ink', 'text, borders, hero tile, sidebar')}
    {sw('#5b5b63', '--muted', 'secondary text (6.4:1 contrast on white)')}{sw('#ff6a1f', '--accent', 'the one accent, used only as a FILL behind ink text')}
    {sw('#b84300', '--accent-ink', 'orange TEXT on white (4.9:1, passes WCAG AA)')}{sw('#a1a1aa', '--grey-2', 'negative / neutral bars')}
    {sw('#b42318', '--bad', 'high risk, "do not contact"')}{sw('#166534', '--good', 'risk going down')}</tbody></table>
    {snippet('client/src/styles/app.css', '.bento {', '.kpi-label')}
    {table(['Element', 'Rule'], [['Typography', 'Space Grotesk 400–700 for everything; JetBrains Mono for IDs and money in tables'],
        ['Tiles', '2px ink border, 16px radius, 20px padding; variants: dark (hero), accent (orange), plain'],
        ['Numbers', '40px (64px hero), weight 700, letter-spacing −1.6px'], ['Labels', '12–13px, bold, uppercase, 0.8px tracking'],
        ['Buttons', '44px minimum height, 2px border, uppercase; primary = ink, accent = orange'],
        ['Badges', 'Persuadable = orange, Sleeping Dog = ink, Lost Cause = grey, Sure Thing = white']])}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">3</span>Data layer</h1>
    <p>Components never call <code>fetch</code> directly. A single wrapper turns network failures and API errors into an <code>ApiError</code> with a readable message:</p>
    {snippet('client/src/api/client.js', 'export async function api', 'export const qs')}
    {snippet('client/src/api/hooks.js', 'export const useDashboard', 'export const useModels')}
    {table(['React Query setting', 'Value', 'Effect'], [['staleTime', '30 s (5 min for models)', 'no refetch when moving between pages'], ['retry', '1', 'one retry, then show the error'],
        ['refetchOnWindowFocus', 'false', 'no surprise reloads during a presentation'], ['keepPreviousData', 'customers list', 'the old page stays visible while the next loads'],
        ['signal', 'every query', 'leaving a page cancels its in-flight request']])}
    <h1 style="margin-top:18px"><span class="num">4</span>Charts</h1>
    <p>Charts are built from styled elements and small SVGs. That gives crisp output at any zoom, exact styling, accessible text, and no dependency. Each chart has
    <code>role="img"</code> and an <code>aria-label</code> that spells out the values for screen readers.</p>
    {table(['Chart', 'Shows', 'Technique'], [['DecileChart', 'true offer effect per predicted-uplift decile', 'fixed-height areas above/below a zero line; bars are <code>scaleY</code> transforms (orange up, grey down, one shared scale); each column is a button with hover/focus glow and a live readout'],
        ['SegmentDonut', 'customers per segment', 'SVG arcs (<code>stroke-dasharray</code>) that sweep to new sizes; hovering an arc or legend button focuses that segment'],
        ['BarList / PolicyBars', 'actions; net value of three policies', 'bordered tracks; fills are <code>scaleX</code> transforms; RetainIQ highlighted in orange'],
        ['ReasonBars', 'top SHAP drivers', 'two half-bars scale out from a centre line: orange raises risk, grey lowers it']])}
    {snippet('client/src/components/charts.jsx', 'export function DecileChart', '      <figcaption')}
    </div>''')
    pages = [
        ('01_dashboard.png', 'Dashboard', 'The one-screen story for a presentation. Black hero tile: expected net value with the decile chart (where offers help vs backfire). '
         'KPI tiles: predicted vs actual churn and revenue at risk. Segment donut. "Three ways to spend the budget" compares policies on the simulated truth. '
         'A ranked "Act on these first" list links to customer pages. A toggle switches between the honest test set and all customers.'),
        ('02_customers.png', 'Customers', 'A ranked, filterable table. <b>The URL is the single source of truth</b> for filters (<code>?segment=…&amp;action=Targeted</code>), so links '
         'from the dashboard open pre-filtered and back/forward work. Search is debounced by 300 ms. Column headers are buttons with <code>aria-sort</code>. Rows open the detail page.'),
        ('03_detail.png', 'Customer detail', 'Risk (coloured by level), CLV, uplift with the segment\'s plain-English meaning, and the recommended action tile (orange when an offer is '
         'recommended, black for "do not contact"). SHAP reasons as diverging bars; the full 19-field profile; and a clearly labelled check against the simulated truth.'),
        ('04_whatif.png', 'Score / what-if', 'Starts from a customer (<code>?from=ID</code>) or a typical new customer. Dropdown options come from <code>/api/models</code> '
         '(the categories the models know). Every change re-scores after a 350 ms debounce. Results show "was …" and the change in points: here a two-year contract '
         'moves churn 86% → 30% (−56 pts) and the SHAP list updates.'),
        ('05_planner.png', 'Campaign planner', 'Costs, budget cap and three sliders (top share, sleeping-dog share, high-risk threshold). Every change re-plans after 300 ms. Shown here: a '
         '$1,000 budget funds 68 customers, 214 eligible ones are cut, expected net $165k. The policy bars and the "who gets funded first" table update together.'),
        ('06_models.png', 'Models', 'Live evaluation computed by the API from stored predictions vs real labels: ROC-AUC 0.855, PR-AUC 0.678, Brier 0.132, 84% precision in the top 5%. '
         'Uplift decile chart, CV Qini per learner (T-Learner chosen), CLV R² and MAE, the decision config, and a "read before presenting" caveat.')]
    for i, (im, name, text) in enumerate(pages):
        P.append(f'''<div class="section">{"<h1><span class=num>5</span>Pages one by one</h1>" if i == 0 else ""}
        <h2>5.{i+1} {name}</h2><p>{text}</p>{img(im, '100%')}</div>''')
    P.append(f'''<div class="section"><h1><span class="num">6</span>Accessibility and responsiveness</h1>
    <div class="grid2"><div>
    <ul><li>Real <code>&lt;button&gt;</code>, <code>&lt;a&gt;</code>, <code>&lt;label&gt;</code>+input everywhere; sort headers are buttons with <code>aria-sort</code>.</li>
    <li>Visible focus ring: 3px orange outline on every interactive element.</li>
    <li>Text contrast checked: muted grey 6.4:1; orange is never used as text on white (the darker <code>#b84300</code> is used instead).</li>
    <li>Charts carry <code>role="img"</code> with value-by-value labels; the status dots have screen-reader text.</li>
    <li>Loading states use <code>aria-busy</code>; errors use <code>role="alert"</code>.</li>
    <li>Skeleton shimmer turns off with <code>prefers-reduced-motion</code>.</li>
    <li>Touch targets are at least 44px high.</li>
    <li>Breakpoints: 4 columns → 2 at 1100px → 1 at 760px; the sidebar becomes a wrapping top bar; wide tables scroll inside their tile.</li></ul>
    </div><div>{img('07_mobile.png', '78%', 'Customer detail at 390px (phone width)')}</div></div>
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">7</span>Motion and transitions</h1>
    <p class="lead">Added at the owner's request: every data change should glide to its new value, the layout must never jump, and the homepage chart should react to hover.
    The rules follow Emil Kowalski's animation guidance: animate only <code>transform</code> and <code>opacity</code>, use strong ease curves, and keep hover feedback quick and subtle.</p>
    {table(['What moves', 'Why (purpose)', 'How', 'Timing'], [
        ['Bars (decile, actions, policies, SHAP)', 'avoid a jarring change when data updates', 'CSS transition on <code>transform: scaleX/scaleY</code>; retargets if values change again mid-flight', '420 ms, <code>cubic-bezier(.77,0,.175,1)</code>'],
        ['Donut arcs', 'same', 'SVG <code>stroke-dasharray</code> / <code>stroke-dashoffset</code> transitions', '420 ms, same curve'],
        ['KPI numbers', 'same; shows the size of the change', '<code>useTween</code>: requestAnimationFrame from the current shown value to the new one', '420 ms, ease-in-out'],
        ['Hover on chart bars / donut', 'state indication: what am I looking at?', 'orange glow (box-shadow), others dim to 38%, live readout line', '160 ms <code>ease</code>'],
        ['Tiles on page open', 'spatial: content arrives in reading order', 'keyframe rise 10px + fade, 40 ms stagger, once per page', '360 ms, <code>cubic-bezier(.23,1,.32,1)</code>'],
        ['Buttons', 'feedback', '<code>scale(.97)</code> on press', '120 ms ease-out'],
        ['Busy state', 'show work without hiding data', 'previous data stays, dimmed to 60% opacity', '220 ms']])}
    <div class="grid2"><div>
    <h3>No-jerk techniques</h3><ul>
    <li><b>Keep old data</b> while new data loads: <code>keepPreviousData</code> for queries, <code>useSticky</code> for planner and what-if results.</li>
    <li><b>Fixed geometry:</b> chart areas have fixed heights; only bars scale. Action lists always render the same 5 rows.</li>
    <li><b>Labels never wrap:</b> short policy labels with <code>nowrap</code> + ellipsis.</li>
    <li><b>Tabular digits</b> (<code>font-variant-numeric: tabular-nums</code>) so counting numbers don't wobble.</li>
    <li><b>Reduced motion:</b> morph duration drops to 1 ms, the entrance becomes a plain fade, and the counters jump straight to the value.</li></ul>
    </div><div>{img('08_hover_glow.png', '100%', 'Hovering decile 10: glow, other bars dimmed, readout shows the values')}</div></div>
    <h3>Measured in the browser (sampled every frame)</h3>
    {table(['Interaction', 'What was recorded'], [
        ['Dashboard: test → all customers', 'hero counts $520,940 → $1.15M → $2.29M → $2,615,489 in ≈ 420 ms; decile-10 bar eases 110.0 → 105.8 px; grid height 1030 → 1030 → 1030 px'],
        ['Planner: budget $2,000 then $500', '"Targeted" counts 282 → 196 → 136, then 136 → 65 → 34; height steady at 1304 px; no skeleton shown during updates (checked with a MutationObserver)'],
        ['What-if: contract → Two year', 'old result stays (dimmed) while scoring; churn then counts 86% → 82% → 49% → 30%']])}
    {snippet('client/src/components/motion.jsx', '/** Animate a number', '/** Renders a number')}
    </div>''')
    return ''.join(P)


# =====================================================================
# PART 6 · INTEGRATION & TESTING
# =====================================================================
def part6():
    P = [cover(6, 'Integration & Testing', 'How the frontend is connected to the backend, the end-to-end checks that were run, and every issue found and fixed.',
               [('1', 'Connecting the frontend to the backend'), ('2', 'Flow: loading the dashboard'), ('3', 'Flow: what-if scoring'), ('4', 'Flow: campaign planner'),
                ('5', 'Failure handling end to end'), ('6', 'Test log'), ('7', 'Issues found and fixed'), ('8', 'Results compared with the notebooks'), ('9', 'Limitations and next steps')])]
    P.append(f'''<div class="section"><h1><span class="num">1</span>Connecting the frontend to the backend</h1>
    <p class="lead">Three small pieces connect the layers. Each has exactly one responsibility.</p>
    {table(['Piece', 'Where', 'Responsibility'], [['Vite proxy', '<code>client/vite.config.js</code>', 'browser calls <code>/api/…</code> on :5173; Vite forwards to Express on :5000. One origin, so no CORS in development'],
        ['CORS allow-list', '<code>server/src/index.js</code>', 'if the client is served elsewhere, only <code>CLIENT_ORIGIN</code> may call the API'],
        ['ML client', '<code>server/src/services/ml.js</code>', 'Express → FastAPI with timeouts and error mapping; the browser never sees Python']])}
    {snippet('client/vite.config.js', '// The dev server')}
    <h1 style="margin-top:16px"><span class="num">2</span>Flow: loading the dashboard</h1>
    {sequence([('Dashboard.jsx', 'client'), ('React Query', 'client'), ('Express', 'server'), ('MongoDB', 'db')], [
        (0, 1, 'useDashboard("test")'), (1, 2, 'GET /api/dashboard?split=test'), (2, 2, 'cache? MISS'), (2, 3, 'find({split:"test"}, DASH)'),
        (3, 2, '1,409 docs', True), (2, 2, 'summarize(): kpis, deciles, policies…'), (2, 1, '200 JSON (X-Cache: MISS)', True), (1, 0, 'data → render tiles', True),
        ('note', 0, 'Toggle "All customers" → new query key ["dashboard","all"]')])}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">3</span>Flow: what-if scoring</h1>
    {sequence([('WhatIf.jsx', 'client'), ('Express', 'server'), ('services/ml.js', 'server'), ('FastAPI', 'ml'), ('Engine', 'ml')], [
        ('note', 0, 'user changes Contract → setForm()'), (0, 0, 'debounce 350 ms; skip if a field is empty'), (0, 1, 'POST /api/score {features}'),
        (1, 1, 'check body has features'), (1, 2, 'ml.score([features])'), (2, 3, 'POST /score (20 s timeout)'), (3, 3, 'Pydantic validates 19 fields'),
        (3, 4, 'recommend(df)'), (4, 4, 'predict ×3 → rules → SHAP'), (4, 3, 'rows', True), (3, 2, '{results, ms}', True), (2, 1, 'data', True),
        (1, 0, '{result, ms}', True), (0, 0, 'show new score, "was 86% (−56 pts)"')], width=920, step=40)}
    {snippet('client/src/pages/WhatIf.jsx', '  // Re-score automatically', '  if (fromId && base.isLoading)')}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">4</span>Flow: campaign planner</h1>
    {sequence([('Planner.jsx', 'client'), ('Express', 'server'), ('analytics.plan()', 'server'), ('MongoDB', 'db')], [
        ('note', 0, 'user sets budget = 1000 → 300 ms debounce'), (0, 1, 'POST /api/planner {budget:1000, …}'), (1, 1, 'validate shares in [0, 1]'),
        (1, 3, 'find({split:"test"}, LEAN)'), (3, 1, '1,409 docs', True), (1, 2, 'plan(docs, params)'), (2, 2, 'cut-offs → segments → offers → budget'),
        (2, 1, 'plan object', True), (1, 0, '200 JSON (344 ms)', True), (0, 0, '68 targeted · 214 cut · $165k net')])}
    <p>The planner never calls Python: it reuses the stored <code>churn_prob</code>, <code>clv</code> and <code>uplift</code> and only re-applies the <i>decision rules</i>.
    That is why it can respond in about a third of a second to every slider move.</p>
    <h1 style="margin-top:16px"><span class="num">5</span>Failure handling end to end</h1>
    {table(['Failure', 'Where detected', 'What the user sees'], [['Express not running', 'client.js (fetch throws)', '"Cannot reach the RetainIQ API. Is the server running on port 5000?" + Try again; sidebar dots red'],
        ['Python not running', 'ml.js (fetch throws) → 503', 'what-if shows "ML service unreachable…"; all other pages keep working; "ML service" dot red'],
        ['Invalid input', 'FastAPI Pydantic → 422', 'message from the API; the form also blocks empty numbers before sending'],
        ['Unknown customer', 'Express → 404', '"Customer X not found" on the detail page'], ['Database empty', 'Express → 404', '"No customers in database: run the seed first."'],
        ['API restart while browsing', 'Vite proxy → 502 on /health', 'status dots turn red, then recover on the next 15-second poll']])}
    </div>''')
    log = [('1', 'Environment', 'Node 24.21, npm 11.4, MongoDB 7.0.32 running, Python 3.14 + FastAPI', 'pass'),
           ('2', 'Model rebuild', 'build_models.py on notebook copies, ≈ 6 min, 8 files', 'pass'),
           ('3', 'Batch score', '7,043 customers in ≈ 30 s', 'pass'), ('4', 'Seed', '7,043 docs; other databases untouched', 'pass'),
           ('5', 'Unit tests', '6 / 6', 'pass'), ('6', 'API health', 'api ok · mongo ok · ml ok · 7,043', 'pass'),
           ('7', 'Dashboard numbers', 'predicted churn 26.65% vs actual 26.54%; 282 targeted; $520,940 expected net', 'pass'),
           ('8', 'Customers filter', 'Persuadable → 282 total, 141 pages of 2', 'pass'), ('9', 'Detail', '2254-DLXRI full doc, 3 reasons', 'pass'),
           ('10', 'What-if (API)', 'two-year contract: 0.86 → 0.30, Sure Thing, 282 ms', 'pass'),
           ('11', 'Planner (API)', 'budget $1,000 + Discount $20 → 50 targeted, spend $1,000', 'pass'),
           ('12', 'Models (API)', 'ROC-AUC 0.8553 · PR-AUC 0.678 · Brier 0.132', 'pass'),
           ('13', 'Error cases', '404 · 400 · 422 · 400 · 404 as designed', 'pass'), ('14', 'Client build', 'vite build OK, 80 modules', 'pass'),
           ('15', 'Browser 1440px', 'all 6 pages render; 8 visual issues found → fixed', 'fixed'), ('16', 'Browser 390px', 'single column, menu wraps', 'pass'),
           ('17', 'Console', '0 errors / 0 warnings (except the expected 502 during a restart)', 'pass'),
           ('18', 'Performance', 'all-customers dashboard 1.9 s → cached 4–11 ms', 'fixed'),
           ('19', 'Motion: dashboard', 'numbers and bars glide; layout height constant across split changes', 'pass'),
           ('20', 'Motion: planner / what-if', 'no skeletons during updates; values count to new results', 'pass'),
           ('21', 'Hover', 'decile glow + readout; donut segment focus from arc or legend', 'pass')]
    P.append(f'''<div class="section"><h1><span class="num">6</span>Test log</h1>
    {table(['#', 'Area', 'Check and result', 'Status'], [[a, b, c, f'<b>{d.upper()}</b>'] for a, b, c, d in log], widths=['5%', '18%', '64%', '13%'])}
    <p class="small">Browser checks used Playwright (Chromium) at 1440×980 and 390×844. Its temporary screenshot folder in the project root was deleted after each run;
    the screenshots kept for this documentation are in <code>web-mern/docs/img/</code>.</p>
    </div>''')
    issues = [('Colab models fail to load locally (<code>_RemainderColsList</code>)', 'Rebuild on copies of the notebooks into <code>ml-service/models/</code>'),
              ('<code>node --test test/</code> read the folder as one file', 'use the glob <code>"test/**/*.test.js"</code>'),
              ('Sidebar background stopped at the bottom of the viewport', 'shell draws the sidebar colour as a background gradient'),
              ('Dashboard grid had an empty gap; the policy tile stretched', 'reordered tiles; the ranked list spans two rows'),
              ('Action badges wrapped in the ranked list', 'separate grid column for the badge'),
              ('White-on-white badges on the dark Prediction tile', 'badges always set their own ink colour'),
              ('Low-contrast grey text on orange tiles', 'ink text inside accent tiles'),
              ('"1 months"; ROI with two decimals', 'singular/plural; rounded ROI'),
              ('Planner controls mixed in one row', 'two rows: costs + budget, then sliders'),
              ('An empty number box would send "" to the model', 'what-if waits until every field has a value'),
              ('All-customers dashboard 1.9 s', 'slim projection + 5-minute in-memory cache (4–11 ms when cached)'),
              ('Stopping <code>npm start</code> left orphaned <code>node</code> servers, so old code kept answering', 'killed the three orphans (all started in this session); restart with <code>node</code> directly or use <code>npm run dev</code>'),
              ('Calling the ML service as <code>localhost:8000</code> took ≈ 215 ms (Windows tries IPv6 first; Uvicorn listens on IPv4)', '<code>ML_URL</code> uses <code>127.0.0.1</code>: 4–5 ms per call'),
              ('What-if hook-order error: the new <code>useSticky</code> hook had been placed after early returns', 'moved above the returns; added a <code>PageErrorBoundary</code> so a page error can never blank the app'),
              ('Switching test → all grew the dashboard by 20 px (a policy label wrapped)', 'short labels + <code>nowrap</code>; measured 1030 → 1030 px'),
              ('Donut centre label "Sleeping Dog" overflowed the hole', 'smaller two-line centre label'),
              ('A stat in the "Slate" design mock-up was an estimate ("376 at high risk")', 'checked against the data (277) and corrected before showing it')]
    P.append(f'''<div class="section"><h1><span class="num">7</span>Issues found and fixed</h1>
    {table(['#', 'Issue', 'Fix'], [[str(i + 1), a, b] for i, (a, b) in enumerate(issues)], widths=['5%', '50%', '45%'])}
    <h1 style="margin-top:16px"><span class="num">8</span>Results compared with the notebooks</h1>
    {table(['Measure (test set)', 'Colab notebooks', 'Web app (local models)'], [['Churn ROC-AUC', '0.859', '0.855'], ['Churn PR-AUC', '0.676', '0.678'], ['Brier', '0.131', '0.132'],
        ['Decision threshold', '0.30', '0.32'], ['Uplift cut-offs', '0.272 / −0.169', '0.276 / −0.170'], ['Segments P / ST / SD / LC', '282 / 972 / 99 / 56', '282 / 957 / 99 / 71'],
        ['Expected net (predicted)', '$525,480', '$520,940'], ['Blanket policy net (truth)', '$451,059', '$451,059 (identical: no model involved)'],
        ['Top-risk policy net (truth)', '$487,019', '$467,381'], ['RetainIQ policy net (truth)', '$448,950', '<b>$471,146</b>'], ['RetainIQ sleeping dogs hit', '0', '0']])}
    {callout('Read this when presenting', 'With the locally retrained models, RetainIQ targeting beats "top-risk only" on total net value ($471k vs $467k). In the Colab run it did not ($449k vs $487k). '
             'The models are the same recipe, so the gap between the two strategies is small and sensitive to retraining. The robust findings are the much higher ROI '
             'than a blanket offer and zero sleeping dogs contacted. Remember also that the offer effect is simulated.', 'warn')}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">9</span>Limitations and next steps</h1>
    <h2>Limitations</h2><ol>
    <li><b>Simulated treatment effect:</b> uplift and policy results show that the method works, not how real customers react.</li>
    <li><b>No authentication:</b> fine on a local machine; needed before any shared deployment.</li>
    <li><b>Development servers:</b> Vite dev server and Uvicorn without workers. For a demo, build the client (<code>npm run build</code>) and serve <code>dist/</code>.</li>
    <li><b>What-if results are not saved</b> to MongoDB; they are shown only.</li>
    <li><b>The cache is per process</b> and is not cleared automatically after a re-seed (restart the API, or wait 5 minutes).</li>
    <li><b>FastAPI <code>on_event</code></b> is deprecated in favour of <code>lifespan</code>.</li></ol>
    <h2>Next steps</h2><ol>
    <li>CSV upload: score a new batch of customers and store it as a separate "campaign".</li>
    <li>Export the action list (CSV / PDF) from the Customers page.</li>
    <li>A single <code>npm run dev:all</code> that starts all three services (e.g. with <code>concurrently</code>).</li>
    <li>Docker Compose for MongoDB + API + ML + client, for one-command demos.</li>
    <li>React component tests (Vitest + Testing Library) and a Playwright smoke test in CI.</li>
    <li>The planned <b>Python frontend</b> (Streamlit), built separately as agreed.</li></ol>
    </div>''')
    return ''.join(P)
