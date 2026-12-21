"""核验物理不变量、收敛趋势和数量级；不依赖可视化界面。"""
import json, math
from pathlib import Path
from physics import *

def main():
    tests=[]
    def check(name,condition):
        if not condition: raise AssertionError(name)
        tests.append(name)
    check('Kepler period agrees with rounded observation within 0.01 d',abs(PERIOD/DAY-87.969)<.01)
    r,v=initial_state()
    check('Initial orbit energy equals -mu/(2a)',math.isclose(specific_energy(r,v),-MU/(2*A),rel_tol=1e-12))
    check('Kepler orbit returns to perihelion',math.dist(kepler(PERIOD),r)<1e-3)
    runs=[integrate(method,h,orbits=3,stride=1) for method in ('euler','verlet') for h in (1,.5)]
    check('Euler step halving reduces energy drift',runs[1]['max_relative_energy_error']<runs[0]['max_relative_energy_error'])
    check('Verlet step halving reduces error approximately quadratically',3.5<runs[2]['max_relative_energy_error']/runs[3]['max_relative_energy_error']<4.5)
    check('Verlet first return approaches Kepler period',abs(runs[3]['first_return_days']-PERIOD/DAY)<abs(runs[2]['first_return_days']-PERIOD/DAY))
    check('Verlet substantially outperforms Euler energy drift',runs[2]['max_relative_energy_error']<runs[0]['max_relative_energy_error']/20)
    x=1.3; delta=1e-6
    derivative=(lj(x+delta)[0]-lj(x-delta)[0])/(2*delta)
    check('LJ force is negative energy derivative',math.isclose(lj(x)[1],-derivative,rel_tol=1e-8))
    check('LJ minimum is 2^(1/6) sigma',abs(lj(2**(1/6))[1])<1e-12)
    history=minimize_pair()
    check('Backtracking minimization never increases energy',all(b['U_over_epsilon']<=a['U_over_epsilon'] for a,b in zip(history,history[1:])))
    check('Minimization reaches analytic pair equilibrium',abs(history[-1]['r_over_sigma']-2**(1/6))<1e-7)
    n=.001/18*6.02214076e23
    years=n*1e12/1e8/(365.25*86400)
    check('1 mm³ water contains 3.35e19 molecules',3.34e19<n<3.35e19)
    check('Toy serial cost is about 1e16 years',1e16<years<1.1e16)
    check('1 ms at 0.5 to 2 fs takes 5e11 to 2e12 steps',1e-3/2e-15==5e11 and 1e-3/.5e-15==2e12)
    result={'passed':len(tests),'checks':tests,'period_days':PERIOD/DAY,'toy_cost_years':years}
    out=Path(__file__).resolve().parents[1]/'verification/physics.json'
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
