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

def save(fig, name, out=None):
    out = Path(out) if out else ROOT/'outputs'
    out.mkdir(parents=True, exist_ok=True)
    for ext in ['png','svg','pdf']:
        fig.savefig(out/f'{name}.{ext}', bbox_inches='tight', facecolor='white')
    plt.close(fig)
