"""
Batch-score ALL 7,043 customers once and write web-mern/seed/scored_customers.json.
The Node seed script loads this file into MongoDB, so pages load instantly
without calling Python on every request.
"""
import json
from pathlib import Path

import pandas as pd

from app.recommender import get_engine, DATA

OUT = Path(__file__).resolve().parent.parent / 'seed' / 'scored_customers.json'


def main():
    e = get_engine()
    df = e.data.copy()
    truth = pd.read_csv(DATA / 'telco_uplift_truth.csv').set_index('customerid')
    docs = []
    for start in range(0, len(df), 500):
        chunk = df.iloc[start:start + 500].reset_index(drop=True)
        recs = e.recommend(chunk, with_reasons=True)
        for i, r in enumerate(recs):
            row = chunk.iloc[i]
            t = truth.loc[row['customerid']]
            docs.append({
                'customerId': row['customerid'],
                'split': row['split'],
                'features': {f: (row[f].item() if hasattr(row[f], 'item') else row[f]) for f in e.features},
                'actual': {'churned': int(row['churn']), 'clv': float(row['clv'])},
                'score': {k: r[k] for k in ['churn_prob', 'risk_level', 'clv', 'uplift']},
                'decision': {k: r[k] for k in ['segment', 'offer', 'action', 'cost', 'exp_benefit', 'exp_net', 'roi']},
                'reasons': r['reasons'],
                'truth': {'segment': t['segment_true'], 'effect': int(t['true_effect'])},
            })
        print(f'scored {min(start + 500, len(df))}/{len(df)}', flush=True)
    OUT.parent.mkdir(exist_ok=True)
    json.dump({'config': e.config, 'customers': docs}, open(OUT, 'w'))
    print('wrote', OUT)


if __name__ == '__main__':
    main()
