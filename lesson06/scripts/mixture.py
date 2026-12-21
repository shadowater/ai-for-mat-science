"""真实 OpenMM 二元 LJ 对照；默认输出到 lesson06/outputs，不会覆盖已有结果。"""
import argparse
import csv
import hashlib
import json
import math
import platform
from pathlib import Path

import numpy as np
import openmm as mm
from openmm import app, unit

ROOT = Path(__file__).resolve().parents[1]
BOX = 2.16  # nm，截断 0.85 nm 小于半盒长 1.08 nm
N = 216


def dump(path, value, compact=False):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=None if compact else 2, allow_nan=False)+'\n')


def unlike_fraction(xyz, labels, box=BOX, cutoff=0.50):
    delta = xyz[:, None, :] - xyz[None, :, :]
    delta -= box*np.rint(delta/box)
    i,j = np.triu_indices(len(labels), 1)
    nearby = np.sum(delta[i,j]**2,axis=1) < cutoff**2
    if not nearby.any():
        return 0.0
    return float(np.mean(labels[i[nearby]] != labels[j[nearby]]))


def run(cross=1.0, temperature=300., seed=42, steps=10000, dt_fs=5., interval=100,
        output=ROOT/'outputs', overwrite=False):
    """一个球是一个无键粒子。PDB 的 C 元素字段仅供显示，不定义碳原子力场。"""
    if not (math.isfinite(cross) and 0<cross<=1 and math.isfinite(temperature) and 0<temperature<10000
            and math.isfinite(dt_fs) and 0<dt_fs<=10 and 0<seed<2**31
            and steps>0 and interval>0):
        raise ValueError('需要0<cross<=1、0<T<10000 K、0<dt<=10 fs及正整数步数/间隔/种子。')
    if steps%interval:
        raise ValueError('为保证DCD等时间间隔，steps必须能被interval整除。')
    out = Path(output)/f'mix_{cross:g}_{temperature:g}K_{seed}'
    if out.exists() and any(out.iterdir()) and not overwrite:
        raise FileExistsError(f'{out} 已存在；换 --output 或显式使用 --overwrite。')
    out.mkdir(parents=True,exist_ok=True)
    labels=np.random.default_rng(seed).permutation(np.arange(N)%2)
    xyz=(np.indices((6,6,6)).reshape(3,-1).T+0.5)*0.36
    vectors=tuple(mm.Vec3(*row) for row in np.eye(3)*BOX)*unit.nanometer
    system=mm.System();system.setDefaultPeriodicBoxVectors(*vectors)
    top=app.Topology();top.setPeriodicBoxVectors(vectors);chain=top.addChain()
    # AA/BB epsilon=3 kJ/mol；AB 的整个 LJ 函数（包括排斥）乘 cross。
    force=mm.CustomNonbondedForce('12*(1-(1-cross)*abs(a1-a2))*(x*x-x); x=(0.34/r)^6')
    force.addGlobalParameter('cross',cross);force.addPerParticleParameter('a')
    force.setNonbondedMethod(force.CutoffPeriodic);force.setCutoffDistance(0.85)
    force.setUseSwitchingFunction(True);force.setSwitchingDistance(0.75)
    for a in labels:
        system.addParticle(30*unit.dalton);force.addParticle([float(a)])
        residue=top.addResidue(('AAA','BBB')[a],chain)
        top.addAtom(('A','B')[a],app.element.carbon,residue)
    system.addForce(force)
    dt_ps=dt_fs/1000
    integ=mm.LangevinMiddleIntegrator(temperature*unit.kelvin,2/unit.picosecond,dt_ps*unit.picosecond)
    integ.setRandomNumberSeed(seed)
    ctx=mm.Context(system,integ,mm.Platform.getPlatformByName('CPU'),{'Threads':'2'})
    ctx.setPositions(xyz*unit.nanometer);ctx.setVelocitiesToTemperature(temperature*unit.kelvin,seed)
    # 规则初态无严重重叠；不做额外预分相/最小化，保留两组相同混合起点。
    with (out/'system.pdb').open('w') as f:app.PDBFile.writeFile(top,xyz*unit.nanometer,f)
    sample_steps=list(range(0,steps+1,interval))
    positions=[];records=[]
    with (out/'traj.dcd').open('wb') as f:
        dcd=app.DCDFile(f,top,dt_ps*unit.picosecond,firstStep=0,interval=interval)
        previous=0
        for step in sample_steps:
            if step>previous:integ.step(step-previous)
            previous=step
            state=ctx.getState(getPositions=True,getEnergy=True)
            pos=state.getPositions(asNumpy=True).value_in_unit(unit.nanometer)%BOX
            potential=state.getPotentialEnergy().value_in_unit(unit.kilojoule_per_mole)
            kinetic=state.getKineticEnergy().value_in_unit(unit.kilojoule_per_mole)
            # 本例无约束，也未加CMMotionRemover；Langevin热浴允许COM运动，f=3N。
            temp=(2*state.getKineticEnergy()/(3*N*unit.MOLAR_GAS_CONSTANT_R)).value_in_unit(unit.kelvin)
            if not np.isfinite(pos).all() or not all(math.isfinite(x) for x in (potential,kinetic,temp)):
                raise RuntimeError('出现非有限坐标或能量；停止输出，不把无效轨迹当成成功结果。')
            positions.append(pos)
            records.append(dict(step=step,time_ps=step*dt_ps,temperature_K=temp,
                                potential_energy_kJ_mol=potential,kinetic_energy_kJ_mol=kinetic,
                                total_energy_kJ_mol=potential+kinetic,unlike_fraction=unlike_fraction(pos,labels)))
            dcd.writeModel(pos*unit.nanometer,periodicBoxVectors=vectors)
    with (out/'state.csv').open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(records[0]));writer.writeheader();writer.writerows(records)
    np.save(out/'positions.npy',np.asarray(positions))
    np.save(out/'labels.npy',labels)
    dump(out/'trajectory.json',dict(schema_version=1,source='OpenMM CPU',box_nm=BOX,labels=labels.tolist(),
                                   times_ps=[r['time_ps'] for r in records],positions_nm=np.round(positions,6).tolist()),True)
    metadata=dict(schema_version=1,id=out.name,cross=cross,temperature_K=temperature,seed=seed,
                  particle_count=N,composition={'AAA':108,'BBB':108},box_nm=BOX,mass_Da=30,
                  epsilon_same_kJ_mol=3,epsilon_cross_kJ_mol=3*cross,sigma_nm=.34,cutoff_nm=.85,switch_nm=.75,
                  integrator='LangevinMiddleIntegrator',friction_per_ps=2,dt_fs=dt_fs,steps=steps,
                  interval_steps=interval,frame_count=len(records),duration_ps=steps*dt_ps,ensemble='NVT',
                  degrees_of_freedom=3*N,remove_com=False,barostat=None,initial_state='mixed regular grid; no minimization or hidden equilibration',
                  software={'python':platform.python_version(),'openmm':mm.__version__,'numpy':np.__version__},
                  platform='CPU',threads=2,numerical_reproducibility='Seed fixed; exact coordinates may vary by platform/version/thread scheduling.')
    metadata['sha256']={name:hashlib.sha256((out/name).read_bytes()).hexdigest() for name in ['system.pdb','traj.dcd','state.csv','positions.npy','labels.npy','trajectory.json']}
    dump(out/'metadata.json',metadata)
    print(f'{out.name}: {len(records)} frames, {steps*dt_ps:g} ps, unlike {records[0]["unlike_fraction"]:.3f} -> {records[-1]["unlike_fraction"]:.3f}',flush=True)
    del ctx,integ
    return out


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--cross',type=float,nargs='+',default=[1,.2]);p.add_argument('--temperature',type=float,default=300)
    p.add_argument('--seed',type=int,default=42);p.add_argument('--steps',type=int,default=10000)
    p.add_argument('--dt-fs',type=float,default=5);p.add_argument('--interval',type=int,default=100)
    p.add_argument('--output',type=Path,default=ROOT/'outputs');p.add_argument('--overwrite',action='store_true')
    args=p.parse_args()
    if args.interval<=0 or args.steps<=0 or args.steps%args.interval:p.error('steps和interval须为正整数，且steps可被interval整除')
    for cross in args.cross:run(cross,args.temperature,args.seed,args.steps,args.dt_fs,args.interval,args.output,args.overwrite)
if __name__=='__main__':main()
