"""Matplotlib examples: real publisher data + separately labeled synthetic exercises."""
import argparse
import numpy as np
from common import ROOT, COLORS, load, style, save, plt

def main(out):
    style()
    d=load('glassy.json'); t=load('teaching.json')
    fig, ax=plt.subplots(figsize=(6.4,4.4),layout='constrained')
    inset=ax.inset_axes([.15,.52,.42,.43])
    for curve,color in zip(d['curves'],COLORS):
        x=[p['strain'] for p in curve['points']];y=[p['stress_MPa'] for p in curve['points']]
        ax.plot(x,y,color=color,label=f"{curve['concentration_M']:g} M")
        inset.plot(x,y,color=color,lw=1)
    ax.set(xlabel='Strain (mm mm$^{-1}$)',ylabel='Stress (MPa)',xlim=(0,7),ylim=(-1,85))
    inset.set(xlim=(0,.3),ylim=(0,85),xlabel='Strain',ylabel='Stress (MPa)')
    inset.tick_params(labelsize=8);inset.xaxis.label.set_size(8);inset.yaxis.label.set_size(8)
    ax.legend(title='PAA-PP',loc='upper right');ax.set_title('Nature Fig. 1b | source-data redraw',loc='left',fontsize=11)
    save(fig,'01_stress_strain',out)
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
    p=argparse.ArgumentParser();p.add_argument('--out',type=__import__('pathlib').Path,default=ROOT/'outputs');main(p.parse_args().out)
