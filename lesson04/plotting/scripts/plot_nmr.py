"""Render provided assignments; this script does not infer chemical assignments."""
import argparse, io, json, math
import numpy as np
from rdkit import Chem
from rdkit.Chem import rdDepictor
from rdkit.Chem.Draw import rdMolDraw2D
from PIL import Image
from common import ROOT, COLORS, load, style, save, plt

def validate(case):
    if case['nucleus']!='1H':raise ValueError('This teaching renderer supports 1H only')
    if not np.isfinite(case['frequency_MHz']) or case['frequency_MHz']<=0:raise ValueError('Positive frequency required')
    if not np.isfinite(case['linewidth_ppm']) or case['linewidth_ppm']<=0:raise ValueError('Positive linewidth required')
    mol=Chem.MolFromSmiles(case['smiles'])
    if mol is None:raise ValueError('Invalid SMILES')
    maps={a.GetAtomMapNum():a.GetIdx() for a in mol.GetAtoms()}
    if 0 in maps or len(maps)!=mol.GetNumAtoms():raise ValueError('Unique nonzero atom maps required')
    labels=set();used=set()
    for g in case['groups']:
        if g['label'] in labels:raise ValueError('Duplicate label')
        labels.add(g['label'])
        if not set(g['atom_maps'])<=maps.keys():raise ValueError('Assignment references absent atom map')
        if used.intersection(g['atom_maps']):raise ValueError('Atom assigned twice in this simple-group schema')
        used.update(g['atom_maps'])
        if g['multiplicity'] not in ['s','d','t','q']:raise ValueError('Only first-order s/d/t/q supported')
        if not np.isfinite(g['J_Hz']) or g['J_Hz']<0:raise ValueError('Nonnegative coupling required')
        if not np.isfinite(g['ppm']) or not 0<g['ppm']<10:raise ValueError('ppm outside teaching range')
        if sum(mol.GetAtomWithIdx(maps[n]).GetTotalNumHs() for n in g['atom_maps'])!=g['nH']:raise ValueError('Proton count does not match mapped groups')
    return mol,maps

def spectrum(case):
    x=np.linspace(0,10,40001);y=np.zeros_like(x);parts=[]
    for g in case['groups']:
        n={'s':1,'d':2,'t':3,'q':4}[g['multiplicity']]
        weights=np.array([math.comb(n-1,j) for j in range(n)],float);weights/=weights.sum()
        centers=g['ppm']+(np.arange(n)-(n-1)/2)*g['J_Hz']/case['frequency_MHz']
        component=np.zeros_like(x);gamma=case['linewidth_ppm']/2
        for center,w in zip(centers,weights):component+=g['nH']*w*gamma/(np.pi*((x-center)**2+gamma**2))
        parts.append(component);y+=component
    return x,y,parts

def structure(case,out):
    mol,maps=validate(case);rdDepictor.Compute2DCoords(mol)
    idxs=[];colors={}
    for g in case['groups']:
        for n in g['atom_maps']:
            idx=maps[n];mol.GetAtomWithIdx(idx).SetProp('atomNote',g['label']);idxs.append(idx);colors[idx]=(0,0,0,0)
    for a in mol.GetAtoms():a.SetAtomMapNum(0)
    for ext,cls in [('svg',rdMolDraw2D.MolDraw2DSVG),('png',rdMolDraw2D.MolDraw2DCairo)]:
        draw=cls(650,260)
        opts=draw.drawOptions()
        opts.annotationFontScale=.9
        opts.singleColourBonds=True
        opts.fillHighlights=False
        draw.DrawMolecule(mol,highlightAtoms=idxs,highlightAtomColors=colors);draw.FinishDrawing()
        content=draw.GetDrawingText();p=out/f"{case['id']}_structure.{ext}"
        if ext=='svg':
            lines=[line.rstrip() for line in content.splitlines()]
            p.write_text('\n'.join(lines)+'\n',encoding='utf8')
        else:
            p.write_bytes(content)
    Chem.MolToMolFile(Chem.MolFromSmiles(case['smiles']),str(out/f"{case['id']}.mol"))
    return Image.open(out/f"{case['id']}_structure.png")

def read_spectrum(path):
    a=np.genfromtxt(path,delimiter=',',names=True,encoding='utf8')
    if a.dtype.names!=('ppm','intensity'):raise ValueError('Expected CSV header ppm,intensity')
    x=np.atleast_1d(a['ppm']);y=np.atleast_1d(a['intensity'])
    if len(x)<3 or not np.isfinite(x).all() or not np.isfinite(y).all():raise ValueError('Need >=3 finite data points')
    if not (np.all(np.diff(x)>0) or np.all(np.diff(x)<0)):raise ValueError('ppm must be strictly monotonic')
    if y.max()<=0:raise ValueError('Need positive signal; phase correction is outside this plotting script')
    return x,y

def render(case,out,spectrum_path=None):
    validate(case);out.mkdir(parents=True,exist_ok=True);image=structure(case,out)
    x,y,parts=spectrum(case)
    if spectrum_path:
        x,y=read_spectrum(spectrum_path)
        if any(not min(x)<=g['ppm']<=max(x) for g in case['groups']):raise ValueError('Assigned peak outside spectrum')
        parts=[y for g in case['groups']]
    np.savetxt(out/f"{case['id']}_spectrum.csv",np.c_[x,y],delimiter=',',header='ppm,intensity',comments='')
    fig=plt.figure(figsize=(9,5.5),layout='constrained');gs=fig.add_gridspec(2,2,height_ratios=[1,1.5])
    axmol=fig.add_subplot(gs[0,0]);axmol.imshow(image);axmol.axis('off')
    text=fig.add_subplot(gs[0,1]);text.axis('off')
    text.text(0,.95,case['name'],fontsize=16,weight='bold',va='top')
    description=(f"Imported spectrum | {case['frequency_MHz']} MHz\nProvided assignments; verify against experiment" if spectrum_path else 'Synthetic $^1$H NMR | 400 MHz\nProvided assignments; not measured data')
    text.text(0,.70,description,va='top',fontsize=10)
    for i,g in enumerate(case['groups']):
        text.text(0,.40-i*.16,f"{g['label']}: {g['ppm']:.2f} ppm, {g['multiplicity']}, {g['nH']}H",color=COLORS[i],fontsize=11)
    ax=fig.add_subplot(gs[1,:]);ax.plot(x,y,color='0.2',lw=.8)
    for i,(g,part) in enumerate(zip(case['groups'],parts)):
        region=np.abs(x-g['ppm'])<.12;ax.fill_between(x,0,part,where=region,color=COLORS[i],alpha=.5)
        if not region.any():raise ValueError('No samples around assigned peak')
        height=part[region].max()
        ax.annotate(g['label'],xy=(g['ppm'],height),xytext=(g['ppm'],height+y.max()*.13),ha='center',color=COLORS[i],weight='bold',arrowprops={'arrowstyle':'-','color':COLORS[i]})
    ax.set(xlim=(max(x),min(x)) if spectrum_path else (5,0),ylim=(min(y.min(),-y.max()*.03),y.max()*1.33),xlabel=r'Chemical shift, $\delta$ (ppm)',ylabel='Intensity (a.u.)',yticks=[])
    save(fig,case['id']+'_nmr',out)
    record=dict(case)
    if spectrum_path:
        import hashlib
        record.update(spectrum_source=str(spectrum_path),spectrum_sha256=hashlib.sha256(spectrum_path.read_bytes()).hexdigest(),kind='imported_spectrum_with_provided_assignments')
    (out/f"{case['id']}_assignments.json").write_text(json.dumps(record,ensure_ascii=False,indent=2),encoding='utf8')

if __name__=='__main__':
    Path=__import__('pathlib').Path
    p=argparse.ArgumentParser();p.add_argument('--case',default='all');p.add_argument('--out',type=Path,default=ROOT/'outputs');p.add_argument('--spectrum',type=Path);p.add_argument('--assignments',type=Path);args=p.parse_args();style()
    cases=json.loads(args.assignments.read_text(encoding='utf8')) if args.assignments else load('nmr.json')
    if isinstance(cases,dict):cases=[cases]
    selected=[c for c in cases if args.case in ['all',c['id']]]
    if not selected:p.error('Unknown case')
    if args.spectrum and len(selected)!=1:p.error('Imported CSV requires exactly one selected case')
    for case in selected:render(case,args.out,args.spectrum)
