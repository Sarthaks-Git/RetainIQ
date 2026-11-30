import { useModels } from '../api/hooks.js';
import { PageHead, Tile, Kpi, Loading, ErrorBox } from '../components/ui.jsx';
import { DecileChart } from '../components/charts.jsx';
import { pct, num } from '../utils/format.js';

export default function Models() {
  const { data, isLoading, error, refetch } = useModels();
  if (isLoading) return <><PageHead eyebrow="How good are the predictions?" title="Models" /><Loading /></>;
  if (error) return <><PageHead eyebrow="How good are the predictions?" title="Models" /><ErrorBox error={error} retry={refetch} /></>;
  const e = data.churnEval;
  const m = data.meta;
  return (
    <>
      <PageHead eyebrow="Evaluated live on the 1,409 test customers" title="Models" />
      <div className="bento">
        <Kpi className="dark" label="Churn ROC-AUC" value={e.rocAuc.toFixed(3)} sub="ranks a churner above a stayer this often" />
        <Kpi label="Churn PR-AUC" value={e.prAuc.toFixed(3)} sub={`base rate ${pct(e.baseRate)}`} />
        <Kpi label="Brier score" value={e.brier.toFixed(3)} sub="probability error (lower is better)" />
        <Kpi className="accent" label="Precision, top 5%" value={pct(e.topK[0].precision, 0)} sub={`${e.topK[0].lift}× better than random`} />

        <Tile className="span-2" title="Churn model · M1" aside={m?.churn?.model ?? ''}>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Flagged</th><th className="num">Precision</th><th className="num">Churners caught</th><th className="num">Lift</th></tr></thead>
              <tbody>{e.topK.map((t) => (
                <tr key={t.share}><td>Top {pct(t.share, 0)}</td><td className="num">{pct(t.precision, 1)}</td><td className="num">{pct(t.recall, 1)}</td><td className="num">{t.lift}×</td></tr>
              ))}</tbody>
            </table>
          </div>
          {m && <p className="note" style={{ margin: 0 }}>Decision threshold {m.churn.threshold} · {num(Object.keys(m.churn.best_params).length)} tuned hyperparameters · isotonic calibration.</p>}
        </Tile>

        <Tile className="span-2" title="Uplift model · M4" aside={m ? `${m.uplift.learner} · test Qini ${m.uplift.test_qini.toFixed(3)}` : 'ML service offline'}>
          <DecileChart deciles={data.uplift} height={110} />
          <p className="note" style={{ margin: 0 }}>True offer effect by predicted-uplift decile. Orange = offers help; grey = offers backfire.</p>
        </Tile>

        {m && (
          <Tile className="span-2" title="Uplift learner comparison" aside="cross-validated Qini on training data">
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>Learner</th><th className="num">CV Qini</th></tr></thead>
                <tbody>{Object.entries(m.uplift.cv_qini).map(([k, v]) => (
                  <tr key={k} className={k === m.uplift.learner ? 'hl' : ''}><td>{k}{k === m.uplift.learner ? ' (chosen)' : ''}</td><td className="num">{v.toFixed(4)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </Tile>
        )}

        {m && (
          <Tile className="span-2" title="CLV model · M3" aside={m.clv.model}>
            <div className="stat-grid">
              <div className="stat"><span>Test R²</span><b>{m.clv.test_r2.toFixed(3)}</b></div>
              <div className="stat"><span>Test MAE</span><b>${num(m.clv.test_mae)}</b></div>
            </div>
            <p className="note" style={{ margin: 0 }}>{m.clv.note}. About 80% of CLV variation is not explained, but the ranking is still useful.</p>
          </Tile>
        )}

        {m && (
          <Tile className="span-4" title="Decision config in use" aside="frozen by M5 · pipeline_config.json">
            <div className="stat-grid">
              <div className="stat"><span>Persuadable if uplift ≥</span><b>{m.config.UPLIFT_MIN.toFixed(3)}</b></div>
              <div className="stat"><span>Sleeping Dog if uplift ≤</span><b>{m.config.SLEEPING_DOG.toFixed(3)}</b></div>
              <div className="stat"><span>Lost Cause if churn ≥</span><b>{m.config.CHURN_HIGH}</b></div>
              {Object.entries(m.config.COST).map(([k, v]) => <div className="stat" key={k}><span>{k} cost</span><b>${v}</b></div>)}
            </div>
          </Tile>
        )}

        <div className="callout span-4" style={{ borderLeftColor: 'var(--accent)' }}>
          <b>Read before presenting:</b> the offer and its effect are <b>simulated</b> (the dataset has no real campaign), so uplift results show that the method
          works, not how real customers react. CLV is the dataset’s own estimate. Models were retrained locally, so numbers differ slightly from the Colab notebooks.
        </div>
      </div>
    </>
  );
}
