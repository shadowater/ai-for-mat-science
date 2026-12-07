"""读取 NP-MRD 的已处理实测谱；不模拟、平滑、删点或重新做峰归属。"""
import base64
import csv
import hashlib
import io
import json
import re
from pathlib import Path

import numpy as np
from common import ROOT, plt, style

REF = ROOT / 'references/nmr-experimental'
SOURCE_URL = 'https://np-mrd.org/natural_products/433/submission_spectrum_view?spectrum_id=265&spectrum_type=real'


def load_measurements():
    # 上游 nmrML 有不规范 XML 标签，因此仅读取明确的谱数组，不修改原文件。
    text = (REF / 'ethyl-acetate.nmrML').read_text(encoding='utf-8')
    match = re.search(r'<spectrumDataArray\s+([^>]+)>(.*?)</spectrumDataArray>', text, re.S)
    if not match or 'compressed="false"' not in match[1] or 'byteFormat="complex128"' not in match[1]:
        raise ValueError('Unexpected nmrML spectrum encoding')
    raw = base64.b64decode(match[2].strip(), validate=True)
    # 此导出文件按 little-endian float64 成对保存 ppm、intensity，非 FID 实虚部。
    xy = np.frombuffer(raw, dtype='<f8').reshape(-1, 2)
    if xy.shape != (65536, 2) or not np.isfinite(xy).all() or not np.all(np.diff(xy[:, 0]) < 0):
        raise ValueError('Invalid experimental spectrum array')
    # 用独立 JCAMP 元数据核对点数与横轴端点。
    jdx = (REF / 'ethyl-acetate.jdx').read_text()
    for tag, value in [('FIRSTX', xy[0, 0]), ('LASTX', xy[-1, 0]), ('NPOINTS', len(xy))]:
        expected = float(re.search(r'^##' + tag + r'=(.+)$', jdx, re.M)[1])
        if not np.isclose(expected, value, rtol=0, atol=1e-10):
            raise ValueError(f'JCAMP cross-check failed: {tag}')
    return xy


def main():
    xy = load_measurements()
    # 原始 CSV 使用显式氢编号；本课结构使用重原子的 atom-map ID。
    text = (REF / 'chemical-shifts.csv').read_text()
    rows = list(csv.DictReader(io.StringIO(text[text.index('Atom Type,'):text.index('Spectral File/s:')])))
    source_groups = [('a', [12, 13, 14], [1], [2.02, 2.12]),
                     ('b', [10, 11], [5], [4.08, 4.18]),
                     ('c', [7, 8, 9], [6], [1.19, 1.29])]
    groups = []
    for label, hydrogen_ids, maps, region in source_groups:
        selected = [row for row in rows if int(row['Atom No']) in hydrogen_ids]
        assert len(selected) == len(hydrogen_ids)
        assert len({row['Actual Shift(ppm)'] for row in selected}) == 1
        first = selected[0]
        groups.append(dict(label=label, atom_maps=maps, ppm=float(first['Actual Shift(ppm)']),
                           nH=len(hydrogen_ids), multiplicity=first['Actual Multiplet Type'],
                           J_Hz=0 if first['Actual J coupling(Hz)']=='NA' else float(first['Actual J coupling(Hz)']),
                           region_ppm=region, source_hydrogen_ids=hydrogen_ids))
    d = dict(id='ethyl-acetate-experimental', structure_id='ethyl-acetate',
             name='Ethyl acetate · 实测', kind='experimental', nucleus='1H',
             frequency_MHz=700, solvent='H2O', reference='DSS',
             instrument='Bruker/Topspin', database_id='NP0000932', submission_id=433,
             source_url=SOURCE_URL, source_author='NP-MRD', literature_reference='PMID: 32656615',
             retrieved='2026-12-07', license='CC BY-NC 4.0',
             license_url='https://creativecommons.org/licenses/by-nc/4.0/',
             license_statement_url='https://np-mrd.org/about',
             quality_report='references/nmr-experimental/quality-report.svg',
             source_nmrml='references/nmr-experimental/ethyl-acetate.nmrML',
             source_jcamp='references/nmr-experimental/ethyl-acetate.jdx',
             source_assignments='references/nmr-experimental/chemical-shifts.csv',
             point_count=len(xy), ppm=xy[:, 0].tolist(), intensity=xy[:, 1].tolist(),
             intensity_unit='a.u. (nmrML export)', groups=groups,
             processing='Decoded the upstream processed nmrML ppm/intensity pairs without smoothing, resampling, baseline correction, or normalization. Display regions are teaching selections; assignments use the source CSV Actual columns.',
             source_sha256={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(REF.iterdir()) if p.is_file() and p.name!='provenance.json'})
    (ROOT / 'data/nmr_experimental.json').write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':'))+'\n')
    np.savetxt(ROOT / 'data/ethyl-acetate-experimental.csv', xy, delimiter=',', header='ppm,intensity', comments='', fmt='%.17g')
    metadata = {k:v for k,v in d.items() if k not in ('ppm','intensity')}
    (REF / 'provenance.json').write_text(json.dumps(metadata, ensure_ascii=False, indent=2)+'\n')
    # 图片直接来自上面的实测数值；彩色标签只辅助阅读，不重建峰形。
    style()
    fig = plt.figure(figsize=(10, 6.2), layout='constrained')
    gs = fig.add_gridspec(2, 2, height_ratios=[1, 1.8])
    axmol = fig.add_subplot(gs[0, 0]); axmol.imshow(plt.imread(ROOT / 'assets/ethyl-acetate_structure.png')); axmol.axis('off')
    info = fig.add_subplot(gs[0, 1]); info.axis('off')
    info.text(0, .9, 'Ethyl acetate | Experimental $^1$H NMR', fontsize=13)
    info.text(0, .63, 'NP-MRD NP0000932 | 700 MHz | H$_2$O | DSS\n65,536 measured points; processed spectrum\nSource assignments: a 2.07 / b 4.13 / c 1.24 ppm\nSource: NP-MRD, CC BY-NC 4.0', fontsize=10, va='top')
    ax = fig.add_subplot(gs[1, :]); ax.plot(xy[:, 0], xy[:, 1], color='#222222', lw=.65)
    for g in groups:
        local = xy[(xy[:, 0] >= g['region_ppm'][0]) & (xy[:, 0] <= g['region_ppm'][1])]
        peak = local[np.argmax(local[:, 1])]
        ax.annotate(g['label'], xy=peak, xytext=(peak[0], peak[1]+3), ha='center', color='#0072B2', arrowprops={'arrowstyle':'-', 'color':'#0072B2'})
    ax.set(xlim=(xy[0, 0], xy[-1, 0]), ylim=(min(xy[:, 1])*1.2, max(xy[:, 1])*1.18), xlabel='Chemical shift, δ (ppm)', ylabel='Intensity (a.u.)')
    for ext in ('png','svg','pdf'):
        path = ROOT / f'assets/ethyl-acetate-experimental_nmr.{ext}'
        fig.savefig(path, dpi=180)
        if ext=='svg': path.write_text('\n'.join(line.rstrip() for line in path.read_text().splitlines())+'\n')
    plt.close(fig)
    # CSV 与 JSON 数值均须与解码数组逐点完全一致。
    assert np.array_equal(np.loadtxt(ROOT / 'data/ethyl-acetate-experimental.csv', delimiter=',', skiprows=1), xy)
    restored = json.loads((ROOT / 'data/nmr_experimental.json').read_text())
    assert np.array_equal(np.column_stack((restored['ppm'], restored['intensity'])), xy)
    print(f'Validated {len(xy):,} experimental points; source assignments a/b/c; JSON/CSV exact round-trip; PNG/SVG/PDF saved.')


if __name__ == '__main__':
    main()
