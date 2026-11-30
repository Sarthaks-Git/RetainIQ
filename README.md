# RetainIQ

**A customer-retention decision engine: who will leave, why, what they are worth, and whether an offer will actually change their mind.**

Most churn projects stop at *"who is likely to leave?"*. RetainIQ goes three steps further. A retention budget is wasted on customers who would stay anyway, on customers no offer can save, and above all on **"sleeping dogs"**, customers an offer would push to leave. RetainIQ combines four models into one ranked, costed action list, and ships with a full web app to explore it.

![RetainIQ dashboard](web-mern/docs/img/01_dashboard.png)

---

## What it does

| Question | Module | Technique | Output per customer |
|---|---|---|---|
| Will they leave? | M1 · Churn | Tuned XGBoost + isotonic calibration | churn probability |
| Why are they at risk? | M2 · Explainability | TreeSHAP, grouped to original features | top 3 reasons (↑ / ↓) |
| What are they worth? | M3 · CLV | XGBoost regressor (vs Ridge / Random Forest) | lifetime value ($) |
| Will an offer help? | M4 · Uplift | T-Learner (vs S- / X-Learner), Qini evaluation | uplift = Δ P(retain) |
| What should we do? | M5 · Decision engine | Segmentation + offer rules + expected value | segment, action, expected net, ROI, rank |

Customers are sorted into four groups: **Persuadable** (contact them), **Sure Thing** and **Lost Cause** (don't spend), and **Sleeping Dog** (never contact).

## Results (test set: 1,409 customers the models never saw)

| | |
|---|---|
| Churn ROC-AUC / PR-AUC | **0.859** / **0.676** (base churn rate 26.5%) |
| Precision in the top 5% riskiest | **81%**, 3.1× better than random |
| Persuadables in the top 20% by uplift | **42%** vs 14% overall |
| Customers targeted | **282** (20%) for **$3,710** spend |
| Sleeping dogs contacted | **0** (a blanket discount hits 69) |
| ROI vs blanket $15 discount | **121×** vs 21× |

Figures are from the Colab notebook runs. The web app retrains the same models locally, so its numbers differ slightly (e.g. ROC-AUC 0.855).

> **Important:** the dataset has no real retention campaign, so the offer and its effect are **simulated** (see `Notebooks/Data_prep.ipynb`, step 2). The uplift results show that the method works, not how real customers respond. CLV is the dataset's own CLTV estimate, not observed revenue.

---

## Repository structure

```text
RetainIQ/
├── Notebooks/                 Data_prep, M1–M5, pipeline (run locally; Colab originals in colab_originals/)
├── data/                      IBM Telco Customer Churn (raw + cleaned + simulated offer layer)
├── outputs/                   trained models, metadata, recommendations, plots (from Colab)
├── docs/                      RetainIQ_Technical_Report.pdf: full write-up with diagrams
├── requirements.txt           Python packages for the notebooks
└── web-mern/                  web application
    ├── client/                React 19 + Vite frontend
    ├── server/                Express 5 + MongoDB API (+ unit tests)
    ├── ml-service/            FastAPI service that serves the Python models
    └── docs/                  dev log, screenshots, and six build PDFs
```

## Quick start

### 1. Notebooks

```bash
pip install -r requirements.txt
cd Notebooks
jupyter notebook
```

Run in order: **Data_prep → M1 → M2 → M3 → M4 → M5 → pipeline**. Each notebook finds the project root automatically.

### 2. Web app

Needs Python 3.10+, Node 20+ and a local MongoDB.

```bash
# one-time setup
pip install -r web-mern/ml-service/requirements.txt
cd web-mern/ml-service
python build_models.py        # retrains models on copies of the notebooks (~6 min)
python score_all.py           # scores all 7,043 customers (~30 s)
cd ../server && npm install && cp .env.example .env && npm run seed
cd ../client && npm install
```

Then run three terminals:

| Folder | Command | URL |
|---|---|---|
| `web-mern/ml-service` | `python -m uvicorn app.main:app --port 8000` | http://127.0.0.1:8000/docs |
| `web-mern/server` | `npm start` | http://localhost:5000/api/health |
| `web-mern/client` | `npm run dev` | **http://localhost:5173** |

More detail is in [`web-mern/README.md`](web-mern/README.md).

## The web app

| Page | What you can do |
|---|---|
| **Dashboard** | Expected net value, churn and revenue at risk, segment donut, true offer effect by uplift decile (hover for values), three targeting policies compared |
| **Customers** | Search, filter and sort every customer by expected net value, risk, CLV or uplift |
| **Customer detail** | Risk, value, uplift, recommended action, SHAP reasons, full profile |
| **Score / what-if** | Change any of the 19 inputs and get a live re-score from the models |
| **Campaign planner** | Change offer costs, targeting shares and a budget cap; the plan recalculates instantly |
| **Models** | Live evaluation on the test set: ROC-AUC, PR-AUC, Brier, precision at top k, uplift learner comparison |

**Architecture:** React → Express → MongoDB for browsing (all customers are pre-scored), with Express → FastAPI only when a new prediction is needed. Charts are dependency-free and animate smoothly between values.

## Documentation

- [`docs/RetainIQ_Technical_Report.pdf`](docs/RetainIQ_Technical_Report.pdf): the data science (architecture, every algorithm, results, limitations)
- [`web-mern/docs/pdf/`](web-mern/docs/pdf): six PDFs covering the web app (architecture, ML service, database, API, frontend, integration and testing)
- [`web-mern/docs/DEVLOG.md`](web-mern/docs/DEVLOG.md): step-by-step development log

## Tech stack

**Data science:** Python · pandas · scikit-learn · XGBoost · SHAP · SciPy · matplotlib
**Web:** MongoDB · Express · React · Node.js · FastAPI · TanStack Query · Vite

## Dataset

IBM Telco Customer Churn sample dataset (`data/Telco_customer_churn.xlsx`): 7,043 customers with demographics, services, account details, churn label and CLTV.

## License

[MIT](LICENSE)
