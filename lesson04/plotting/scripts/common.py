from pathlib import Path
import json
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
COLORS = ['#009E73','#0072B2','#56B4E9','#D55E00']

def load(name):
    return json.loads((ROOT/'data'/name).read_text(encoding='utf8'))

def style():
    plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'axes.labelsize':11,
      'axes.spines.top':False,'axes.spines.right':False,'axes.linewidth':.8,
      'lines.linewidth':1.5,'xtick.direction':'out','ytick.direction':'out',
      'legend.frameon':False,'savefig.dpi':300,'svg.fonttype':'none','pdf.fonttype':42})

def save(fig, name, out=None, tight=True):
    out = Path(out) if out else ROOT/'outputs'
    out.mkdir(parents=True, exist_ok=True)
    kw = {'bbox_inches': 'tight', 'facecolor': 'white'} if tight else {'facecolor': fig.get_facecolor()}
    for ext in ['png','svg','pdf']:
        target = out/f'{name}.{ext}'
        fig.savefig(target, **kw)
        if ext == 'svg':
            lines = [line.rstrip() for line in target.read_text(encoding='utf8').splitlines()]
            target.write_text('\n'.join(lines) + '\n', encoding='utf8')
    plt.close(fig)
