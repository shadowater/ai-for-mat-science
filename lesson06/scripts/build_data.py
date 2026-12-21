"""重建课堂离线数据：python3 lesson06/scripts/build_data.py。"""
import json
from pathlib import Path
from physics import A, ECC, MU, MASS, DAY, PERIOD, OBSERVED_PERIOD_DAYS, integrate, minimize_pair
ROOT=Path(__file__).resolve().parents[1]

def build():
    data={'description':'固定太阳、平面两体模型；SI单位。参考轨道解Kepler方程。',
          'constants':{'a_m':A,'eccentricity':ECC,'mu_m3_s2':MU,'mercury_mass_kg':MASS,
                       'reference_period_days':PERIOD/DAY,'observed_period_days':OBSERVED_PERIOD_DAYS},
          'source':'https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html',
          'runs':[integrate(method,h) for method in ('euler','verlet') for h in (1.0,0.25)],
          'minimization':minimize_pair()}
    (ROOT/'data').mkdir(exist_ok=True)
    (ROOT/'data/orbit_reference.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    print('已生成 data/orbit_reference.json')
    for r in data['runs']:
        print(f"{r['method']:7s} h={r['step_days']:4g} d; 首次返回={r['first_return_days']}; 最大相对能量误差={r['max_relative_energy_error']:.5g}")
if __name__=='__main__':build()
