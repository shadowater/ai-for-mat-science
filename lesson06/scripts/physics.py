"""第六讲可复算的物理核心；仅用 Python 标准库，单位均为 SI。"""
import math

MU = 1.32712440018e20  # 太阳标准引力参数，m³/s²
A = 5.790905e10       # 水星半长轴，m（舍入的教学初值）
ECC = 0.205630
MASS = 3.3011e23
DAY = 86400.0
OBSERVED_PERIOD_DAYS = 87.969
PERIOD = 2 * math.pi * math.sqrt(A**3 / MU)


def acceleration(r):
    d = math.hypot(*r)
    if d == 0:
        raise ValueError('质点碰撞：r=0 时引力模型奇异。')
    return tuple(-MU * x / d**3 for x in r)


def initial_state():
    return (A * (1-ECC), 0.0), (0.0, math.sqrt(MU*(1+ECC)/(A*(1-ECC))))


def specific_energy(r, v):
    """单位质量的总机械能，J/kg；乘水星质量得到 J。"""
    return sum(x*x for x in v)/2 - MU/math.hypot(*r)


def kepler(t):
    """Kepler 参数解；偏近点角需迭代求根，并非简单的显式时间函数。"""
    mean = (2*math.pi*t/PERIOD) % (2*math.pi)
    eccentric = mean
    for _ in range(30):
        step = (eccentric-ECC*math.sin(eccentric)-mean)/(1-ECC*math.cos(eccentric))
        eccentric -= step
        if abs(step) < 1e-14:
            break
    return (A*(math.cos(eccentric)-ECC), A*math.sqrt(1-ECC**2)*math.sin(eccentric))


def integrate(method='verlet', step_days=0.25, orbits=5, stride=4):
    if method not in ('euler', 'verlet'):
        raise ValueError('method 应为 euler 或 verlet')
    if not math.isfinite(step_days) or not 0.001 <= step_days <= 10:
        raise ValueError('步长须在 0.001–10 日之间')
    if not 0 < orbits <= 20 or stride < 1:
        raise ValueError('轨道数须在 (0,20]，采样间隔须为正整数')
    h = step_days*DAY
    r, v = initial_state()
    e0 = specific_energy(r, v)
    rows, crossings = [], []
    largest_error = 0.0
    count = math.ceil(orbits*PERIOD/h)
    for n in range(count+1):
        error = (specific_energy(r,v)-e0)/abs(e0)
        largest_error = max(largest_error,abs(error))
        if n % stride == 0 or n == count:
            ref = kepler(n*h)
            rows.append({'time_days':n*h/DAY,'x_m':r[0],'y_m':r[1],
                         'reference_x_m':ref[0],'reference_y_m':ref[1],
                         'energy_J_kg':specific_energy(r,v),'relative_energy_error':error})
        if n == count:
            break
        a = acceleration(r)
        if method == 'euler':
            # 两个更新都用第 n 步旧值，不能写成半隐式欧拉。
            rn = tuple(r[i]+h*v[i] for i in range(2))
            vn = tuple(v[i]+h*a[i] for i in range(2))
        else:
            rn = tuple(r[i]+h*v[i]+0.5*h*h*a[i] for i in range(2))
            an = acceleration(rn)
            vn = tuple(v[i]+0.5*h*(a[i]+an[i]) for i in range(2))
        # 从负 y 到正 y 且 x>0，是重新经过近日点方向；线性插值过零时刻。
        if r[1] < 0 <= rn[1] and rn[0] > 0:
            crossings.append((n + (-r[1])/(rn[1]-r[1]))*h/DAY)
        r,v = rn,vn
    return {'method':method,'step_days':step_days,'orbits':orbits,
            'first_return_days':crossings[0] if crossings else None,
            'max_relative_energy_error':largest_error,'samples':rows}


def lj(r, epsilon=1.0, sigma=1.0):
    """LJ 约化单位；返回势能和沿距离增大方向的径向力。"""
    if r <= 0:
        raise ValueError('距离必须大于零')
    q = sigma/r
    return 4*epsilon*(q**12-q**6), 24*epsilon/r*(2*q**12-q**6)


def minimize_pair(r=0.9, tolerance=1e-7, max_iterations=300):
    """一维最速下降+回溯线搜索。迭代编号不是物理时间。"""
    history=[]
    for n in range(max_iterations+1):
        energy,force=lj(r)
        history.append({'iteration':n,'r_over_sigma':r,'U_over_epsilon':energy,
                        'radial_force':force})
        if abs(force) < tolerance:
            break
        alpha=min(0.01, 0.1/abs(force))  # 限制单步距离，避免从排斥区越过势阱
        while alpha > 1e-16:
            trial = r+alpha*force
            if trial > 0 and lj(trial)[0] <= energy-1e-4*alpha*force**2:
                r=trial
                break
            alpha *= 0.5
        else:
            break
    return history
