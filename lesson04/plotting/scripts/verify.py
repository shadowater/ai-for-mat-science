"""Check source extraction, molecular mappings, spectral areas and delivered files."""
import ast, copy, hashlib, importlib.metadata, json, tempfile, zipfile
from pathlib import Path
import numpy as np
from common import ROOT, load
from prepare_data import read_sheet
from plot_nmr import validate, spectrum, read_spectrum, render

def main():
    d=load('glassy.json');src=ROOT/d['source']
    assert hashlib.sha256(src.read_bytes()).hexdigest()==d['sha256']
    count=0
    with zipfile.ZipFile(src) as z:
        cells=read_sheet(z,'xl/worksheets/sheet1.xml')
        for c in d['curves']:
            xcol,ycol=c['source_columns']
            for p in c['points']:
                r=p['source_row'];assert cells[f'{xcol}{r}']==p['strain'];assert cells[f'{ycol}{r}']==p['stress_MPa'];count+=1
        cells=read_sheet(z,'xl/worksheets/sheet2.xml')
        keys=['concentration_M','modulus_MPa','modulus_sd','hydrogel_modulus_MPa','hydrogel_modulus_sd','yield_MPa','yield_sd']
        for r,p in enumerate(d['properties'],3):
            for col,key in zip('ABCDEFG',keys):assert cells[f'{col}{r}']==p[key]
    assert [len(c['points']) for c in d['curves']]==[488,381,326,134]
    assert np.isclose(d['curves'][0]['points'][0]['stress_MPa'],-.00401)
    nmr=[]
    for case in load('nmr.json'):
        validate(case);x,y,parts=spectrum(case)
        areas=[float(np.trapezoid(part,x)) for part in parts]
        assert np.allclose(areas,[g['nH'] for g in case['groups']],rtol=.003)
        bad=copy.deepcopy(case);bad['groups'][0]['atom_maps']=[99]
        try:validate(bad)
        except ValueError:pass
        else:raise AssertionError('Invalid atom map was accepted')
        nmr.append({'id':case['id'],'integrated_areas':areas,'expected_nH':[g['nH'] for g in case['groups']]})
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)/'spectrum.csv';case=load('nmr.json')[0];x,y,_=spectrum(case)
        np.savetxt(p,np.c_[x[::-1],y[::-1]],delimiter=',',header='ppm,intensity',comments='')
        xx,yy=read_spectrum(p);assert np.array_equal(xx,x[::-1]);assert np.array_equal(yy,y[::-1])
        render(case,Path(tmp)/'out',p)
        p.write_text('ppm,intensity\n1,2\n1,3\n2,4\n')
        try:read_spectrum(p)
        except ValueError:pass
        else:raise AssertionError('Nonmonotonic ppm accepted')
    # 实测核磁单独核对，不用模拟谱积分来证明实验数据正确。
    from prepare_experimental_nmr import load_measurements, REF
    experimental=load('nmr_experimental.json');measured=load_measurements()
    assert experimental['kind']=='experimental' and experimental['point_count']==65536
    assert np.array_equal(np.column_stack((experimental['ppm'],experimental['intensity'])),measured)
    assert np.array_equal(np.loadtxt(ROOT/'data/ethyl-acetate-experimental.csv',delimiter=',',skiprows=1),measured)
    assert measured[:,1].min()<0  # 保留原处理谱的负值。
    assert [(g['label'],g['ppm'],g['nH']) for g in experimental['groups']]==[('a',2.07,3),('b',4.13,2),('c',1.24,3)]
    for name,digest in experimental['source_sha256'].items():
        assert hashlib.sha256((REF/name).read_bytes()).hexdigest()==digest
    hashes=json.loads((ROOT/'references/manifest.json').read_text(encoding='utf8'))
    for r in hashes:
        p=ROOT/'references'/r['file'];assert hashlib.sha256(p.read_bytes()).hexdigest()==r['sha256']
    for p in (ROOT/'scripts').glob('*.py'):ast.parse(p.read_text(encoding='utf8'))
    names=['01_stress_strain','02_errorbar','03_scatter_fit','04_group_statistics','05_heatmap','06_stacked_spectra','07_free_energy','08_seaborn','ethyl-acetate_nmr','ethanol_nmr','acetone_nmr']
    gallery=load('seaborn_gallery.json')
    assert len(gallery)==6 and len({x['id'] for x in gallery})==6
    for item in gallery:
        assert item['kind']=='synthetic_teaching_data'
        assert (ROOT/item['image']).is_file() and item['code'].startswith('sns.')
        assert hashlib.sha256((ROOT/item['image']).read_bytes()).hexdigest()==item['image_sha256']
    names += ['ethyl-acetate-experimental_nmr']
    names += ['seaborn_'+item['id'] for item in gallery]
    for name in names:
        for ext in ['png','svg','pdf']:assert (ROOT/'assets'/f'{name}.{ext}').stat().st_size>100
    report={'status':'passed','source_curve_points_compared':count,'property_values_compared':35,'nmr':nmr,
            'imported_csv_roundtrip':True,'invalid_map_rejected':True,'nonmonotonic_ppm_rejected':True,'reference_hashes':len(hashes),
            'experimental_nmr_points_compared':len(measured),'experimental_nmr_source_hashes':len(experimental['source_sha256']),'seaborn_examples':len(gallery),'origin':'syntax only; no installed Origin session tested'}
    v=ROOT/'verification';v.mkdir(exist_ok=True);(v/'data-and-scripts.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    (v/'environment.txt').write_text('\n'.join(f'{n}=={importlib.metadata.version(n)}' for n in ['numpy','matplotlib','pillow','rdkit','pandas','seaborn']),encoding='utf8')
    print(json.dumps(report,indent=2))

if __name__=='__main__':main()
