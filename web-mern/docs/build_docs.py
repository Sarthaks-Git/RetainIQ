"""Generate the six RetainIQ MERN documentation PDFs into docs/pdf/.  Run: python docs/build_docs.py"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent / 'docgen'))
from lib import render_pdf
from part1_3 import part1, part2, part3
from part4_6 import part4, part5, part6

PARTS = [('01_Architecture_and_Flow', 'RetainIQ MERN – Architecture & Flow', part1),
         ('02_ML_Service', 'RetainIQ MERN – ML Service', part2),
         ('03_Database_and_Seeding', 'RetainIQ MERN – Database & Seeding', part3),
         ('04_Express_API', 'RetainIQ MERN – Express API', part4),
         ('05_React_Frontend', 'RetainIQ MERN – React Frontend', part5),
         ('06_Integration_and_Testing', 'RetainIQ MERN – Integration & Testing', part6)]

if __name__ == '__main__':
    for name, title, fn in PARTS:
        print('wrote', render_pdf(name, title, fn()))
