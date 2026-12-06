"""Extract publisher values without modifying the workbook; build explicit teaching data."""
from pathlib import Path
import json, zipfile, xml.etree.ElementTree as ET, hashlib
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data'
NS = {'s': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}

def write(name, obj):
    DATA.mkdir(exist_ok=True)
    (DATA / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding='utf-8')

def read_sheet(z, name):
    tree = ET.fromstring(z.read(name))
    cells = {}
    for c in tree.findall('.//s:c', NS):
        v = c.find('s:v', NS)
        if v is not None and c.get('t') != 's':
            cells[c.get('r')] = float(v.text)
    return cells

def main():
    src = ROOT / 'references/glassy-source-fig1.xlsx'
    with zipfile.ZipFile(src) as z:
        cells = read_sheet(z, 'xl/worksheets/sheet1.xml')
        curves = []
        for concentration, xcol, ycol in [(5,'A','B'),(5.5,'C','D'),(6,'E','F'),(6.5,'G','H')]:
            points = [{'strain': cells[f'{xcol}{r}'], 'stress_MPa': cells[f'{ycol}{r}'], 'source_row': r}
                      for r in range(3,491) if f'{xcol}{r}' in cells and f'{ycol}{r}' in cells]
            curves.append({'concentration_M': concentration, 'source_columns': [xcol,ycol], 'points': points})
        props = read_sheet(z, 'xl/worksheets/sheet2.xml')
        properties = [dict(zip(['concentration_M','modulus_MPa','modulus_sd','hydrogel_modulus_MPa','hydrogel_modulus_sd','yield_MPa','yield_sd'],
                              [props[f'{c}{r}'] for c in 'ABCDEFG'])) for r in range(3,8)]
    write('glassy.json', {'kind':'publisher_source_data', 'doi':'10.1038/s41586-024-07564-0',
          'source':'references/glassy-source-fig1.xlsx', 'sha256':hashlib.sha256(src.read_bytes()).hexdigest(),
          'sheets':['Fig. 1b','Fig. 1c'], 'policy':'Preserve row order and negative values; omit only empty XY pairs. Error columns are STDEV; replicate count not inferred.',
          'curves':curves, 'properties':properties})
    rng = np.random.default_rng(404)
    write('teaching.json', {'kind':'synthetic_teaching_data','seed':404,
        'groups':{name:np.round(rng.normal(mu,sd,12),3).tolist() for name,mu,sd in [('A',20,2),('B',26,3),('C',31,4)]},
        'scatter':{'x':np.linspace(-2,1.5,32).tolist(), 'y':(1.7*np.linspace(-2,1.5,32)+.45+rng.normal(0,.3,32)).tolist()},
        'heatmap':{'rows':['Fe','Co','Ni','Cu'],'columns':['Co','Ni','Cu','Pd','Pt'],
                   'values':np.round(rng.uniform(.05,1.1,(4,5)),2).tolist()},
        'energy':{'states':['*','*OH','*O','*OOH','O2'],'A':[0,1.3,2.9,3.8,4.92],'B':[0,.8,2.7,4.2,4.92]}})
    # Atom-map IDs are stable identities, not RDKit's transient atom indices.
    cases = [
      {'id':'ethyl-acetate','name':'Ethyl acetate','smiles':'[CH3:1][C:2](=[O:3])[O:4][CH2:5][CH3:6]',
       'groups':[{'label':'a','atom_maps':[1],'ppm':2.04,'nH':3,'multiplicity':'s','J_Hz':0},
                 {'label':'b','atom_maps':[5],'ppm':4.12,'nH':2,'multiplicity':'q','J_Hz':7.1},
                 {'label':'c','atom_maps':[6],'ppm':1.26,'nH':3,'multiplicity':'t','J_Hz':7.1}],
       'reference':'https://www.chemguide.co.uk/analysis/nmr/highres.html'},
      {'id':'ethanol','name':'Ethanol','smiles':'[CH3:1][CH2:2][OH:3]',
       'groups':[{'label':'a','atom_maps':[1],'ppm':1.20,'nH':3,'multiplicity':'t','J_Hz':7.0},
                 {'label':'b','atom_maps':[2],'ppm':3.65,'nH':2,'multiplicity':'q','J_Hz':7.0},
                 {'label':'c','atom_maps':[3],'ppm':2.60,'nH':1,'multiplicity':'s','J_Hz':0}],
       'reference':'https://www.chemguide.co.uk/analysis/nmr/highres.html', 'note':'OH position and coupling depend on exchange and conditions; this exercise assumes a singlet at 2.60 ppm.'},
      {'id':'acetone','name':'Acetone','smiles':'[CH3:1][C:2](=[O:3])[CH3:4]',
       'groups':[{'label':'a','atom_maps':[1,4],'ppm':2.17,'nH':6,'multiplicity':'s','J_Hz':0}],
       'reference':'https://www.chem.purdue.edu/jmol/nmr/acetone.html'}]
    for c in cases:
        c.update(kind='synthetic_first_order_teaching_spectrum', frequency_MHz=400, nucleus='1H',
                 conditions='Illustrative solution spectrum; no experimentally acquired solvent/temperature metadata',
                 assignment_status='provided_teaching_mapping_not_automatically_inferred', linewidth_ppm=.006)
    write('nmr.json', cases)
    print('Extracted curve lengths:', [len(c['points']) for c in curves])

if __name__ == '__main__': main()
