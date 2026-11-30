"""
Rebuild RetainIQ models locally WITHOUT touching the original project.

1. Copies data/ and the notebooks into ml-service/_build/ (a private sandbox).
2. Executes the copied notebooks in order (Data_prep -> M1 -> M3 -> M4 -> M5).
3. Copies the produced model files into ml-service/models/.

The original F:/RetainIQ/data, Notebooks and outputs folders are only READ.
"""
import shutil, subprocess, sys, os
from pathlib import Path

HERE = Path(__file__).resolve().parent            # .../web-mern/ml-service
PROJECT = HERE.parent.parent                      # .../RetainIQ
BUILD = HERE / '_build'
MODELS = HERE / 'models'
ORDER = ['Data_prep', 'M1', 'M3', 'M4', 'M5']     # M2 is analysis-only (no files)
KEEP = ['churn_model.joblib', 'churn_model_meta.json', 'clv_model.joblib', 'clv_model_meta.json',
        'uplift_model.joblib', 'uplift_model_meta.json', 'pipeline_config.json', 'recommendations_test.csv']


def main():
    if BUILD.exists():
        shutil.rmtree(BUILD)
    (BUILD / 'Notebooks').mkdir(parents=True)
    (BUILD / 'outputs').mkdir()
    shutil.copytree(PROJECT / 'data', BUILD / 'data')
    for nb in ORDER:
        shutil.copy(PROJECT / 'Notebooks' / f'{nb}.ipynb', BUILD / 'Notebooks' / f'{nb}.ipynb')

    env = dict(os.environ, MPLBACKEND='Agg')
    for nb in ORDER:
        print(f'>> executing {nb}.ipynb (copy)', flush=True)
        subprocess.run([sys.executable, '-m', 'nbconvert', '--to', 'notebook', '--execute', '--inplace',
                        '--ExecutePreprocessor.timeout=1800', f'{nb}.ipynb'],
                       cwd=BUILD / 'Notebooks', env=env, check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    MODELS.mkdir(exist_ok=True)
    for f in KEEP:
        shutil.copy(BUILD / 'outputs' / f, MODELS / f)
        print('   saved models/' + f)
    print('Done. Original project files were not modified.')


if __name__ == '__main__':
    main()
