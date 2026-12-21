"""验证真实数据、轨迹互操作和RDF计数；不把实现校验当作材料模型验证。"""
import hashlib,json
from pathlib import Path
import numpy as np
import mdtraj as md
from analyze_mixture import rdf
ROOT=Path(__file__).resolve().parents[1]

def main():
    base=ROOT/'data/demixing';manifest=json.loads((base/'manifest.json').read_text())
    cases=[];first=[]
    for case in manifest['cases']:
        folder=(base/case['metadata']).parent
        meta=json.loads((folder/'metadata.json').read_text())
        for name,digest in meta['sha256'].items():
            assert hashlib.sha256((folder/name).read_bytes()).hexdigest()==digest,(folder,name)
        xyz=np.load(folder/'positions.npy');labels=np.load(folder/'labels.npy')
        t=md.load(str(folder/'traj.dcd'),top=str(folder/'system.pdb'))
        assert xyz.shape==(101,216,3) and np.isfinite(xyz).all()
        assert t.n_frames==101 and t.n_atoms==216 and t.topology.n_bonds==0
        assert np.allclose(t.xyz,xyz,atol=3e-7),np.max(abs(t.xyz-xyz))
        assert np.allclose(t.unitcell_lengths,meta['box_nm'],atol=1e-6)
        assert np.array_equal(np.bincount(labels),[108,108])
        assert [atom.residue.name for atom in t.topology.atoms]==[('AAA','BBB')[i] for i in labels]
        browser=json.loads((folder/'trajectory.json').read_text())
        assert np.allclose(browser['positions_nm'],xyz,atol=5.1e-7)
        assert np.array_equal(browser['labels'],labels)
        assert np.allclose(browser['times_ps'],np.arange(101)*.5)
        analysis=json.loads((folder/'analysis.json').read_text())
        for values in analysis['series'].values():assert len(values)==101 and np.isfinite(values).all()
        s=analysis['series']
        assert np.allclose(np.array(s['potential_energy_kJ_mol'])+s['kinetic_energy_kJ_mol'],s['total_energy_kJ_mol'])
        assert np.allclose(np.array(s['temperature_K'])*(.5*648*.00831446261815324),s['kinetic_energy_kJ_mol'])
        edges=np.array(analysis['rdf']['bin_edges_nm']);times=np.array(browser['times_ps'])
        for window in analysis['rdf']['windows'].values():
            mask=(times>=window['start_ps'])&(times<=window['end_ps'])
            assert mask.sum()==window['frames']==21
            actual=rdf(xyz[mask],labels,meta['box_nm'],edges)
            for pair,values in actual.items():assert np.allclose(values,window[pair])
        cases.append({'id':case['id'],'frames':t.n_frames,'atoms':t.n_atoms,'sha256':'passed','pdb_dcd_numpy_json':'passed','rdf_recomputed':'passed','summary':analysis['summary']})
        first.append((xyz[0],labels))
    assert np.array_equal(first[0][0],first[1][0]) and np.array_equal(first[0][1],first[1][1])
    # 手算例：每类两粒子，四个AB对均落在唯一壳层，AA/BB也各一个。
    xyz=np.array([[[0,0,0],[.1,0,0],[0,.1,0],[.1,.1,0]]])
    shell=4*np.pi/3*.5**3
    result=rdf(xyz,[0,0,1,1],1.,np.array([0,.5]))
    for values in result.values():assert np.allclose(values,[1/shell])
    # 跨边界的AB对实际相距0.1，而不是0.9。
    periodic=np.array([[[.05,0,0],[.45,.45,.45],[.95,0,0],[.65,.65,.65]]])
    ab=rdf(periodic,[0,0,1,1],1.,np.array([0,.15]))['AB'][0]
    assert np.isclose(ab,1/(4*(4*np.pi/3*.15**3)))
    # 均匀随机参考：足够多独立帧，有限N归一化后应接近1。
    rng=np.random.default_rng(2026)
    uniform=rdf(rng.random((300,100,3)),np.arange(100)%2,1.,np.linspace(.1,.5,9))
    deviation=max(float(np.max(abs(v-1))) for v in uniform.values())
    assert deviation<.035,deviation
    report={'cases':cases,'same_initial_state':'passed','hand_counted_pairs':'passed','periodic_minimum_image':'passed','uniform_reference_max_abs_error':deviation,'scope':'Implementation and file interoperability checks; not validation of a material force field.'}
    (ROOT/'verification/mixture.json').write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps(report,indent=2))
if __name__=='__main__':main()
