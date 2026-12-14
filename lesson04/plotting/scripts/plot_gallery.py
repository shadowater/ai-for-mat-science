"""Matplotlib examples: real publisher data + separately labeled synthetic exercises."""
import argparse
import json, math
from pathlib import Path
import numpy as np
from common import ROOT, COLORS, load, style, save, plt
_default_save = save

def read_settings(path):
    """读取网页导出的绘图配置，核对来源并拒绝非法参数。"""
    config=json.loads(Path(path).read_text(encoding='utf8'))
    if config.get('schema_version')==2:
        import reproduce_figure
        return reproduce_figure._validate_config(config)
    source=load('glassy.json')
    if config.get('schema_version')!=1 or config.get('fontsize_unit')!='css_px':
        raise ValueError('Expected schema_version=1 and fontsize_unit=css_px')
    if config.get('source')!='data/glassy.json' or config.get('source_sha256')!=source['sha256'] or config.get('kind')!='publisher_source_data':
        raise ValueError('Settings do not match the distributed source data')
    for key,low,high in [('linewidth',1,5),('fontsize',12,24)]:
        v=config.get(key)
        if type(v) not in (int,float) or not math.isfinite(v) or not low<=v<=high:
            raise ValueError(f'Invalid {key}')
    if config.get('palette') not in ('color','gray'):raise ValueError('Invalid palette')
    for key in ['legend','units']:
        if type(config.get(key)) is not bool:raise ValueError(f'Invalid {key}')
    return config

def main(out,settings=None):
    style()
    config=read_settings(settings) if settings else None
    d=load('glassy.json'); t=load('teaching.json')
    if config and config.get('schema_version')==2:
        import reproduce_figure
        fig=reproduce_figure.render(config)
        if save is _default_save:
            save(fig,'01_stress_strain',out,tight=False)
        else:
            save(fig,'01_stress_strain',out)
        (out/'plot-request.applied.json').write_text(json.dumps(config,ensure_ascii=False,indent=2),encoding='utf8')
    else:
        if config:
            # 网页使用 CSS 像素，Matplotlib 使用点：1 px = 0.75 pt。
            size=config['fontsize']*.75
            plt.rcParams.update({'font.size':size,'axes.labelsize':size,'xtick.labelsize':size,'ytick.labelsize':size,'legend.fontsize':size})
        fig, ax=plt.subplots(figsize=(6.4,4.4),layout='constrained')
        inset=ax.inset_axes([.15,.52,.42,.43])
        for i,(curve,color) in enumerate(zip(d['curves'],COLORS)):
            if config and config['palette']=='gray':color='#333333'
            line=['-','--',':','-.'][i] if config and config['palette']=='gray' else '-'
            width=config['linewidth']*.75 if config else 1.5
            x=[p['strain'] for p in curve['points']];y=[p['stress_MPa'] for p in curve['points']]
            ax.plot(x,y,color=color,lw=width,ls=line,label=f"{curve['concentration_M']:g} M")
            inset.plot(x,y,color=color,lw=width if config else 1,ls=line)
        ax.set(xlabel='Strain (mm mm$^{-1}$)',ylabel='Stress (MPa)',xlim=(0,7),ylim=(-1,85))
        inset.set(xlim=(0,.3),ylim=(0,85),xlabel='Strain',ylabel='Stress (MPa)')
        inset.tick_params(labelsize=8);inset.xaxis.label.set_size(8);inset.yaxis.label.set_size(8)
        if config and not config['units']:
            ax.set(xlabel='Strain',ylabel='Stress');inset.set(xlabel='Strain',ylabel='Stress')
        if not config or config['legend']:ax.legend(title='PAA-PP',loc='upper right')
        ax.set_title('Nature Fig. 1b | source-data redraw',loc='left',fontsize=11)
        save(fig,'01_stress_strain',out)
        if config:
            (out/'plot-request.applied.json').write_text(json.dumps(config,ensure_ascii=False,indent=2),encoding='utf8')
    style()  # 配置只应用于 01 主图，其余图型保持教学示例样式。
    p=d['properties'];x=[v['concentration_M'] for v in p]
    fig,axs=plt.subplots(1,2,figsize=(8,3.5),layout='constrained')
    for ax,key,err,label,color in zip(axs,['modulus_MPa','yield_MPa'],['modulus_sd','yield_sd'],["Young's modulus (MPa)",'Yield strength (MPa)'],COLORS):
        ax.errorbar(x,[v[key] for v in p],yerr=[v[err] for v in p],fmt='o-',capsize=3,color=color)
        ax.set(xlabel='Monomer concentration (M)',ylabel=label)
    fig.suptitle('Nature Fig. 1c | mean ± source STDEV; two separate axes',fontsize=11)
    save(fig,'02_errorbar',out)
    fig,ax=plt.subplots(figsize=(5.5,4),layout='constrained')
    x=np.array(t['scatter']['x']);y=np.array(t['scatter']['y']);m,b=np.polyfit(x,y,1)
    r2=1-((y-(m*x+b))**2).sum()/((y-y.mean())**2).sum()
    ax.scatter(x,y,color=COLORS[0],s=30,label='Teaching points')
    ax.plot(x,m*x+b,color='0.2',label='Least squares')
    ax.text(.05,.94,f'y = {m:.2f}x + {b:.2f}\n$R^2$ = {r2:.3f}',transform=ax.transAxes,va='top')
    ax.set(xlabel='Descriptor (eV)',ylabel='Response (eV)',title='Synthetic teaching data | scatter + fit');ax.legend(loc='lower right')
    save(fig,'03_scatter_fit',out)
    names=list(t['groups']);groups=list(t['groups'].values())
    fig,axs=plt.subplots(1,2,figsize=(8,3.6),layout='constrained')
    axs[0].bar(names,[np.mean(v) for v in groups],yerr=[np.std(v,ddof=1) for v in groups],color=COLORS[:3],capsize=4)
    axs[0].set(title='Mean ± sample SD',ylabel='Strength (MPa)',ylim=(0,45))
    axs[1].boxplot(groups,tick_labels=names,whis=1.5,showfliers=False)
    for i,v in enumerate(groups,1):axs[1].scatter(i+np.linspace(-.12,.12,len(v)),v,s=16,color=COLORS[i-1])
    axs[1].set(title='Median, IQR, 1.5 IQR whiskers',ylabel='Strength (MPa)')
    fig.suptitle('Synthetic teaching data | n = 12 per group; all observations shown',fontsize=11)
    save(fig,'04_group_statistics',out)
    fig,ax=plt.subplots(figsize=(6,3.7),layout='constrained');h=t['heatmap'];v=np.array(h['values'])
    im=ax.imshow(v,cmap='viridis',vmin=0,vmax=1.2,aspect='auto')
    ax.set(xticks=range(5),xticklabels=h['columns'],yticks=range(4),yticklabels=h['rows'],xlabel='Metal M',ylabel="Metal M'",title='Synthetic teaching data | activity matrix')
    for i in range(4):
        for j in range(5):ax.text(j,i,f'{v[i,j]:.2f}',ha='center',va='center',color='white' if v[i,j]<.65 else 'black')
    fig.colorbar(im,ax=ax,label='Overpotential (V)');save(fig,'05_heatmap',out)
    fig,ax=plt.subplots(figsize=(6.5,3.7),layout='constrained');x=np.linspace(800,1800,1200)
    for i,c in enumerate(COLORS[:3]):
        y=np.exp(-((x-(1400-12*i))/20)**2)+.4*np.exp(-((x-1050)/30)**2)
        ax.plot(x,y+i*1.2,color=c,label=f'Sample {i+1} (+{i*1.2:g})')
    ax.set(xlim=(1800,800),xlabel='Wavenumber (cm$^{-1}$)',ylabel='Intensity + offset (a.u.)',title='Synthetic teaching data | stacked spectra');ax.legend()
    save(fig,'06_stacked_spectra',out)
    fig,ax=plt.subplots(figsize=(6.5,3.6),layout='constrained');e=t['energy']
    for key,c in zip(['A','B'],COLORS):
        for i,y in enumerate(e[key]):
            ax.hlines(y,i-.22,i+.22,color=c,lw=2,label=key if i==0 else None)
            if i<4:ax.plot([i+.22,i+.78],[y,e[key][i+1]],'--',color=c,lw=1)
    ax.set(xticks=range(5),xticklabels=e['states'],ylabel='Relative free energy (eV)',xlabel='Reaction intermediate',title='Synthetic teaching data | free-energy levels');ax.legend()
    save(fig,'07_free_energy',out)
    # Small overview for gallery, not a substitute for full-resolution individual outputs.
    fig,axs=plt.subplots(2,2,figsize=(9,6),layout='constrained')
    for ax,name in zip(axs.flat,['01_stress_strain','03_scatter_fit','05_heatmap','07_free_energy']):
        ax.imshow(plt.imread(str(out/f'{name}.png')));ax.axis('off')
    save(fig,'gallery',out)

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,default=ROOT/'outputs');p.add_argument('--settings',type=Path,help='网页导出的 plot-request.json，仅用于 01 主图');args=p.parse_args();main(args.out,args.settings)
