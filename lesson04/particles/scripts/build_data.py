"""Rebuild the offline pack from preserved lesson02 predictions; never reruns a model."""
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image
import tifffile
from measure import ROOT, measure, overlay, sha256, artifact_sha256, write_csv

OLD = ROOT.parents[1] / 'lesson02/4cellpose'
DATA = ROOT / 'data'


def save_case(cid, title, image, mask, provenance, roi, extra=None):
    folder = DATA / cid
    folder.mkdir(parents=True, exist_ok=True)
    Image.fromarray(image).save(folder / 'image.png')
    np.save(folder / 'mask.npy', mask)
    flat = mask.ravel()
    starts = np.r_[0, np.flatnonzero(flat[1:] != flat[:-1]) + 1]
    rle = np.column_stack((flat[starts], np.diff(np.r_[starts, flat.size]))).tolist()
    rows = measure(mask)
    overlay(image, mask, rows).save(folder / 'overlay.png')
    write_csv(folder / 'reference_all.csv', rows)
    write_csv(folder / 'reference_kept.csv', [r for r in rows if r['kept']])
    case = dict(id=cid, title=title, image='image.png', mask_file='mask.npy',
                width=int(mask.shape[1]), height=int(mask.shape[0]), rle=rle,
                provenance=provenance, roi=roi, particles=rows,
                mask_sha256=sha256(folder / 'mask.npy'), default_scale=None,
                perimeter_method='Crofton, 4 directions; hole boundaries included',
                counts=dict(all=len(rows), kept=sum(r['kept'] for r in rows)))
    case.update(extra or {})
    (folder / 'case.json').write_text(json.dumps(case, ensure_ascii=False, separators=(',', ':'))+'\n', encoding='utf-8')
    return dict(id=cid, title=title, file=f'{cid}/case.json', counts=case['counts'])


def main():
    DATA.mkdir(exist_ok=True)
    manifest = []
    # A small exact exercise, deliberately nonconsecutive IDs.
    toy = np.zeros((16, 20), np.uint16)
    toy[3:6, 3:7] = 2       # area 12, interior
    toy[8:12, 10:14] = 7    # area 16, interior
    toy[0:3, 15:18] = 12    # area 9, top edge
    toy[13:15, 2:4] = 42    # area 4, interior
    image = np.where(toy > 0, 200, 35).astype('uint8')
    manifest.append(save_case('toy', '01 手算：4 个实例，编号到 42', image, toy,
        '课程自制整数矩阵；精确几何参考，不是模型预测。', [0, 16, 0, 20],
        {'teaching_scale': 0.5, 'scale_note': '0.5 μm/px 仅为本合成图的教学设定。'}))

    # Error injection uses only course-authored geometry; reference retained separately.
    yy, xx = np.mgrid[:160, :220]
    truth = np.zeros((160, 220), np.uint16)
    for label, x, y, r in [(1, 45, 45, 20), (2, 84, 45, 18), (3, 155, 48, 25), (4, 80, 112, 15)]:
        truth[(xx-x)**2 + (yy-y)**2 <= r*r] = label
    img = np.where(truth > 0, 185, 28).astype('uint8')
    wrong = truth.copy()
    wrong[wrong == 2] = 1
    wrong[(wrong == 3) & (xx > 155)] = 5
    wrong[wrong == 4] = 0
    wrong[120:125, 185:190] = 9
    manifest.append(save_case('errors', '02 找错：合并、拆分、漏检与误检', img, wrong,
        '课程自制图与人为设置的错误标签；不是 Cellpose 预测。', [0, 160, 0, 220]))
    np.save(DATA / 'errors/truth.npy', truth)
    (DATA / 'errors/answer.json').write_text(json.dumps({
        'truth_count': 4, 'prediction_count': 4,
        'issues': [{'labels': [1], 'kind': 'merged', 'region': '左上两个圆'},
                   {'labels': [3, 5], 'kind': 'split', 'region': '右上圆'},
                   {'labels': [], 'kind': 'missed', 'region': '下方圆'},
                   {'labels': [9], 'kind': 'false_positive', 'region': '右下背景'}]
    }, ensure_ascii=False, indent=2), encoding='utf-8')

    sources = json.loads((OLD / '素材/案例来源.json').read_text(encoding='utf-8'))
    for cid, stem in [('sem09', '09_TiO2_SEM_1908248'), ('sem10', '10_TiO2_SEM_1908250'), ('tsem11', '11_TiO2_TSEM_1908249')]:
        original = OLD / f'素材/{stem}.tif'
        pred = OLD / f'outputs/{stem}_cellpose_mask.tif'
        meta = json.loads((OLD / f'outputs/{stem}_cellpose_metadata.json').read_text(encoding='utf-8'))
        assert sha256(original) == meta['image_sha256'], f'Original hash mismatch: {stem}'
        assert sha256(pred) == meta['mask_sha256'], f'Mask hash mismatch: {stem}'
        mask = tifffile.imread(pred)
        image = tifffile.imread(original)[:712]
        rows = measure(mask)
        assert len(rows) == meta['counts']['all']
        assert sum(r['kept'] for r in rows) == meta['counts']['kept']
        source = next(s for s in sources if s['file'] == f'{stem}.tif')
        manifest.append(save_case(cid, f'{cid.upper()} · TiO₂ 真实预测', image, mask,
            '保存的 Cellpose 4.2.1 / cpsam 预测；本教学包重算测量，未重新推理；不是人工真值。',
            meta['roi_y0_y1_x0_x1'], {'source': source, 'prediction_parameters': meta['prediction_parameters'],
            'scale_note': '默认像素单位。需从原图标尺或元数据独立确认标定后再输入。'}))
        folder = DATA / cid
        shutil.copy2(original, folder / 'original.tif')
        # Retain the source mask verbatim to allow verification of historical checksums.
        shutil.copy2(pred, folder / 'prediction.tif')
        meta['image'] = 'original.tif'
        meta['mask'] = 'prediction.tif'
        (folder / 'prediction_metadata.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    (DATA / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    checksums = {str(p.relative_to(DATA)).replace('\\', '/'): artifact_sha256(p) for p in DATA.rglob('*') if p.is_file() and p.name != 'sha256.json'}
    (DATA / 'sha256.json').write_text(json.dumps(checksums, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    print(json.dumps(manifest, ensure_ascii=True, indent=2))


if __name__ == '__main__':
    main()
