"""从真实保存帧计算RDF与时序。归一化按有限N全盒密度，非GROMACS局域密度选项。"""
import argparse,csv,json
from pathlib import Path
import numpy as np


def rdf(xyz, labels, box, edges):
    """AA/BB只数i<j；AB也只数一次，用N_A*N_B归一化。"""
    xyz=np.asarray(xyz);labels=np.asarray(labels);edges=np.asarray(edges)
    if xyz.ndim!=3 or not len(xyz) or edges[0]<0 or edges[-1]>box/2 or np.any(np.diff(edges)<=0):
        raise ValueError('需要非空[frame,atom,3]坐标、有序非负bins，r_max<=L/2。')
    if xyz.shape[1]!=len(labels) or not np.isin(labels,[0,1]).all():raise ValueError('粒子标签须为0或1，且与坐标一致。')
    i,j=np.triu_indices(len(labels),1)
    masks={'AA':(labels[i]==0)&(labels[j]==0),'AB':labels[i]!=labels[j],'BB':(labels[i]==1)&(labels[j]==1)}
    counts={key:np.zeros(len(edges)-1,dtype=float) for key in masks}
    for frame in xyz:
        delta=frame[i]-frame[j];delta-=box*np.rint(delta/box)
        dist=np.linalg.norm(delta,axis=1)
        for key,mask in masks.items():counts[key]+=np.histogram(dist[mask],edges)[0]
    na=int((labels==0).sum());nb=len(labels)-na
    pair_counts={'AA':na*(na-1)/2,'AB':na*nb,'BB':nb*(nb-1)/2}
    shell=4*np.pi/3*(edges[1:]**3-edges[:-1]**3)
    if min(pair_counts.values())<=0:raise ValueError('每类至少两个粒子。')
    return {key:counts[key]/(len(xyz)*pair_counts[key]*shell/box**3) for key in counts}


def analyze(folder):
    folder=Path(folder);meta=json.loads((folder/'metadata.json').read_text())
    xyz=np.load(folder/'positions.npy');labels=np.load(folder/'labels.npy')
    with (folder/'state.csv').open() as f:rows=list(csv.DictReader(f))
    keys=['time_ps','temperature_K','potential_energy_kJ_mol','kinetic_energy_kJ_mol','total_energy_kJ_mol','unlike_fraction']
    series={key:[float(r[key]) for r in rows] for key in keys}
    times=np.asarray(series['time_ps']);edges=np.linspace(0,meta['box_nm']/2,55)
    windows={}
    duration=meta['duration_ps']
    for name,(start,end) in {'early':(0,.2*duration),'late':(.8*duration,duration)}.items():
        mask=(times>=start)&(times<=end)
        curves=rdf(xyz[mask],labels,meta['box_nm'],edges)
        windows[name]={'start_ps':start,'end_ps':end,'frames':int(mask.sum()),**{k:v.tolist() for k,v in curves.items()}}
    late=times>=.8*duration
    summary={'initial_unlike_fraction':series['unlike_fraction'][0],'final_unlike_fraction':series['unlike_fraction'][-1],
             'late_mean_unlike_fraction':float(np.mean(np.array(series['unlike_fraction'])[late])),
             'late_mean_temperature_K':float(np.mean(np.array(series['temperature_K'])[late]))}
    result={'schema_version':1,'case_id':folder.name,'series':series,'rdf':{'r_nm':((edges[:-1]+edges[1:])/2).tolist(),
            'bin_edges_nm':edges.tolist(),'normalization':'finite-N global-density','windows':windows},'summary':summary}
    (folder/'analysis.json').write_text(json.dumps(result,indent=2,allow_nan=False)+'\n')
    return meta,summary


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('folders',nargs='+',type=Path);p.add_argument('--manifest',type=Path)
    args=p.parse_args();cases=[]
    for folder in args.folders:
        meta,summary=analyze(folder);print(folder.name,summary)
        if args.manifest:
            rel=folder.resolve().relative_to(args.manifest.parent.resolve()).as_posix()
            entry={key:meta[key] for key in ['id','cross','temperature_K','seed','box_nm','particle_count','frame_count','duration_ps']}
            entry.update(label='Same interaction / 相同相互作用' if meta['cross']==1 else 'Weak unlike interaction / 较弱异类作用',
                         trajectory=f'{rel}/trajectory.json',analysis=f'{rel}/analysis.json',pdb=f'{rel}/system.pdb',dcd=f'{rel}/traj.dcd',
                         state_csv=f'{rel}/state.csv',metadata=f'{rel}/metadata.json')
            cases.append(entry)
    if args.manifest:args.manifest.write_text(json.dumps({'schema_version':1,'cases':cases},ensure_ascii=False,indent=2)+'\n')
if __name__=='__main__':main()
