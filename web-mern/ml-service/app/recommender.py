"""
RetainIQ scoring engine (Python side).

Loads the three trained models + the frozen decision config and turns raw customer
rows into recommendations. Logic mirrors Notebooks/pipeline.ipynb (recommend()).
"""
import json, os
from pathlib import Path
from functools import lru_cache

import joblib
import numpy as np
import pandas as pd
import shap
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from xgboost import XGBClassifier

HERE = Path(__file__).resolve().parent.parent            # ml-service/
MODELS = Path(os.getenv('RETAINIQ_MODELS', HERE / 'models'))
DATA = Path(os.getenv('RETAINIQ_DATA', HERE.parent.parent / 'data'))   # original data, read-only

MEANING = {
    'Persuadable': 'Likely to respond to an offer',
    'Sure Thing': 'Likely to stay without an offer',
    'Lost Cause': 'Unlikely to be saved by an offer',
    'Sleeping Dog': 'Offer may backfire',
}


def predict_uplift(M, X):
    """Same dispatch as M4/M5: supports S-, T- and X-learner dicts."""
    if M['kind'] == 'S':
        A1, A0 = X.copy(), X.copy(); A1['treatment'] = 1; A0['treatment'] = 0
        return M['m'].predict_proba(A1)[:, 1] - M['m'].predict_proba(A0)[:, 1]
    if M['kind'] == 'T':
        return M['m1'].predict_proba(X)[:, 1] - M['m0'].predict_proba(X)[:, 1]
    return M['g'] * M['r0'].predict(X) + (1 - M['g']) * M['r1'].predict(X)


class Engine:
    def __init__(self):
        self.meta = json.load(open(MODELS / 'churn_model_meta.json'))
        self.clv_meta = json.load(open(MODELS / 'clv_model_meta.json'))
        self.uplift_meta = json.load(open(MODELS / 'uplift_model_meta.json'))
        self.config = json.load(open(MODELS / 'pipeline_config.json'))
        self.features = self.meta['features']

        self.data = pd.read_csv(DATA / 'telco_clean.csv')
        self.cat_cols = [c for c in self.features if self.data[c].dtype == 'object']
        self.num_cols = [c for c in self.features if c not in self.cat_cols]
        self.categories = {c: sorted(self.data[c].unique().tolist()) for c in self.cat_cols}

        self.churn = joblib.load(MODELS / 'churn_model.joblib')
        self.clv = joblib.load(MODELS / 'clv_model.joblib')
        self.uplift = joblib.load(MODELS / 'uplift_model.joblib')
        self._build_shap()

    # ---- SHAP: single XGBoost with the tuned params (cached to disk) ----
    def _build_shap(self):
        path = MODELS / 'shap_xgb_pipeline.joblib'
        train = self.data[self.data.split == 'train']
        if path.exists():
            pipe = joblib.load(path)
        else:
            bp = {k.replace('clf__', ''): v for k, v in self.meta['best_params'].items()}
            spw = (train['churn'] == 0).sum() / (train['churn'] == 1).sum()
            prep = ColumnTransformer([('num', 'passthrough', self.num_cols),
                                      ('cat', OneHotEncoder(handle_unknown='ignore', sparse_output=False), self.cat_cols)])
            pipe = Pipeline([('prep', prep), ('clf', XGBClassifier(**bp, scale_pos_weight=spw, eval_metric='logloss',
                                                                    random_state=42, n_jobs=-1))])
            pipe.fit(train[self.features], train['churn'])
            joblib.dump(pipe, path)
        self.shap_pipe = pipe
        self.explainer = shap.TreeExplainer(pipe.named_steps['clf'])
        self.fnames = [n.split('__', 1)[1] for n in pipe.named_steps['prep'].get_feature_names_out()]
        self.group = np.array([c if c in self.num_cols else next(f for f in self.cat_cols if c.startswith(f + '_'))
                               for c in self.fnames])

    def reasons(self, X, k=3):
        Xt = pd.DataFrame(self.shap_pipe.named_steps['prep'].transform(X), columns=self.fnames)
        sv = self.explainer(Xt).values
        G = np.column_stack([sv[:, self.group == f].sum(1) for f in self.features])   # n x 19
        out = []
        for i in range(len(X)):
            order = np.argsort(-np.abs(G[i]))[:k]
            out.append([{'feature': self.features[j], 'value': _plain(X.iloc[i][self.features[j]]),
                         'shap': round(float(G[i, j]), 4), 'direction': 'raises' if G[i, j] > 0 else 'lowers'}
                        for j in order])
        return out

    # ---- recommend(): identical rules to pipeline.ipynb ----
    def recommend(self, raw: pd.DataFrame, config=None, with_reasons=True):
        cfg = config or self.config
        raw = raw.reset_index(drop=True)
        X = raw[self.features]
        churn_prob = np.clip(self.churn.predict_proba(X)[:, 1], *cfg['CLIP'])
        clv = self.clv.predict(X)
        uplift = predict_uplift(self.uplift, X)

        segment = np.select([uplift >= cfg['UPLIFT_MIN'], uplift <= cfg['SLEEPING_DOG'], churn_prob >= cfg['CHURN_HIGH']],
                            ['Persuadable', 'Sleeping Dog', 'Lost Cause'], default='Sure Thing')
        m2m = (raw['contract'] == 'Month-to-month').values
        price = m2m & (raw['monthly_charges'].values > 70)
        offer = np.where(price, 'Discount', np.where(m2m | (raw['tenure_months'].values <= 12), 'Call', 'Loyalty perk'))
        cost = np.array([cfg['COST'][o] for o in offer], dtype=float)
        benefit = uplift * clv
        net = benefit - cost
        target = (segment == 'Persuadable') & (net > 0)
        action = np.where(target, offer, np.where(segment == 'Sleeping Dog', 'Do not contact', 'No action'))

        reasons = self.reasons(X) if with_reasons else [None] * len(raw)
        rows = []
        for i in range(len(raw)):
            rows.append({
                'customerid': str(raw['customerid'][i]) if 'customerid' in raw else None,
                'churn_prob': round(float(churn_prob[i]), 4),
                'risk_level': 'High' if churn_prob[i] >= 0.5 else 'Medium' if churn_prob[i] >= 0.2 else 'Low',
                'clv': round(float(clv[i]), 2),
                'uplift': round(float(uplift[i]), 4),
                'segment': str(segment[i]), 'segment_meaning': MEANING[str(segment[i])],
                'offer': str(offer[i]), 'action': str(action[i]),
                'cost': float(cost[i]) if target[i] else 0.0,
                'exp_benefit': round(float(benefit[i]), 2) if target[i] else 0.0,
                'exp_net': round(float(net[i]), 2) if target[i] else 0.0,
                'roi': round(float(net[i] / cost[i]), 2) if target[i] else 0.0,
                'reasons': reasons[i],
            })
        return rows

    def model_info(self):
        return {'churn': self.meta, 'clv': self.clv_meta, 'uplift': self.uplift_meta, 'config': self.config,
                'features': self.features, 'categories': self.categories, 'numeric': self.num_cols}


def _plain(v):
    if isinstance(v, (np.integer,)): return int(v)
    if isinstance(v, (np.floating,)): return float(v)
    return v


@lru_cache(maxsize=1)
def get_engine() -> Engine:
    return Engine()
