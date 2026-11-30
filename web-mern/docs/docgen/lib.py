"""Shared helpers for the RetainIQ MERN documentation PDFs (HTML + inline SVG -> PDF via headless Edge/Chrome)."""
import base64, html as H, os, re, subprocess, shutil
from pathlib import Path

DOCS = Path(__file__).resolve().parent.parent          # web-mern/docs
ROOT = DOCS.parent                                     # web-mern
IMG = DOCS / 'img'
OUT = DOCS / 'pdf'

INK, ACC, GREY, MUTED = '#111111', '#ff6a1f', '#a1a1aa', '#5b5b63'
FILL = {'client': '#fff1e8', 'server': '#eef2f7', 'db': '#ecf7ee', 'ml': '#f3ecfa', 'plain': '#ffffff', 'grey': '#f2f2f0', 'dark': '#111111', 'acc': '#ff6a1f'}
STROKE = {'client': '#b84300', 'server': '#2f4f7f', 'db': '#1b7f4b', 'ml': '#6d3fb3', 'plain': '#9ca3af', 'grey': '#9ca3af', 'dark': '#111111', 'acc': '#111111'}


def esc(t): return H.escape(str(t))


def img(name, width='100%', caption=None):
    data = base64.b64encode((IMG / name).read_bytes()).decode()
    cap = f'<figcaption>{caption}</figcaption>' if caption else ''
    return f'<figure><img src="data:image/png;base64,{data}" style="width:{width}">{cap}</figure>'


def snippet(rel, start, end=None, lang=''):
    """Quote real source code between two marker strings (inclusive of start line)."""
    text = (ROOT / rel).read_text(encoding='utf-8')
    a = text.index(start)
    b = text.index(end, a + len(start)) if end else len(text)
    code = text[a:b].rstrip()
    return f'<div class="code"><div class="code-file">{esc(rel)}</div><pre>{esc(code)}</pre></div>'


def code(t, title=None):
    head = f'<div class="code-file">{esc(title)}</div>' if title else ''
    return f'<div class="code">{head}<pre>{esc(t.strip())}</pre></div>'


def table(head, rows, hl=None, widths=None):
    cols = ''.join(f'<col style="width:{w}">' for w in widths) if widths else ''
    th = ''.join(f'<th>{c}</th>' for c in head)
    body = ''.join(f'<tr{" class=hl" if hl is not None and i in (hl if isinstance(hl, (list, tuple)) else [hl]) else ""}>' +
                   ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for i, r in enumerate(rows))
    return f'<table><colgroup>{cols}</colgroup><thead><tr>{th}</tr></thead><tbody>{body}</tbody></table>'


def callout(title, body, kind='info'):
    return f'<div class="callout {kind}"><div class="ct">{title}</div><div>{body}</div></div>'


def fig(svg, caption):
    return f'<figure>{svg}<figcaption>{caption}</figcaption></figure>'


class SVG:
    def __init__(s, w, h): s.w, s.h, s.p = w, h, []

    def box(s, x, y, w, h, lines, kind='plain', size=12, bold_first=True, rx=8, align='middle'):
        tc = '#ffffff' if kind == 'dark' else '#111111'
        s.p.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{FILL[kind]}" stroke="{STROKE[kind]}" stroke-width="1.6"/>')
        lines = [lines] if isinstance(lines, str) else lines
        lh = size + 4
        y0 = y + h / 2 - (len(lines) - 1) * lh / 2 + size * 0.35
        tx = x + w / 2 if align == 'middle' else x + 10
        anchor = 'middle' if align == 'middle' else 'start'
        for i, t in enumerate(lines):
            wt = 'bold' if i == 0 and bold_first else 'normal'
            sz = size if i == 0 else size - 1.5
            col = tc if i == 0 else ('#d4d4d8' if kind == 'dark' else '#3f3f46')
            s.p.append(f'<text x="{tx}" y="{y0 + i * lh}" font-size="{sz}" font-weight="{wt}" fill="{col}" text-anchor="{anchor}">{esc(t)}</text>')

    def diamond(s, cx, cy, w, h, lines, size=11.5):
        s.p.append(f'<polygon points="{cx},{cy-h/2} {cx+w/2},{cy} {cx},{cy+h/2} {cx-w/2},{cy}" fill="#fff8e1" stroke="#b54708" stroke-width="1.5"/>')
        lines = [lines] if isinstance(lines, str) else lines
        lh = size + 3; y0 = cy - (len(lines) - 1) * lh / 2 + size * 0.35
        for i, t in enumerate(lines):
            s.p.append(f'<text x="{cx}" y="{y0 + i*lh}" font-size="{size}" text-anchor="middle" font-weight="{"bold" if i == 0 else "normal"}">{esc(t)}</text>')

    def arrow(s, pts, label=None, color='#3f3f46', dash=False, lx=None, ly=None, size=10.5, both=False):
        d = 'M' + ' L'.join(f'{x},{y}' for x, y in pts)
        da = ' stroke-dasharray="5,4"' if dash else ''
        st = ' marker-start="url(#ah)"' if both else ''
        s.p.append(f'<path d="{d}" fill="none" stroke="{color}" stroke-width="1.6"{da}{st} marker-end="url(#ah)"/>')
        if label:
            if lx is None:
                (x1, y1), (x2, y2) = pts[-2], pts[-1]
                lx, ly = (x1 + x2) / 2 + 5, (y1 + y2) / 2 - 5
            s.p.append(f'<text x="{lx}" y="{ly}" font-size="{size}" fill="{color}" font-style="italic">{esc(label)}</text>')

    def text(s, x, y, t, size=11, color='#111', anchor='start', bold=False, italic=False, mono=False):
        fam = ' font-family="Consolas, monospace"' if mono else ''
        s.p.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" text-anchor="{anchor}"{fam} font-weight="{"bold" if bold else "normal"}" font-style="{"italic" if italic else "normal"}">{esc(t)}</text>')

    def band(s, x, y, w, h, label, color):
        s.p.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="{color}" fill-opacity="0.05" stroke="{color}" stroke-opacity="0.45" stroke-dasharray="5,4"/>')
        s.p.append(f'<text x="{x+12}" y="{y+18}" font-size="11" font-weight="bold" fill="{color}" letter-spacing="0.8">{esc(label.upper())}</text>')

    def raw(s, t): s.p.append(t)

    def render(s):
        return (f'<svg viewBox="0 0 {s.w} {s.h}" width="100%" xmlns="http://www.w3.org/2000/svg" font-family="Segoe UI, Arial, sans-serif">'
                '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
                '<path d="M0,0 L10,5 L0,10 z" fill="#3f3f46"/></marker></defs>' + ''.join(s.p) + '</svg>')


def sequence(lanes, msgs, width=900, step=44, title=None):
    """Sequence diagram. lanes: [(name, kind)], msgs: [(from_idx, to_idx, label, dashed?)] or ('note', idx, text)."""
    n = len(lanes)
    top = 70 if title else 46
    h = top + 30 + step * len(msgs) + 30
    s = SVG(width, h)
    if title: s.text(width / 2, 22, title, 13, INK, 'middle', True)
    gap = width / n
    xs = [gap * i + gap / 2 for i in range(n)]
    for (name, kind), x in zip(lanes, xs):
        s.box(x - 78, top - 40, 156, 34, [name], kind, size=11.5)
        s.raw(f'<line x1="{x}" y1="{top - 6}" x2="{x}" y2="{h - 14}" stroke="#c4c4c8" stroke-width="1.5" stroke-dasharray="4,4"/>')
    for i, m in enumerate(msgs):
        y = top + 26 + i * step
        if m[0] == 'note':
            _, li, t = m
            s.raw(f'<rect x="{xs[li]+8}" y="{y-14}" width="{min(gap*1.6, 330)}" height="22" rx="4" fill="#fffbe6" stroke="#e6c34d"/>')
            s.text(xs[li] + 14, y + 1, t, 10.5, '#5b4a00')
            continue
        a, b, label = m[0], m[1], m[2]
        dashed = len(m) > 3 and m[3]
        if a == b:
            s.arrow([(xs[a], y - 8), (xs[a] + 40, y - 8), (xs[a] + 40, y + 8), (xs[a] + 4, y + 8)], color='#3f3f46')
            s.text(xs[a] + 48, y + 4, label, 10.5, '#3f3f46')
        else:
            s.arrow([(xs[a], y), (xs[b] + (-4 if b > a else 4), y)], dash=dashed, color='#b84300' if dashed else '#111111')
            s.text((xs[a] + xs[b]) / 2, y - 6, label, 10.5, '#3f3f46', 'middle')
    return s.render()


CSS = """
@page { size: A4; margin: 15mm 15mm 16mm 15mm; }
* { box-sizing: border-box; }
body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10pt; line-height: 1.5; color: #1f2937; margin: 0; }
h1 { break-after: avoid; page-break-after: avoid; font-size: 20pt; color: #111; margin: 0 0 6px; padding-bottom: 6px; border-bottom: 3px solid #111; letter-spacing: -0.3px; }
h1 .num { display: inline-block; background: #ff6a1f; color: #111; padding: 0 8px; border-radius: 6px; margin-right: 8px; }
h2 { font-size: 13pt; color: #111; margin: 16px 0 6px; break-after: avoid; }
h3 { font-size: 11pt; color: #b84300; margin: 12px 0 4px; break-after: avoid; }
p { margin: 4px 0 8px; text-align: justify; }
.section { page-break-before: always; }
.lead { font-size: 10.8pt; color: #374151; }
figure { margin: 10px 0 14px; break-inside: avoid; }
figure img { border: 2px solid #111; border-radius: 8px; display: block; margin: 0 auto; }
figcaption { font-size: 8.6pt; color: #6b7280; text-align: center; margin-top: 4px; font-style: italic; }
table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 8.9pt; break-inside: avoid; }
th { background: #111; color: #fff; text-align: left; padding: 5px 7px; font-weight: 600; }
td { padding: 4px 7px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
tr:nth-child(even) td { background: #fafaf8; }
tr.hl td { background: #fff1e8 !important; font-weight: 600; }
code { font-family: Consolas, monospace; font-size: 8.8pt; background: #f2f2f0; padding: 1px 4px; border-radius: 3px; }
.code { margin: 8px 0 12px; break-inside: avoid; border: 2px solid #111; border-radius: 8px; overflow: hidden; }
.code-file { background: #111; color: #ff9a5c; font-family: Consolas, monospace; font-size: 8.3pt; padding: 4px 10px; }
.code pre { margin: 0; padding: 8px 10px; font-family: Consolas, monospace; font-size: 8pt; line-height: 1.38; background: #fafaf8; white-space: pre-wrap; }
.callout { border: 2px solid #111; border-left-width: 7px; border-radius: 8px; padding: 8px 12px; margin: 10px 0; break-inside: avoid; font-size: 9.6pt; }
.callout .ct { font-weight: 700; margin-bottom: 2px; }
.callout.info { border-left-color: #2f4f7f; } .callout.good { border-left-color: #1b7f4b; }
.callout.warn { border-left-color: #ff6a1f; } .callout.bad { border-left-color: #b42318; }
ul, ol { margin: 4px 0 8px; padding-left: 20px; } li { margin: 2px 0; }
.cover { height: 262mm; display: flex; flex-direction: column; justify-content: space-between; }
.cover .top { margin-top: 26mm; }
.cover .tag { display: inline-block; background: #ff6a1f; color: #111; font-weight: 700; padding: 4px 10px; border-radius: 6px; font-size: 10pt; letter-spacing: 1px; }
.cover .brand { font-size: 40pt; font-weight: 800; color: #111; letter-spacing: -1.5px; margin-top: 18px; line-height: 1.05; }
.cover .sub { font-size: 14pt; color: #374151; margin-top: 10px; }
.cover .bar { height: 6px; width: 110px; background: #111; margin: 20px 0; }
.cover .meta { font-size: 9.5pt; color: #6b7280; border-top: 2px solid #111; padding-top: 10px; }
.toc div { display: flex; border-bottom: 1px dotted #cbd5e1; padding: 3px 0; font-size: 10.5pt; }
.toc span:first-child { width: 34px; font-weight: 700; color: #b84300; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.small { font-size: 8.8pt; color: #6b7280; }
.swatch { display: inline-block; width: 14px; height: 14px; border: 1.5px solid #111; border-radius: 3px; vertical-align: -2px; margin-right: 6px; }
"""


def cover(number, title, subtitle, contents):
    toc = ''.join(f'<div><span>{a}</span><span>{esc(b)}</span></div>' for a, b in contents)
    return f'''<div class="cover"><div class="top">
      <span class="tag">RETAINIQ · MERN BUILD · PART {number} OF 6</span>
      <div class="brand">{esc(title)}</div>
      <div class="sub">{esc(subtitle)}</div>
      <div class="bar"></div>
      <div class="toc">{toc}</div></div>
      <div class="meta">Project: <code>F:\\RetainIQ\\web-mern</code> · Stack: MongoDB 7 · Express 5 · React 19 · Node 24 · FastAPI · scikit-learn / XGBoost / SHAP<br>
      Generated from <code>docs/DEVLOG.md</code>, the source code and live test runs · December 2026</div></div>'''


def render_pdf(name, title, body_html):
    OUT.mkdir(parents=True, exist_ok=True)
    html_path = OUT / f'{name}.html'
    html_path.write_text(f'<!doctype html><html><head><meta charset="utf-8"><title>{esc(title)}</title><style>{CSS}</style></head><body>{body_html}</body></html>', encoding='utf-8')
    browser = next((p for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
                                r'C:\Program Files\Google\Chrome\Application\chrome.exe'] if os.path.exists(p)), None)
    if not browser:
        raise SystemExit('Edge or Chrome is needed to print the PDFs')
    pdf = OUT / f'{name}.pdf'
    subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-pdf-header-footer', f'--print-to-pdf={pdf}', html_path.as_uri()],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    html_path.unlink()
    return pdf
