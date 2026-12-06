"""Measure an integer instance mask. No model or GPU is required."""
import argparse
import csv
import hashlib
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image
from skimage.measure import regionprops
from skimage.segmentation import find_boundaries
import tifffile

ROOT = Path(__file__).resolve().parents[1]


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def artifact_sha256(path):
    """JSON/CSV 统一为 LF 后校验；二进制文件始终按原始字节校验。"""
    path = Path(path)
    data = path.read_bytes()
    if path.suffix.lower() in {'.json', '.csv'}:
        data = data.replace(b'\r\n', b'\n')
    return hashlib.sha256(data).hexdigest()


def read_mask(path):
    path = Path(path)
    return np.load(path, allow_pickle=False) if path.suffix == '.npy' else tifffile.imread(path)


def measure(mask, scale=None, exclude_edge=True, min_area=0):
    if mask.ndim != 2 or mask.size == 0 or not np.issubdtype(mask.dtype, np.integer) or np.any(mask < 0):
        raise ValueError('Mask must be a nonnegative 2-D integer array.')
    if scale is not None and (not math.isfinite(scale) or scale <= 0):
        raise ValueError('Scale must be a positive finite number in um/px.')
    if not math.isfinite(min_area) or min_area < 0:
        raise ValueError('Minimum area must be nonnegative and finite.')
    h, w = mask.shape
    rows = []
    # Relabel temporarily to avoid allocation proportional to the highest label.
    ids, dense = np.unique(mask, return_inverse=True)
    if ids[0] != 0:
        dense = dense + 1
        ids = np.concatenate(([0], ids))
    for p in regionprops(dense.reshape(mask.shape)):
        y0, x0, y1, x1 = p.bbox
        edge = y0 == 0 or x0 == 0 or y1 == h or x1 == w
        area, perimeter = int(p.area), float(p.perimeter_crofton)
        diameter = math.sqrt(4 * area / math.pi)
        reasons = []
        if exclude_edge and edge:
            reasons.append('edge')
        if area < min_area:
            reasons.append('small')
        rows.append(dict(label=int(ids[p.label]), area_px2=area,
                         perimeter_px=perimeter, equivalent_diameter_px=diameter,
                         centroid_x_px=float(p.centroid[1]), centroid_y_px=float(p.centroid[0]),
                         bbox=[int(x0), int(y0), int(x1), int(y1)], touches_edge=bool(edge),
                         kept=not reasons, excluded_reason=';'.join(reasons),
                         area_um2=None if scale is None else area * scale**2,
                         perimeter_um=None if scale is None else perimeter * scale,
                         equivalent_diameter_um=None if scale is None else diameter * scale))
    return rows


FIELDS = ['label', 'area_px2', 'perimeter_px', 'equivalent_diameter_px',
          'centroid_x_px', 'centroid_y_px', 'touches_edge', 'kept', 'excluded_reason',
          'area_um2', 'perimeter_um', 'equivalent_diameter_um']


def write_csv(path, rows):
    with Path(path).open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=FIELDS, extrasaction='ignore')
        writer.writeheader()
        writer.writerows(rows)


def overlay(image, mask, rows):
    rgb = np.array(Image.fromarray(image).convert('RGB')).copy()
    # Per-instance boundary, including contact boundaries and holes.
    boundary = find_boundaries(mask, mode='inner', background=0)
    kept = {r['label'] for r in rows if r['kept']}
    rgb[boundary & np.isin(mask, list(kept))] = [0, 230, 180]
    rgb[boundary & (mask > 0) & ~np.isin(mask, list(kept))] = [255, 100, 75]
    return Image.fromarray(rgb)


def run(case_file, out, scale=None, exclude_edge=True, min_area=0):
    case_file, out = Path(case_file).resolve(), Path(out).resolve()
    if out == ROOT / 'data' or ROOT / 'data' in out.parents:
        raise ValueError('Write results outside the supplied data directory.')
    case = json.loads(case_file.read_text(encoding='utf-8'))
    mask_path = case_file.parent / case['mask_file']
    mask = read_mask(mask_path)
    image = np.array(Image.open(case_file.parent / case['image']))
    if image.shape[:2] != mask.shape:
        raise ValueError('Image and mask dimensions differ.')
    rows = measure(mask, scale, exclude_edge, min_area)
    out.mkdir(parents=True, exist_ok=True)
    write_csv(out / 'all_particles.csv', rows)
    write_csv(out / 'kept_particles.csv', [r for r in rows if r['kept']])
    overlay(image, mask, rows).save(out / 'overlay.png')
    kept = [r['label'] for r in rows if r['kept']]
    np.save(out / 'filtered_mask.npy', np.where(np.isin(mask, kept), mask, 0))
    record = dict(case=case['id'], provenance=case['provenance'],
                  input_sha256=sha256(mask_path), roi=case['roi'],
                  scale_um_per_px=scale, exclude_edge=exclude_edge, min_area_px2=min_area,
                  perimeter_method='Crofton, 4 directions; hole boundaries included',
                  counts=dict(all=len(rows), kept=len(kept), removed=len(rows)-len(kept)))
    (out / 'run.json').write_text(json.dumps(record, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    return record


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--case', type=Path, default=ROOT / 'data/sem09/case.json')
    parser.add_argument('--out', type=Path, default=ROOT / 'outputs/sem09')
    parser.add_argument('--scale', type=float, help='um per pixel; omit for pixel units')
    parser.add_argument('--keep-edge', action='store_true')
    parser.add_argument('--min-area', type=float, default=0, help='minimum area in px^2')
    args = parser.parse_args()
    print(json.dumps(run(args.case, args.out, args.scale, not args.keep_edge, args.min_area), ensure_ascii=True, indent=2))

