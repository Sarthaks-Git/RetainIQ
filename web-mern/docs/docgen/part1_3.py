from lib import *


# =====================================================================
# PART 1 · ARCHITECTURE & FLOW
# =====================================================================
def d_system():
    s = SVG(920, 560)
    s.band(10, 10, 900, 110, 'User', INK)
    s.box(330, 40, 260, 60, ['Browser', 'React app at http://localhost:5173'], 'client')
    s.band(10, 135, 900, 120, 'Frontend · client/ (Vite dev server :5173)', '#b84300')
    s.box(40, 170, 250, 66, ['React 19 + React Router', '6 pages · Layout · components'], 'client')
    s.box(330, 170, 260, 66, ['TanStack Query hooks', 'cache · loading · errors · retries'], 'client')
    s.box(630, 170, 250, 66, ['Vite proxy', '/api/*  →  localhost:5000'], 'client')
    s.arrow([(290, 203), (330, 203)]); s.arrow([(590, 203), (630, 203)])
    s.arrow([(460, 100), (460, 170)], 'HTTP', lx=466, ly=140)
    s.band(10, 270, 900, 130, 'Backend · server/ (Express 5 :5000)', '#2f4f7f')
    s.box(40, 305, 250, 76, ['Routes /api/*', 'health · dashboard · customers', 'score · planner · models'], 'server')
    s.box(330, 305, 260, 76, ['services/analytics.js', 'KPIs · deciles · policies', 'planner · live ROC/PR-AUC'], 'server')
    s.box(630, 305, 250, 76, ['services/ml.js', 'fetch client with timeout', '→ 503 if Python is down'], 'server')
    s.arrow([(755, 236), (755, 270), (165, 270), (165, 305)], 'JSON', lx=420, ly=265)
    s.arrow([(290, 343), (330, 343)]); s.arrow([(290, 330), (300, 330), (300, 290), (755, 290), (755, 305)])
    s.band(10, 415, 440, 135, 'Database · MongoDB 7 :27017', '#1b7f4b')
    s.box(40, 450, 380, 80, ['database "retainiq"', 'customers (7,043 docs: features, scores,', 'decision, SHAP reasons, truth) · settings'], 'db')
    s.band(470, 415, 440, 135, 'ML service · ml-service/ (FastAPI :8000)', '#6d3fb3')
    s.box(500, 450, 380, 80, ['Engine (recommender.py)', 'churn + CLV + uplift models · SHAP', 'same rules as pipeline.ipynb'], 'ml')
    s.arrow([(165, 381), (165, 450)], 'Mongoose', lx=172, ly=420)
    s.arrow([(755, 381), (755, 450)], 'POST /score', lx=762, ly=420)
    return s.render()


def d_offline():
    s = SVG(920, 210)
    st = [('Original project', ['data/ · Notebooks/', 'READ ONLY'], 'grey'), ('build_models.py', ['copies notebooks to', '_build/ and runs them'], 'ml'),
          ('models/', ['churn · CLV · uplift', 'config · SHAP model'], 'ml'), ('score_all.py', ['scores 7,043 customers', 'in chunks of 500'], 'ml'),
          ('seed/scored_customers.json', ['8 MB, one record', 'per customer'], 'plain'), ('npm run seed', ['loads MongoDB', '"retainiq"'], 'db')]
    w, g = 132, 25.6
    for i, (a, b, k) in enumerate(st):
        x = 5 + i * (w + g)
        s.box(x, 60, w, 84, [a] + b, k, size=11)
        if i < len(st) - 1: s.arrow([(x + w, 102), (x + w + g, 102)])
    s.text(460, 30, 'Offline: done once (and again only if models change)', 13, INK, 'middle', True)
    s.text(460, 180, '~6 min model rebuild  ·  ~30 s batch scoring  ·  ~2 s seeding', 11, MUTED, 'middle')
    return s.render()


def part1():
    P = [cover(1, 'Architecture & Flow', 'How the RetainIQ MERN app is built, how the parts talk to each other, and how to run it.',
               [('1', 'What was built and the ground rules'), ('2', 'System architecture'), ('3', 'Offline pipeline: models to database'),
                ('4', 'Online request flows'), ('5', 'Folder structure'), ('6', 'Running the app'), ('7', 'Technology choices')])]
    P.append(f'''<div class="section"><h1><span class="num">1</span>What was built</h1>
    <p class="lead">RetainIQ started as seven Jupyter notebooks that train a churn model, a lifetime-value model and an uplift model, then rank customers for
    retention offers. This part of the project turns that analysis into a working <b>web application</b> that a retention team or a supervisor can use
    without opening a notebook.</p>
    {table(['Page', 'What the user can do'], [
        ['Dashboard', 'See the campaign at a glance: expected net value, churn rate, revenue at risk, segments, the true effect by uplift decile, and three targeting policies compared'],
        ['Customers', 'Search, filter (segment, action, risk, contract) and sort all customers by expected net value, churn risk, CLV or uplift'],
        ['Customer detail', 'One customer: risk, value, uplift, recommended action, top SHAP reasons, full profile, and a check against the simulated truth'],
        ['Score / what-if', 'Edit any of the 19 inputs and get a live re-score from the Python models, compared with the original customer'],
        ['Campaign planner', 'Change offer costs, targeting shares, the risk cut-off and a budget cap; the whole plan is recomputed instantly'],
        ['Models', 'Live evaluation of the churn model on the test set (ROC-AUC, PR-AUC, Brier, precision at top k), uplift decile chart, learner comparison, CLV metrics, decision config']])}
    <h2>Ground rules agreed before development</h2>
    <ul>
      <li><b>Nothing original is modified.</b> <code>data/</code>, <code>Notebooks/</code>, <code>outputs/</code> and the earlier technical report are only read. All new work is inside <code>web-mern/</code>.</li>
      <li><b>Big changes happen on copies.</b> The models are retrained by running <i>copies</i> of the notebooks in a private <code>_build/</code> folder.</li>
      <li><b>Option B architecture:</b> MERN plus a small Python service, because the trained models (scikit-learn, XGBoost, SHAP) cannot run inside Node.</li>
      <li><b>Visual style:</b> a fusion of the "Bold Mono" and "Bento Grid" concepts chosen from the style canvas.</li>
      <li><b>Everything is logged</b> in <code>docs/DEVLOG.md</code>, and these six PDFs are generated from that log, the code and live test runs.</li>
    </ul>
    {table(['Part', 'PDF', 'Covers'], [['1', '01_Architecture_and_Flow.pdf', 'this document: the big picture'],
        ['2', '02_ML_Service.pdf', 'Python FastAPI service, model rebuild, scoring engine'], ['3', '03_Database_and_Seeding.pdf', 'MongoDB schema, indexes, seeding'],
        ['4', '04_Express_API.pdf', 'every endpoint, the analytics algorithms, errors, caching, unit tests'],
        ['5', '05_React_Frontend.pdf', 'design system, components, each page and its data'],
        ['6', '06_Integration_and_Testing.pdf', 'how frontend and backend connect, end-to-end tests, issues and fixes']])}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">2</span>System architecture</h1>
    <p class="lead">Four processes run side by side. The browser only ever talks to the Vite dev server, which forwards every <code>/api</code> request to Express.
    Express reads MongoDB for anything already scored and calls Python only when a <i>new</i> prediction is needed.</p>
    {fig(d_system(), 'Figure 1. Runtime architecture. Orange = frontend, blue = Express backend, green = MongoDB, purple = Python ML service.')}
    <h2>Why each part exists</h2>
    {table(['Layer', 'Responsibility', 'Does NOT do'], [
        ['React client', 'Rendering, navigation, user input, client-side caching of API responses', 'No business rules, no direct database or Python access'],
        ['Express API', 'Single entry point; validation; querying MongoDB; analytics (KPIs, planner, metrics); proxying live scoring; uniform JSON errors', 'No machine learning'],
        ['MongoDB', 'Stores every customer with features, predictions, decision, SHAP reasons and hidden truth; stores the decision config', 'No computation'],
        ['FastAPI service', 'Loads the trained models once; validates inputs; scores customers; explains them with SHAP', 'No database access; not reachable from the browser']])}
    {callout('Key design decision: score once, read many times', 'All 7,043 customers are scored in a batch and stored in MongoDB. Pages that list or summarise customers therefore never wait for Python: '
             'a customer page loads in about 16 ms. Python is called only for what-if scoring, where the inputs are new.', 'good')}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">3</span>Offline pipeline: models to database</h1>
    <p>Before the app can show anything, three one-off steps turn the notebooks into data the app can serve.</p>
    {fig(d_offline(), 'Figure 2. Offline pipeline. Each arrow is a script; nothing writes into the original project.')}
    {table(['Step', 'Command', 'Input', 'Output', 'Time'], [
        ['1 · Rebuild models', '<code>python build_models.py</code>', 'copies of Data_prep, M1, M3, M4, M5', '<code>ml-service/models/*</code>', '≈ 6 min'],
        ['2 · Batch score', '<code>python score_all.py</code>', 'models + <code>data/telco_clean.csv</code>', '<code>seed/scored_customers.json</code> (8 MB)', '≈ 30 s'],
        ['3 · Seed database', '<code>npm run seed</code>', 'the JSON file', 'MongoDB <code>retainiq.customers</code>, <code>retainiq.settings</code>', '≈ 2 s']])}
    <h3>Why the models had to be rebuilt</h3>
    <p>The models in <code>outputs/</code> were saved in Google Colab with an older scikit-learn. Loading them locally fails with
    <code>AttributeError: _RemainderColsList</code>. Rebuilding with the local library versions (scikit-learn 1.8.0, XGBoost 3.2.0, SHAP 0.54.1) fixes this.
    It also means the numbers in the app differ slightly from the Colab notebooks (for example churn ROC-AUC 0.855 locally vs 0.859 in Colab).</p>
    <h1 style="margin-top:22px"><span class="num">4</span>Online request flows</h1>
    {sequence([('React page', 'client'), ('Express /api', 'server'), ('MongoDB', 'db'), ('FastAPI', 'ml')], [
        (0, 1, 'GET /api/customers/2254-DLXRI'), (1, 2, 'findOne({customerId})'), (2, 1, 'document (16 ms)', True), (1, 0, '200 JSON', True),
        ('note', 0, 'User edits "contract" in what-if → 350 ms debounce'), (0, 1, 'POST /api/score {features}'), (1, 3, 'POST /score {customers:[…]}'),
        (3, 3, 'validate → predict → SHAP'), (3, 1, '{results, ms}', True), (1, 0, '{result, ms}', True)],
        title='Two typical requests: reading a stored customer, and a live what-if score')}
    <p class="small">Solid arrows are requests; dashed orange arrows are responses.</p>
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">5</span>Folder structure</h1>
    {code("""web-mern/
├── README.md                 how to set up and run
├── .gitignore                node_modules, builds, models, generated data, .env
├── ml-service/               PYTHON
│   ├── build_models.py       rebuild models from COPIES of the notebooks
│   ├── score_all.py          batch-score all customers -> seed/scored_customers.json
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py           FastAPI app: /health, /meta, /score + Pydantic schema
│   │   └── recommender.py    Engine: loads models, recommend(), SHAP reasons
│   ├── models/               generated model files (+ pipeline_config.json)
│   └── _build/               private sandbox where notebook copies run
├── seed/scored_customers.json
├── server/                   EXPRESS
│   ├── package.json          scripts: start, dev, seed, test
│   ├── .env(.example)        PORT, MONGO_URI, ML_URL, CLIENT_ORIGIN
│   ├── src/index.js          app factory, middleware, error handler, startup
│   ├── src/seed.js           JSON -> MongoDB
│   ├── src/models/           Customer.js, Setting.js (Mongoose schemas)
│   ├── src/routes/index.js   all /api routes
│   ├── src/services/         analytics.js (pure functions), ml.js (Python client)
│   └── test/analytics.test.js
├── client/                   REACT
│   ├── vite.config.js        dev server + /api proxy
│   ├── index.html            fonts, root element
│   └── src/
│       ├── main.jsx          QueryClient + Router providers
│       ├── App.jsx           route table
│       ├── api/              client.js (fetch wrapper), hooks.js (React Query)
│       ├── components/       Layout.jsx, ui.jsx, charts.jsx
│       ├── pages/            Dashboard, Customers, CustomerDetail, WhatIf, Planner, Models
│       ├── styles/app.css    design system
│       └── utils/format.js   money, percent, signed numbers
└── docs/                     DEVLOG.md, img/ screenshots, docgen/ scripts, pdf/ output""", 'web-mern/')}
    <h1 style="margin-top:20px"><span class="num">6</span>Running the app</h1>
    {table(['#', 'Terminal folder', 'Command', 'Ready when you see'], [
        ['0', '(Windows service)', 'MongoDB service running', 'port 27017 open'],
        ['1', '<code>ml-service</code>', '<code>python -m uvicorn app.main:app --port 8000</code>', '"Application startup complete"'],
        ['2', '<code>server</code>', '<code>npm start</code>', '"RetainIQ API on http://localhost:5000/api"'],
        ['3', '<code>client</code>', '<code>npm run dev</code>', 'open <b>http://localhost:5173</b>']])}
    {callout('Start order matters a little', 'Express connects to MongoDB at start-up and fails fast if it cannot. The ML service can start later: until it is up, the sidebar shows '
             '"ML service" in red and what-if scoring returns a clear 503 message, while every other page still works from MongoDB.', 'info')}
    <h1 style="margin-top:20px"><span class="num">7</span>Technology choices</h1>
    {table(['Choice', 'Why', 'Alternative considered'], [
        ['FastAPI for models', 'Models are Python; FastAPI gives typed validation (Pydantic) and automatic docs at /docs', 'Exporting models to ONNX for Node: loses SHAP and the calibrated ensemble'],
        ['Pre-scoring into MongoDB', 'Instant pages; Python only for new inputs', 'Scoring on every request: slower and puts Python on every page'],
        ['Express 5', 'Async errors handled cleanly; standard MERN', 'NestJS: heavier than needed'],
        ['Mongoose 9', 'Schemas, indexes, lean queries', 'Native driver: fewer guarantees'],
        ['React Query', 'Caching, request cancellation, loading/error state with no boilerplate', 'Redux: too much code for read-mostly data'],
        ['Hand-built charts', 'Exact match to the design, accessible labels, zero dependencies', 'Recharts / Chart.js: heavier, harder to restyle'],
        ['Vite proxy', 'One origin in development, so CORS is not an issue', 'Calling :5000 directly from the browser']])}
    </div>''')
    return ''.join(P)


# =====================================================================
# PART 2 · ML SERVICE
# =====================================================================
def d_engine():
    s = SVG(920, 330)
    s.box(10, 20, 170, 56, ['raw customer rows', '19 features (+ id)'], 'client')
    s.box(220, 10, 200, 42, ['churn_model', 'predict_proba → clip 0.01–0.99'], 'ml', size=11)
    s.box(220, 62, 200, 42, ['clv_model', 'predict → $'], 'ml', size=11)
    s.box(220, 114, 200, 42, ['uplift_model (T-Learner)', 'μ1(x) − μ0(x)'], 'ml', size=11)
    for y in (31, 83, 135): s.arrow([(180, 48), (220, y)])
    s.diamond(530, 85, 170, 80, ['segment', 'uplift ≥ 0.276? ≤ −0.170?', 'churn ≥ 0.5?'], size=10.5)
    for y in (31, 83, 135): s.arrow([(420, y), (445, 85)])
    s.box(650, 20, 260, 56, ['offer rule', 'M2M & bill > $70 → Discount; M2M or ≤12 mo → Call; else Loyalty perk'], 'plain', size=10.5)
    s.box(650, 95, 260, 56, ['expected value', 'net = uplift × CLV − cost; act if Persuadable & net > 0'], 'plain', size=10.5)
    s.arrow([(615, 85), (650, 48)]); s.arrow([(780, 76), (780, 95)])
    s.box(220, 200, 280, 60, ['SHAP TreeExplainer', 'one-hot columns summed back to 19 features', 'top 3 by |value|'], 'ml', size=11)
    s.arrow([(95, 76), (95, 230), (220, 230)])
    s.box(600, 200, 310, 100, ['result per customer', 'churn_prob · risk_level · clv · uplift', 'segment · offer · action · cost', 'exp_benefit · exp_net · roi · reasons[3]'], 'dark', size=11)
    s.arrow([(780, 151), (780, 200)]); s.arrow([(500, 230), (600, 240)])
    return s.render()


def part2():
    P = [cover(2, 'ML Service (Python)', 'Rebuilding the models safely, the scoring engine, and the FastAPI service that Express calls.',
               [('1', 'Role of the ML service'), ('2', 'Rebuilding models on copies'), ('3', 'The scoring engine'), ('4', 'SHAP reasons'),
                ('5', 'FastAPI endpoints and validation'), ('6', 'Batch scoring for the database'), ('7', 'Verification')])]
    P.append(f'''<div class="section"><h1><span class="num">1</span>Role of the ML service</h1>
    <p class="lead">The ML service is a small Python web server whose only job is to answer: <i>"given these customer details, what do the RetainIQ models
    predict and recommend?"</i>. It owns the three trained models and the SHAP explainer, and exposes them over HTTP so the JavaScript backend can use them.</p>
    {table(['File', 'Purpose'], [['<code>build_models.py</code>', 'Rebuild all model files by running copies of the notebooks'],
        ['<code>app/recommender.py</code>', 'The <code>Engine</code>: loads models, implements <code>recommend()</code> and SHAP reasons'],
        ['<code>app/main.py</code>', 'FastAPI app: request schema, endpoints, start-up loading'],
        ['<code>score_all.py</code>', 'Score every customer once and write the seed file for MongoDB'],
        ['<code>requirements.txt</code>', 'Python dependencies']])}
    <h1 style="margin-top:20px"><span class="num">2</span>Rebuilding models on copies</h1>
    <p>The original models could not be loaded (scikit-learn version mismatch), and the owner asked that nothing original be overwritten. So
    <code>build_models.py</code> creates a sandbox, copies the data and notebooks into it, executes the copies, and keeps only the outputs:</p>
    {snippet('ml-service/build_models.py', 'def main():', "if __name__")}
    <ul><li><b>M2 is skipped</b>: it only draws SHAP plots and writes no files.</li>
    <li>Every notebook already finds its project root automatically (that change was made earlier), so the copies run unchanged inside <code>_build/</code>.</li>
    <li><b>Result:</b> about 6 minutes, 8 files copied to <code>models/</code>, and the script ends with "Original project files were not modified."</li></ul>
    {table(['Rebuilt model', 'Key facts (local run)'], [['Churn (M1)', 'XGBoost tuned with RandomizedSearchCV, isotonic-calibrated; threshold 0.32'],
        ['CLV (M3)', 'XGBoost regressor; test R² 0.198, MAE $902'], ['Uplift (M4)', 'T-Learner chosen by CV Qini (S 0.0288 · T 0.0297 · X 0.0292)'],
        ['Config (M5)', 'UPLIFT_MIN 0.276 · SLEEPING_DOG −0.170 · CHURN_HIGH 0.5 · costs $15 / $5 / $8']])}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">3</span>The scoring engine</h1>
    <p>The <code>Engine</code> class is created once and kept in memory (<code>@lru_cache</code> on <code>get_engine()</code>). On creation it reads the metadata,
    the frozen decision config, the clean dataset (for feature types and the SHAP training data) and the three model files.</p>
    {fig(d_engine(), 'Figure 1. What happens inside Engine.recommend() for each batch of customers.')}
    <p><code>recommend()</code> reproduces <code>pipeline.ipynb</code> exactly, so the web app and the notebooks always agree on what a customer should get:</p>
    {snippet('ml-service/app/recommender.py', '    # ---- recommend(): identical rules', '        reasons = self.reasons(X)')}
    <h3>Why the same uplift dispatcher as M4</h3>
    <p><code>predict_uplift(M, X)</code> reads the saved model's <code>kind</code> ("S", "T" or "X") and applies the right formula. If M4 is re-run and picks a
    different learner, the service keeps working with no code change.</p>
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">4</span>SHAP reasons</h1>
    <p>The deployed churn model is a calibrated ensemble that SHAP cannot read directly. As in M2 and the pipeline notebook, the engine fits <b>one XGBoost
    with the same tuned hyperparameters</b>, caches it to <code>models/shap_xgb_pipeline.joblib</code>, and explains that. One-hot columns
    (e.g. <code>contract_Two year</code>) are summed back to their original feature so reasons read naturally:</p>
    {snippet('ml-service/app/recommender.py', '    def reasons(self, X, k=3):', '    # ---- recommend()')}
    <p>Each reason carries the feature, the customer's value, the SHAP contribution in log-odds, and whether it <b>raises</b> or <b>lowers</b> churn risk.
    The frontend draws these as diverging bars.</p>
    <h1 style="margin-top:20px"><span class="num">5</span>FastAPI endpoints and validation</h1>
    {table(['Method', 'Path', 'Purpose', 'Typical time'], [['GET', '/health', 'Liveness; confirms models are loaded and names the uplift learner', '&lt; 5 ms'],
        ['GET', '/meta', 'Model metadata, decision config, categories for every select box, numeric feature list', '&lt; 10 ms'],
        ['POST', '/score', 'Score 1–500 customers; optional SHAP reasons', '≈ 280 ms for 1 customer with reasons']])}
    <p>Every field is validated by a Pydantic model <i>before</i> it reaches the models. Categories must be one of the values seen in training, and numbers must be
    within sensible ranges:</p>
    {snippet('ml-service/app/main.py', 'class Customer(BaseModel):', 'class ScoreRequest')}
    {callout('What a bad request looks like', 'Sending <code>gender: "X"</code> returns HTTP 422 with <code>loc: ["body","customers",0,"gender"]</code> and '
             '<code>msg: "Input should be \'Male\' or \'Female\'"</code>. Express forwards this as a 422 and the UI shows the message. Bad data never reaches the model.', 'good')}
    {snippet('ml-service/app/main.py', "@app.on_event('startup')")}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">6</span>Batch scoring for the database</h1>
    <p><code>score_all.py</code> uses the same engine to score all 7,043 customers in chunks of 500. For each customer it builds the exact document stored in MongoDB:
    features, actual labels, model scores, decision, SHAP reasons, and the simulated truth (for evaluation only).</p>
    {snippet('ml-service/score_all.py', '    for start in range', '    OUT.parent')}
    <p>Run time ≈ 30 s; output <code>seed/scored_customers.json</code> ≈ 8 MB.</p>
    <h1 style="margin-top:20px"><span class="num">7</span>Verification</h1>
    {table(['Check', 'Result'], [['Service starts and loads models', '<code>/health</code> → <code>{{"status":"ok","models_loaded":true,"uplift_learner":"T-Learner"}}</code>'],
        ['Same rules as the notebook', 'Test-set segment counts: Persuadable 282 (20%) and Sleeping Dog 99 (7%), as the percentile cut-offs intend'],
        ['What-if behaves sensibly', '2254-DLXRI: month-to-month → two-year contract drops churn 0.86 → 0.30; segment Persuadable → Sure Thing'],
        ['Invalid input is rejected', 'gender "X" → 422 with the field path'],
        ['Original files untouched', '<code>data/</code>, <code>Notebooks/</code>, <code>outputs/</code> only read; all writes under <code>web-mern/</code>']])}
    {callout('Known limitation', 'FastAPI prints a deprecation note for <code>@app.on_event("startup")</code>; it works in the current version. The modern replacement is a '
             '<code>lifespan</code> handler, a small change for the future.', 'warn')}
    </div>''')
    return ''.join(P)


# =====================================================================
# PART 3 · DATABASE & SEEDING
# =====================================================================
def d_doc():
    s = SVG(920, 380)
    s.box(330, 10, 260, 46, ['customers document', 'one per customer · 7,043 total'], 'dark')
    items = [(10, 'customerId', ['"2254-DLXRI"', 'unique index']), (165, 'split', ['"train" | "test"', 'index']),
             (320, 'features{}', ['19 model inputs', 'contract, tenure_months, …']), (475, 'actual{}', ['churned: 0/1', 'clv: dataset CLTV'])]
    items2 = [(10, 'score{}', ['churn_prob (index) · risk_level', 'clv · uplift']), (240, 'decision{}', ['segment · offer · action (indexes)', 'cost · exp_benefit · exp_net · roi']),
              (470, 'reasons[3]', ['{feature, value, shap,', 'direction}'])]
    for x, a, b in items:
        s.box(x + 60, 100, 145, 64, [a] + b, 'db', size=11)
        s.arrow([(460, 56), (x + 132, 100)])
    s.box(680, 100, 230, 64, ['truth{}', 'segment · effect (simulated)', 'EVALUATION ONLY'], 'grey', size=11)
    s.arrow([(460, 56), (795, 100)], dash=True)
    for x, a, b in items2:
        s.box(x + 60, 200, 210, 64, [a] + b, 'db', size=11)
        s.arrow([(460, 56), (460, 80), (x + 165, 80), (x + 165, 200)])
    s.box(680, 200, 230, 64, ['scoredAt', 'Date'], 'plain', size=11)
    s.box(60, 300, 380, 60, ['settings collection', '{ key: "pipeline_config", value: {COST, UPLIFT_MIN, …} }'], 'db', size=11)
    s.box(480, 300, 430, 60, ['compound index { split: 1, decision.exp_net: −1 }', 'serves "test-set customers ranked by expected net"'], 'server', size=11)
    return s.render()


def part3():
    P = [cover(3, 'Database & Seeding', 'The MongoDB data model, its indexes, and how scored customers get into the database safely.',
               [('1', 'Why MongoDB holds pre-scored customers'), ('2', 'The customer document'), ('3', 'Indexes and the queries they serve'),
                ('4', 'Seeding safely'), ('5', 'Example document'), ('6', 'Verification')])]
    P.append(f'''<div class="section"><h1><span class="num">1</span>Why MongoDB holds pre-scored customers</h1>
    <p class="lead">Each customer is stored once with everything any page needs: inputs, predictions, the decision and its reasons. That makes listing,
    filtering and summarising fast database reads with no machine learning at request time.</p>
    <ul><li><b>Document model fits the data:</b> a customer is naturally one nested record (features, score, decision, reasons). No joins are needed.</li>
    <li><b>Flexible features:</b> <code>features</code> is a mixed sub-document, so the 19 inputs are stored exactly as the models expect them.</li>
    <li><b>Separate truth:</b> the simulated ground truth lives in its own <code>truth</code> field. The app only shows it on the evaluation panels, clearly labelled.</li></ul>
    <h1 style="margin-top:20px"><span class="num">2</span>The customer document</h1>
    {fig(d_doc(), 'Figure 1. Shape of a customer document and the settings collection.')}
    {snippet('server/src/models/Customer.js', 'const CustomerSchema', 'export const')}
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">3</span>Indexes and the queries they serve</h1>
    {table(['Index', 'Used by', 'Example query'], [
        ['<code>customerId</code> (unique)', 'Customer detail page; what-if start', '<code>findOne({{customerId:"2254-DLXRI"}})</code>: 16 ms'],
        ['<code>split</code>', 'Every page (test vs all)', '<code>find({{split:"test"}})</code>'],
        ['<code>decision.segment</code>, <code>decision.action</code>', 'Customer filters', '<code>{{"decision.segment":"Persuadable"}}</code>'],
        ['<code>score.churn_prob</code>, <code>score.risk_level</code>', 'Sort by risk; risk filter', 'sort <code>{{"score.churn_prob":-1}}</code>'],
        ['<code>decision.exp_net</code>', 'Default ranking', 'sort <code>{{"decision.exp_net":-1}}</code>'],
        ['<code>{{split:1, decision.exp_net:-1}}</code>', 'Default customers page', 'test set ranked by expected net: 58 ms for a page of 20']])}
    <h1 style="margin-top:20px"><span class="num">4</span>Seeding safely</h1>
    <p>The seed script replaces the contents of the <code>retainiq</code> database. Because that deletes data, the database list was checked <b>before</b> the first run:</p>
    {code('> db.adminCommand({listDatabases:1})\nadmin, blogDatabase, config, local, office, test', 'mongosh, run before seeding')}
    <p>No <code>retainiq</code> database existed, so seeding cannot touch any of the owner's other databases (<code>blogDatabase</code>, <code>office</code>, <code>test</code>).</p>
    {snippet('server/src/seed.js', 'const { config, customers }')}
    <ul><li><code>insertMany(…, {{ordered:false}})</code> inserts all 7,043 documents in one batch (≈ 2 s).</li>
    <li><code>syncIndexes()</code> builds the indexes declared in the schema.</li>
    <li>The decision config from M5 is stored as a setting, so the dashboard can show which cut-offs produced the stored decisions.</li></ul>
    </div>''')
    P.append(f'''<div class="section"><h1><span class="num">5</span>Example document</h1>
    {code("""{
  "customerId": "2254-DLXRI",
  "split": "test",
  "features": { "gender": "Female", "senior_citizen": "No", "tenure_months": 1,
                "contract": "Month-to-month", "internet_service": "Fiber optic",
                "monthly_charges": 79.15, "total_charges": 79.15, ... 19 fields },
  "actual":   { "churned": 0, "clv": 2742 },
  "score":    { "churn_prob": 0.8556, "risk_level": "High", "clv": 3904.54, "uplift": 0.7197 },
  "decision": { "segment": "Persuadable", "offer": "Discount", "action": "Discount",
                "cost": 15, "exp_benefit": 2810.09, "exp_net": 2795.09, "roi": 186.34 },
  "reasons":  [ { "feature": "tenure_months", "value": 1, "shap": 1.1464, "direction": "raises" },
                { "feature": "contract", "value": "Month-to-month", "shap": 0.5221, "direction": "raises" },
                { "feature": "internet_service", "value": "Fiber optic", "shap": 0.3654, "direction": "raises" } ],
  "truth":    { "segment": "Sure Thing", "effect": 0 },
  "scoredAt": "2026-11-30T..."
}""", 'retainiq.customers (abridged)')}
    {callout('A useful honesty check', 'This customer is ranked near the top by the models (86% risk, Persuadable, expected net $2,795), yet the simulated truth says they would have '
             'stayed anyway (Sure Thing). The detail page shows both side by side, so viewers can see that individual predictions are uncertain even when the '
             'policy as a whole performs well.', 'warn')}
    <h1 style="margin-top:20px"><span class="num">6</span>Verification</h1>
    {table(['Check', 'Result'], [['Documents loaded', '<code>Seeded 7043 customers into mongodb://127.0.0.1:27017/retainiq</code>'],
        ['API sees them', '<code>/api/health</code> → <code>customers: 7043</code>'],
        ['Test-set label rate preserved', 'actual churn 26.54% (matches the original stratified split)'],
        ['Other databases untouched', 'admin, blogDatabase, config, local, office, test unchanged'],
        ['Re-seeding is safe', 'the script only ever clears <code>retainiq.customers</code>']])}
    </div>''')
    return ''.join(P)
