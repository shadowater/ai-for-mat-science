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

        # Schema v2 direct render via plot_gallery without v1 downgrade
        import reproduce_figure as rf
        v2=rf.default_config()
        v2['figure']['facecolor']='#f8f9fa'
        v2['axes']['width']=0.65
        v2['axes']['facecolor']='#fffdf8'
        v2['labels']['x']['fontsize_pt']=15.0
        v2['labels']['y']['fontsize_pt']=9.0
        v2['inset']['bounds'][0]=0.30
        v2['inset']['xlabel']='Zoom Strain'
        v2['legend']['x']=0.88
        v2['panel_label']['x']=-0.10
        v2['panel_label']['color']='#D55E00'
        v2['curves'][0]['color']='#123456'
        v2['curves'][1]['visible']=False
        v2_path=root/'plot-request-v2.json'
        v2_path.write_text(json.dumps(v2),encoding='utf8')
        v2_checked=[]
        def checked_v2(fig,name,out):
            if name=='01_stress_strain':
                ax=fig.axes[0]
                assert ax.xaxis.label.get_size()==15.0
                assert ax.yaxis.label.get_size()==9.0
                assert abs(ax.get_position().width-0.65)<1e-6
                assert ax.lines[0].get_color()=='#123456'
                assert ax.lines[1].get_visible() is False
                assert [len(l.get_xdata()) for l in ax.lines]==[488,381,326,134]
                assert ax.child_axes[0].get_xlabel()=='Zoom Strain'
                assert any(t.get_text()=='b' for t in ax.texts)
                v2_checked.append(name)
            original_save(fig,name,out)
        plot_gallery.save=checked_v2
        try:plot_gallery.main(root/'output_v2',v2_path)
        finally:plot_gallery.save=original_save
        assert v2_checked==['01_stress_strain']
        assert json.loads((root/'output_v2/plot-request.applied.json').read_text())==v2
    print('通过：网页配置(v1/v2)、四种线型、X/Y独立字号与线宽、插图/图例/编号/背景、原始点数与非法配置拒绝')


if __name__=='__main__':main()
