"""Isometric layer diagram, scalp to brain, as line art (working idea for the "Tissue layers" section).

Run `python3 tissue-layers.py` to write tissue-layers.svg next to this script. Thicknesses are rough
typical adult values, to be replaced with the simulator's; drawn heights are not to scale.
"""
import math
from pathlib import Path

C, S = math.cos(math.radians(30)), math.sin(math.radians(30))

def P(x, y, z, o):
    return (o[0] + (x - y) * C, o[1] + (x + y) * S - z)

def pts(ps):
    return ' '.join(f'{x:.1f},{y:.1f}' for x, y in ps)

def patterns(ink, faint):
    """Pattern tiles in face-local units (u along the face, v downward)."""
    sw = 0.7
    d = {
        'brick': f'<pattern id="P{{f}}brick" width="10" height="3" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><path d="M0 0H10M0 1.5H10M5 0V1.5M0 1.5V3" stroke="{ink}" stroke-width="0.4" fill="none"/></pattern>',
        'cells': f'<pattern id="P{{f}}cells" width="7" height="6" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><circle cx="3.5" cy="3" r="2.2" fill="none" stroke="{ink}" stroke-width="0.5"/><circle cx="3.5" cy="3" r="0.5" fill="{ink}"/></pattern>',
        'waves': f'<pattern id="P{{f}}waves" width="12" height="4" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><path d="M0 2Q3 0 6 2T12 2" stroke="{ink}" stroke-width="{sw}" fill="none"/></pattern>',
        'cross': f'<pattern id="P{{f}}cross" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><path d="M0 0L6 6M6 0L0 6" stroke="{ink}" stroke-width="0.45" fill="none"/></pattern>',
        'lobules': f'<pattern id="P{{f}}lobules" width="14" height="12" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><circle cx="4" cy="4" r="3.6" fill="none" stroke="{ink}" stroke-width="{sw}"/><circle cx="11" cy="9" r="3.6" fill="none" stroke="{ink}" stroke-width="{sw}"/><circle cx="11" cy="2" r="1.6" fill="none" stroke="{ink}" stroke-width="0.5"/></pattern>',
        'diag': f'<pattern id="P{{f}}diag" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><path d="M0 4L4 0" stroke="{ink}" stroke-width="0.5"/></pattern>',
        'fibres': f'<pattern id="P{{f}}fibres" width="20" height="3" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><path d="M0 1.5H14M16 1.5H20" stroke="{ink}" stroke-width="0.55"/></pattern>',
        'dash': f'<pattern id="P{{f}}dash" width="6" height="2.5" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><path d="M0 1.2H3" stroke="{ink}" stroke-width="0.6"/></pattern>',
        'lines': f'<pattern id="P{{f}}lines" width="8" height="1.6" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><path d="M0 0.8H8" stroke="{ink}" stroke-width="0.35"/></pattern>',
        'folds': f'<pattern id="P{{f}}folds" width="10" height="8" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><path d="M0 4C1.5 0 3.5 0 5 4S8.5 8 10 4" stroke="{ink}" stroke-width="0.55" fill="none"/></pattern>',
        'air': f'<pattern id="P{{f}}air" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><circle cx="2" cy="2" r="0.45" fill="{ink}"/><circle cx="6.5" cy="6.5" r="0.45" fill="{ink}"/></pattern>',
        'stipple': f'<pattern id="P{{f}}stipple" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="{{m}}"><circle cx="1" cy="1" r="0.55" fill="{ink}"/><circle cx="3.5" cy="3.2" r="0.45" fill="{ink}"/><circle cx="2" cy="4.3" r="0.35" fill="{ink}"/></pattern>',
    }
    mats = {'L': f'matrix({C:.4f},{S:.4f},0,1,0,0)', 'R': f'matrix({-C:.4f},{S:.4f},0,1,0,0)', 'T': f'matrix({C:.4f},{S:.4f},{-C:.4f},{S:.4f},0,0)'}
    return ''.join(t.replace('{f}', f).replace('{m}', m) for f, m in mats.items() for t in d.values())

def slab(x0, y0, x1, y1, z0, z1, o, pat, ink, fill, top_pattern=True, sides=True, sw=1, accent=None):
    stroke = accent or ink
    top = [P(x0, y0, z1, o), P(x1, y0, z1, o), P(x1, y1, z1, o), P(x0, y1, z1, o)]
    left = [P(x0, y1, z1, o), P(x1, y1, z1, o), P(x1, y1, z0, o), P(x0, y1, z0, o)]   # face y=y1
    right = [P(x1, y0, z1, o), P(x1, y1, z1, o), P(x1, y1, z0, o), P(x1, y0, z0, o)]  # face x=x1
    out = []
    for face, key in ((left, 'L'), (right, 'R')):
        if not sides: break
        out.append(f'<polygon points="{pts(face)}" fill="{fill}"/>')
        out.append(f'<polygon points="{pts(face)}" fill="url(#P{key}{pat})" opacity="0.85"/>')
        out.append(f'<polygon points="{pts(face)}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>')
    out.append(f'<polygon points="{pts(top)}" fill="{fill}"/>')
    if top_pattern:
        out.append(f'<polygon points="{pts(top)}" fill="url(#PT{pat})" opacity="0.6"/>')
    out.append(f'<polygon points="{pts(top)}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>')
    return ''.join(out)

FONT = "font-family='JetBrains Mono, ui-monospace, monospace'"

def text(x, y, s, fill, size=10, anchor='start', weight=400, ls=1.2):
    return f"<text x='{x:.1f}' y='{y:.1f}' {FONT} font-size='{size}' fill='{fill}' text-anchor='{anchor}' font-weight='{weight}' letter-spacing='{ls}'>{s}</text>"

def svg(w, h, bg, body, ink, faint):
    return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {w} {h}' width='{w}' height='{h}'><defs>{patterns(ink, faint)}</defs><rect width='{w}' height='{h}' fill='{bg}'/>{body}</svg>"

W = D = 150
TOP = 110  # room above the drawing for the title

def stack_geometry(scale, gap):
    """(z0, z1) per layer, top layer first, with z=0 at the bottom of the stack."""
    out, z = [], sum(t * scale for _, t, _ in LAYERS) + gap * (len(LAYERS) - 1)
    for _, t, _ in LAYERS:
        out.append((z - t * scale, z)); z -= t * scale + gap
    return out

def exploded(bg, ink, faint, fill, accent=None, hi=None, needle=False, numbered=False, title=''):
    scale, gap = 2.0, 26
    geo = stack_geometry(scale, gap)
    zt = geo[0][1]
    o = (330, TOP + zt + (40 if needle else 0))
    h = int(o[1] + (W + D) * S + 50)
    body = []
    for (x, y) in ((0, 0), (W, 0), (0, D), (W, D)):
        a, b = P(x, y, geo[1][1], o), P(x, y, geo[-1][1], o)
        body.append(f"<line x1='{a[0]:.1f}' y1='{a[1]:.1f}' x2='{b[0]:.1f}' y2='{b[1]:.1f}' stroke='{faint}' stroke-dasharray='2 4' stroke-width='0.8'/>")
    nx, ny = W * 0.45, D * 0.45
    for i in reversed(range(len(LAYERS))):
        label, t, pat = LAYERS[i]; z0, z1 = geo[i]
        acc = accent if hi == i else None
        body.append(faded(i, z0, z1, o, pat, ink, fill) if i in FADE else slab(0, 0, W, D, z0, z1, o, pat, ink, fill, accent=acc, sw=1.5 if acc else 1))
        if needle:
            above = z1 + (gap if i else 70)
            a = P(nx, ny, above, o); b = P(nx, ny, z1, o)
            body.append(f"<line x1='{a[0]:.1f}' y1='{a[1]:.1f}' x2='{b[0]:.1f}' y2='{b[1]:.1f}' stroke='{accent}' stroke-width='1.6'/>")
            body.append(f"<ellipse cx='{b[0]:.1f}' cy='{b[1]:.1f}' rx='6' ry='3.4' fill='none' stroke='{accent}' stroke-width='1'/>")
    if needle:
        # The needle seen through the stack (x-ray): dashed through the layers, its tip in the
        # highlighted layer.
        tip_z = (geo[hi][0] + geo[hi][1]) / 2
        a = P(nx, ny, geo[0][1], o); b = P(nx, ny, tip_z, o)
        body.append(f"<line x1='{a[0]:.1f}' y1='{a[1]:.1f}' x2='{b[0]:.1f}' y2='{b[1]:.1f}' stroke='{accent}' stroke-width='1.3' stroke-dasharray='4 3'/>")
        for z0, z1 in geo[: hi + 1]:
            c = P(nx, ny, min(z1, geo[0][1]), o)
            body.append(f"<ellipse cx='{c[0]:.1f}' cy='{c[1]:.1f}' rx='6' ry='3.4' fill='none' stroke='{accent}' stroke-width='0.9' stroke-dasharray='2 2'/>")
        body.append(f"<circle cx='{b[0]:.1f}' cy='{b[1]:.1f}' r='3' fill='{accent}'/>")
        body.append(text(b[0] - 12, b[1] + 4, 'TIP', accent, 9, 'end'))
    lx = 650
    for i, ((label, t, pat), (z0, z1)) in enumerate(zip(LAYERS, geo)):
        acc = accent if hi == i else None
        anchor = P(W, D * 0.55, (z0 + z1) / 2, o)
        body.append(f"<circle cx='{anchor[0]:.1f}' cy='{anchor[1]:.1f}' r='2.2' fill='{acc or ink}'/>")
        body.append(f"<line x1='{anchor[0]:.1f}' y1='{anchor[1]:.1f}' x2='{lx-14}' y2='{anchor[1]:.1f}' stroke='{faint}' stroke-width='0.8'/>")
        if i == 0:
            pass
        elif numbered:
            body.append(f"<circle cx='{lx}' cy='{anchor[1]:.1f}' r='9' fill='none' stroke='{acc or ink}' stroke-width='1'/>" + text(lx + (0.6 if i >= 10 else 0), anchor[1] + 3.1, f'{i}', acc or ink, 9 if i < 10 else 7.5, 'middle', ls=0 if i >= 10 else 1.2))
        else:
            body.append(text(lx - 6, anchor[1] + 3.3, f'{i+1:02d}', acc or faint, 9))
        body.append(text(lx + 20, anchor[1] + 0.5, label.upper(), acc or ink, 10))
        body.append(text(lx + 20, anchor[1] + 13, MM[i], faint, 8))
    body.append(text(40, 50, title, ink, 14, weight=500, ls=2.5))
    body.append(text(40, 70, SUBTITLE, faint, 8.5))
    if needle:
        tip = P(nx, ny, geo[0][1] + 70, o)
        body.append(text(tip[0] - 12, tip[1] - 6, 'NEEDLE', accent, 9, 'end'))
    return svg(880, h, bg, ''.join(body), ink, faint)


# Scalp to brain. Drawn thickness = max(4, 5 x typical mm), so the thinnest membranes stay visible.
SCALP = [  # name, typical adult thickness in mm (rough), pattern
    ('Air', None, 'air'),
    ('Skin', 3, 'brick'),
    ('Connective tissue', 4, 'lobules'),
    ('Galea aponeurotica', 1, 'fibres'),
    ('Loose areolar tissue', 1.5, 'cells'),
    ('Pericranium', 0.5, 'dash'),
    ('Cranial bone', 7, 'stipple'),
    ('Dura mater', 1, 'cross'),
    ('Arachnoid mater', 0.2, 'diag'),
    ('Subarachnoid space', 2, 'waves'),
    ('Pia mater', 0.1, 'lines'),
    ('Brain tissue', None, 'folds'),
]
LAYERS = [(n, max(4, mm * 5) if mm else 45, p) for n, mm, p in SCALP]
MM = [f'≈ {mm:g} mm' if mm else ('continues above' if n == 'Air' else 'continues below') for n, mm, _ in SCALP]
SUBTITLE = 'ELEVEN TISSUE LAYERS · THICKNESS ILLUSTRATIVE, NOT TO SCALE'
GROUPS = [('SCALP', 1, 5), ('SKULL', 6, 6), ('MENINGES', 7, 10), ('BRAIN', 11, 11)]

def with_groups(svgtext, ink, faint):
    geo = stack_geometry(2.0, 26)
    o = (330, TOP + geo[0][1])
    out = []
    bx = P(0, D, 0, o)[0] - 34
    for name, a, b in GROUPS:
        y0 = P(0, D, geo[a][1], o)[1]; y1 = P(0, D, geo[b][0], o)[1]
        out.append(f"<path d='M{bx+8} {y0:.1f}H{bx}V{y1:.1f}H{bx+8}' fill='none' stroke='{faint}' stroke-width='1'/>")
        ym = (y0 + y1) / 2
        out.append(f"<g transform='rotate(-90 {bx-12} {ym:.1f})'>" + text(bx - 12, ym, name, ink, 10, 'middle', ls=2.5) + "</g>")
    return svgtext.replace('</svg>', ''.join(out) + '</svg>')


FADE = {0: 'up', len(LAYERS) - 1: 'down'}

def faded(i, z0, z1, o, pat, ink, fill):
    """A layer with no edge at one end: its sides fade out along their height (in each face's own
    coordinates, so the fade follows z), and the faded end has no face. Air fades upward and has
    no top; brain fades downward and keeps its top."""
    up = FADE[i] == 'up'
    v0, v1 = -z1, -z0  # face-local v of the top and bottom edges
    lo, hi = ('0', '1') if up else ('1', '0')
    faces = {
        'L': (f'matrix({C:.4f},{S:.4f},0,1,{o[0] - D * C:.2f},{o[1] + D * S:.2f})',
              [P(0, D, z1, o), P(W, D, z1, o), P(W, D, z0, o), P(0, D, z0, o)]),
        'R': (f'matrix({-C:.4f},{S:.4f},0,1,{o[0] + W * C:.2f},{o[1] + W * S:.2f})',
              [P(W, 0, z1, o), P(W, D, z1, o), P(W, D, z0, o), P(W, 0, z0, o)]),
    }
    out = []
    for key, (m, face) in faces.items():
        g, k = f'g{i}{key}', f'm{i}{key}'
        out.append(f"<defs><linearGradient id='{g}' gradientUnits='userSpaceOnUse' gradientTransform='{m}' x1='0' y1='{v0:.1f}' x2='0' y2='{v1:.1f}'>"
                   f"<stop offset='0' stop-color='#fff' stop-opacity='{lo}'/><stop offset='1' stop-color='#fff' stop-opacity='{hi}'/></linearGradient>"
                   f"<mask id='{k}' maskUnits='userSpaceOnUse' x='0' y='0' width='2000' height='3000'><rect width='2000' height='3000' fill='url(#{g})'/></mask></defs>")
        # Air is see-through: no fill, so the skin shows beneath it.
        out.append(f"<g mask='url(#{k})'>" + ('' if up else f"<polygon points='{pts(face)}' fill='{fill}'/>")
                   + f"<polygon points='{pts(face)}' fill='url(#P{key}{pat})' opacity='0.85'/>"
                   f"<polygon points='{pts(face)}' fill='none' stroke='{ink}' stroke-width='1' stroke-linejoin='round'/></g>")
    if not up:
        top = [P(0, 0, z1, o), P(W, 0, z1, o), P(W, D, z1, o), P(0, D, z1, o)]
        out.append(f"<polygon points='{pts(top)}' fill='{fill}'/><polygon points='{pts(top)}' fill='url(#PT{pat})' opacity='0.6'/>"
                   f"<polygon points='{pts(top)}' fill='none' stroke='{ink}' stroke-width='1' stroke-linejoin='round'/>")
    return ''.join(out)

ink, faint = '#cfdde3', '#5f7884'
out = Path(__file__).with_name('tissue-layers.svg')
out.write_text(with_groups(exploded('#0b1016', ink, faint, '#0b1016', numbered=True, title='SCALP TO BRAIN'), ink, faint))
