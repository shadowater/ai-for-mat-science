"""Optional real Cellpose inference. Outputs a new case; never alters teaching data."""
import argparse
import importlib.metadata
import json
import time
from pathlib import Path

import numpy as np
from PIL import Image
import tifffile
from measure import ROOT, measure, overlay, sha256


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--case', choices=['sem09', 'sem10', 'tsem11'], default='sem09')
    p.add_argument('--out', type=Path, required=True)
    p.add_argument('--gpu', action='store_true')
    args = p.parse_args()
    out = args.out.resolve()
    if out == ROOT / 'data' or ROOT / 'data' in out.parents:
        p.error('Output must be outside teaching data.')
    if out.exists() and any(out.iterdir()):
        p.error('Use a new or empty output folder to preserve prior results.')
    if importlib.metadata.version('cellpose') != '4.2.1':
        p.error('This teaching script requires cellpose==4.2.1.')
    from cellpose import models
    import torch
    if args.gpu and not torch.cuda.is_available():
        p.error('CUDA is unavailable. Omit --gpu for CPU inference.')
    torch.set_num_threads(4)
    src = ROOT / 'data' / args.case / 'original.tif'
    full = tifffile.imread(src)
    roi = full[:712]
    x = np.repeat(roi[..., None], 3, axis=-1) if roi.ndim == 2 else roi[..., :3]
    parameters = dict(channel_axis=-1, batch_size=1, diameter=None,
                      flow_threshold=0.4, cellprob_threshold=0.0, min_size=15)
    start = time.monotonic()
    model = models.CellposeModel(gpu=args.gpu, pretrained_model='cpsam', use_bfloat16=False)
    masks, _, _ = model.eval(x, **parameters)
    if masks.shape != roi.shape[:2]:
        raise ValueError('Prediction and ROI dimensions differ.')
    rows = measure(masks)
    out.mkdir(parents=True, exist_ok=True)
    np.save(out / 'mask.npy', masks)
    Image.fromarray(roi).save(out / 'image.png')
    overlay(roi, masks, rows).save(out / 'overlay.png')
    weight = Path(str(model.pretrained_model))
    meta = dict(source='new Cellpose prediction', model='cpsam', parameters=parameters,
                device='cuda' if args.gpu else 'cpu', use_bfloat16=False,
                image_sha256=sha256(src), mask_sha256=sha256(out / 'mask.npy'),
                weights_sha256=sha256(weight) if weight.is_file() else None,
                elapsed_seconds=round(time.monotonic()-start, 2),
                versions={name: importlib.metadata.version(name) for name in ['cellpose','torch','numpy','scikit-image','tifffile']},
                counts=dict(all=len(rows), kept=sum(r['kept'] for r in rows)))
    (out / 'prediction_metadata.json').write_text(json.dumps(meta, indent=2)+'\n', encoding='utf-8')
    case = dict(id=args.case+'-new', image='image.png', mask_file='mask.npy',
                provenance='New Cellpose 4.2.1 / cpsam inference; not ground truth',
                roi=[0,712,0,int(roi.shape[1])])
    (out / 'case.json').write_text(json.dumps(case, indent=2)+'\n', encoding='utf-8')
    print(json.dumps(meta, indent=2))


if __name__ == '__main__':
    main()
