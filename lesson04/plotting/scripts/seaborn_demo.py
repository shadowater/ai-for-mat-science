"""用本地教学数据生成 Seaborn 图库；不调用联网的 load_dataset。"""
import argparse
import hashlib
import json
from pathlib import Path
import pandas as pd
import seaborn as sns
from common import ROOT, load, style, save, plt


def main(out=ROOT / 'outputs'):
    style()
    teaching = load('teaching.json')
    df = pd.DataFrame([{'group': k, 'strength_MPa': v}
                       for k, values in teaching['groups'].items() for v in values])
    scatter = pd.DataFrame(teaching['scatter'])
    heat = teaching['heatmap']
    matrix = pd.DataFrame(heat['values'], index=heat['rows'], columns=heat['columns'])
    entries = []

    def output(kind, title, code, description, draw):
        fig, ax = plt.subplots(figsize=(6, 4), layout='constrained')
        draw(ax)
        ax.set_title('Synthetic teaching data | ' + kind)
        name = 'seaborn_' + kind
        save(fig, name, out)
        entries.append({'id': kind, 'title': title, 'image': f'assets/{name}.png',
                        'code': code, 'description': description,
                        'kind': 'synthetic_teaching_data', 'source': 'data/teaching.json',
                        'image_sha256': hashlib.sha256((Path(out) / (name + '.png')).read_bytes()).hexdigest()})

    output('scatter', '散点图', "sns.scatterplot(data=scatter, x='x', y='y', ax=ax)",
           '32 对模拟观测；位置表示两个变量，不自动按点的顺序连线。',
           lambda ax: sns.scatterplot(data=scatter, x='x', y='y', color='#0072B2', ax=ax))
    output('histogram', '直方图', "sns.histplot(data=df, x='strength_MPa', bins=8, ax=ax)",
           '三个模拟组共 36 点，合并展示频数；分箱数会改变形状，不改变观测值。',
           lambda ax: sns.histplot(data=df, x='strength_MPa', bins=8, color='#009E73', ax=ax))

    def box(ax):
        sns.boxplot(data=df, x='group', y='strength_MPa', whis=1.5, showfliers=False, color='#c7e6df', ax=ax)
        sns.stripplot(data=df, x='group', y='strength_MPa', jitter=False, color='#087e83', ax=ax)
        ax.set(xlabel='Group', ylabel='Strength (MPa)')
    output('box', '箱线图与原始点',
           "sns.boxplot(data=df, x='group', y='strength_MPa', whis=1.5, showfliers=False, ax=ax)\nsns.stripplot(data=df, x='group', y='strength_MPa', jitter=False, ax=ax)",
           '每组 12 个模拟值；须采用 1.5 IQR 规则，叠加全部观测，不能仅凭箱体推断样本数。', box)

    def violin(ax):
        sns.violinplot(data=df, x='group', y='strength_MPa', cut=0, inner=None, color='#c7e6df', ax=ax)
        sns.stripplot(data=df, x='group', y='strength_MPa', jitter=False, color='#087e83', ax=ax)
        ax.set(xlabel='Group', ylabel='Strength (MPa)')
    output('violin', '小提琴图',
           "sns.violinplot(data=df, x='group', y='strength_MPa', cut=0, inner=None, ax=ax)\nsns.stripplot(data=df, x='group', y='strength_MPa', jitter=False, ax=ax)",
           '平滑密度是估计，不是额外观测；小样本时先检查叠加的原始点。', violin)
    output('heatmap', '热图与色条',
           "sns.heatmap(matrix, annot=True, vmin=0, vmax=1.1, cmap='viridis', cbar_kws={'label': 'Value (a.u.)'}, ax=ax)",
           '完整的 4×5 模拟矩阵；色条固定为 0–1.1，颜色连续映射到数值。',
           lambda ax: sns.heatmap(matrix, annot=True, fmt='.2f', vmin=0, vmax=1.1,
                                  cmap='viridis', cbar_kws={'label': 'Value (a.u.)'}, ax=ax))
    output('regression', '回归图', "sns.regplot(data=scatter, x='x', y='y', ci=None, ax=ax)",
           '对相同模拟散点计算拟合线；ci=None 不绘置信带，相关不证明因果。',
           lambda ax: sns.regplot(data=scatter, x='x', y='y', ci=None, color='#0072B2', ax=ax))
    # 保留原有出图名称，供已有脚本与验证使用。
    fig, ax = plt.subplots(figsize=(5.5, 3.8), layout='constrained')
    box(ax)
    ax.set_title('Synthetic teaching data | Seaborn + Matplotlib')
    save(fig, '08_seaborn', out)
    # 清理 SVG 行尾空格，便于版本差异检查。
    for name in ['08_seaborn'] + ['seaborn_' + item['id'] for item in entries]:
        svg = Path(out) / (name + '.svg')
        svg.write_text('\n'.join(line.rstrip() for line in svg.read_text(encoding='utf8').splitlines())+'\n', encoding='utf8')
    # outputs 中保留生成记录；仅维护者构建 assets 时更新前端清单。
    out = Path(out)
    (out / 'seaborn_gallery.json').write_text(json.dumps(entries, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
    if out.resolve() == (ROOT / 'assets').resolve():
        (ROOT / 'data/seaborn_gallery.json').write_text(json.dumps(entries, ensure_ascii=False, indent=2)+'\n', encoding='utf8')
    print(f'Generated {len(entries)} Seaborn examples in {out}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--out', type=Path, default=ROOT / 'outputs')
    main(parser.parse_args().out)
