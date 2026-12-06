"""Optional convenience layer; matplotlib still controls axes and output."""
import pandas as pd
import seaborn as sns
from common import load, style, save, plt
style()
df=pd.DataFrame([{'group':k,'strength_MPa':v} for k,vs in load('teaching.json')['groups'].items() for v in vs])
fig,ax=plt.subplots(figsize=(5.5,3.8),layout='constrained')
sns.boxplot(data=df,x='group',y='strength_MPa',color='#c7e6df',whis=1.5,showfliers=False,ax=ax)
sns.stripplot(data=df,x='group',y='strength_MPa',color='#087e83',jitter=False,ax=ax)
ax.set(xlabel='Group',ylabel='Strength (MPa)',title='Synthetic teaching data | Seaborn + Matplotlib')
save(fig,'08_seaborn')
