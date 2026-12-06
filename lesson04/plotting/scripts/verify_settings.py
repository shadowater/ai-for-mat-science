"""验证网页配置确实改变输出图，并拒绝无效或来源不匹配的配置。"""
import json
import tempfile
from pathlib import Path
import plot_gallery
from common import load


def main():
    config={'schema_version':1,'fontsize_unit':'css_px','linewidth':4,'fontsize':20,
            'palette':'gray','legend':False,'units':False,'source':'data/glassy.json',
            'kind':'publisher_source_data','source_sha256':load('glassy.json')['sha256']}
    original_save=plot_gallery.save
    checked=[]
    def checked_save(fig,name,out):
        if name=='01_stress_strain':
            ax=fig.axes[0]
            assert ax.get_legend() is None
            assert ax.get_xlabel()=='Strain' and ax.get_ylabel()=='Stress'
            assert ax.xaxis.label.get_size()==15
            assert len(ax.lines)==4
            assert all(line.get_linewidth()==3 and line.get_color()=='#333333' for line in ax.lines)
            assert len({line.get_linestyle() for line in ax.lines})==4
            assert [len(line.get_xdata()) for line in ax.lines]==[488,381,326,134]
            checked.append(name)
        original_save(fig,name,out)
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp);settings=root/'plot-request.json'
        settings.write_text(json.dumps(config),encoding='utf8')
        plot_gallery.save=checked_save
        try:plot_gallery.main(root/'output',settings)
        finally:plot_gallery.save=original_save
        assert checked==['01_stress_strain']
        assert json.loads((root/'output/plot-request.applied.json').read_text())==config
        for ext in ['svg','png','pdf']:assert (root/f'output/01_stress_strain.{ext}').stat().st_size>100
        for key,value in [('linewidth',-1),('fontsize',float('nan')),('palette','unknown'),('legend','false'),('source_sha256','wrong')]:
            bad=dict(config);bad[key]=value;settings.write_text(json.dumps(bad),encoding='utf8')
            try:plot_gallery.read_settings(settings)
            except ValueError:pass
            else:raise AssertionError(f'Invalid {key} accepted')
    print('通过：网页配置、四种线型、字号与线宽换算、图例/单位开关、原始点数、输出记录与非法配置拒绝')


if __name__=='__main__':main()
