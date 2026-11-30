"""
RetainIQ ML service (FastAPI).

Endpoints
  GET  /health          -> liveness + whether models are loaded
  GET  /meta            -> model metadata, decision config, feature schema
  POST /score           -> score 1..500 customers, returns recommendations (+ SHAP reasons)
Only Express talks to this service; the browser never calls it directly.
"""
from typing import List, Literal, Optional
import time

import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from .recommender import get_engine

app = FastAPI(title='RetainIQ ML service', version='1.0.0')

YesNo = Literal['Yes', 'No']


class Customer(BaseModel):
    customerid: Optional[str] = None
    gender: Literal['Male', 'Female']
    senior_citizen: YesNo
    partner: YesNo
    dependents: YesNo
    tenure_months: int = Field(ge=0, le=120)
    phone_service: YesNo
    multiple_lines: YesNo
    internet_service: Literal['DSL', 'Fiber optic', 'No']
    online_security: YesNo
    online_backup: YesNo
    device_protection: YesNo
    tech_support: YesNo
    streaming_tv: YesNo
    streaming_movies: YesNo
    contract: Literal['Month-to-month', 'One year', 'Two year']
    paperless_billing: YesNo
    payment_method: Literal['Bank transfer (automatic)', 'Credit card (automatic)', 'Electronic check', 'Mailed check']
    monthly_charges: float = Field(ge=0, le=500)
    total_charges: float = Field(ge=0, le=100000)


class ScoreRequest(BaseModel):
    customers: List[Customer] = Field(min_length=1, max_length=500)
    reasons: bool = True


@app.on_event('startup')
def warm():
    get_engine()            # load models once at start-up, not on first request


@app.get('/health')
def health():
    e = get_engine()
    return {'status': 'ok', 'models_loaded': True, 'uplift_learner': e.uplift_meta.get('learner')}


@app.get('/meta')
def meta():
    return get_engine().model_info()


@app.post('/score')
def score(req: ScoreRequest):
    t0 = time.perf_counter()
    df = pd.DataFrame([c.model_dump() for c in req.customers])
    try:
        rows = get_engine().recommend(df, with_reasons=req.reasons)
    except Exception as exc:                       # surface model errors as 422, not 500 crash pages
        raise HTTPException(status_code=422, detail=f'Scoring failed: {exc}')
    return {'results': rows, 'ms': round((time.perf_counter() - t0) * 1000, 1)}
