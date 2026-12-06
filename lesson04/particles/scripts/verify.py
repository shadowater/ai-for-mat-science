"""Verify saved data and scientific measurement invariants without a model."""
import json
import math
import tempfile
from pathlib import Path

import numpy as np
from skimage.draw import disk
from measure import ROOT, measure, read_mask, run, sha256, artifact_sha256


def main():
    checks = []
    hashes = json.loads((ROOT / 'data/sha256.json').read_text(encoding='utf-8'))
    for name, digest in hashes.items():
        assert artifact_sha256(ROOT / 'data' / name) == digest, name
    checks.append(f'{len(hashes)} asset checksums')
    for item in json.loads((ROOT / 'data/manifest.json').read_text(encoding='utf-8')):
        path = ROOT / 'data' / item['file']
        case = json.loads(path.read_text(encoding='utf-8'))
        mask = read_mask(path.parent / case['mask_file'])
        rle = np.concatenate([np.full(n, v, dtype=mask.dtype) for v, n in case['rle']]).reshape(mask.shape)
        assert np.array_equal(rle, mask), 'Browser RLE must exactly match scientific mask'
        rows = measure(mask)
        assert len(rows) == case['counts']['all']
        assert sum(r['kept'] for r in rows) == case['counts']['kept']
        assert sum(r['area_px2'] for r in rows) == np.count_nonzero(mask)
        for got, expected in zip(rows, case['particles']):
            assert got['label'] == expected['label']
            assert got['area_px2'] == expected['area_px2']
            assert math.isclose(got['perimeter_px'], expected['perimeter_px'], rel_tol=1e-10)
        if (path.parent / 'prediction.tif').exists():
            meta = json.loads((path.parent / 'prediction_metadata.json').read_text(encoding='utf-8'))
            assert sha256(path.parent / 'prediction.tif') == meta['mask_sha256']
            assert sha256(path.parent / 'original.tif') == meta['image_sha256']
            assert np.array_equal(mask, read_mask(path.parent / 'prediction.tif'))
        checks.append(f'{item["id"]}: RLE, counts, areas, perimeters, provenance')
    toy = read_mask(ROOT / 'data/toy/mask.npy')
    rows = measure(toy, scale=.5, min_area=5)
    assert {r['label'] for r in rows if r['kept']} == {2, 7}
    p = next(r for r in rows if r['label'] == 2)
    assert p['area_px2'] == 12 and p['area_um2'] == 3
    assert math.isclose(p['equivalent_diameter_um'], 2*math.sqrt(3/math.pi))
    assert next(r for r in rows if r['label'] == 12)['excluded_reason'] == 'edge'
    assert next(r for r in rows if r['label'] == 42)['excluded_reason'] == 'small'
    assert len(measure(np.zeros((5,5),dtype=int))) == 0
    assert not measure(np.ones((5,5),dtype=int))[0]['kept']
    sparse = np.zeros((20,20), dtype=np.int64)
    sparse[0:2,0:2]=1000000;sparse[-2:,5:7]=8;sparse[5:7,:2]=9;sparse[5:7,-2:]=10;sparse[8:11,8:11]=42
    assert {r['label'] for r in measure(sparse) if r['kept']} == {42}
    circle=np.zeros((100,100),dtype=int);y,x=disk((50,50),25);circle[y,x]=1
    cp=measure(circle)[0];assert abs(cp['perimeter_px']/(2*math.pi*25)-1)<.05
    circle[45:55,45:55]=0;hole=measure(circle)[0]
    assert hole['area_px2']==cp['area_px2']-100 and hole['perimeter_px']>cp['perimeter_px']
    for bad in [np.ones((2,2),dtype=float),-np.ones((2,2),dtype=int),np.zeros((2,2,2),dtype=int)]:
        try:measure(bad)
        except ValueError:pass
        else:raise AssertionError('Invalid mask accepted')
    for scale in [0,-1,float('nan'),float('inf')]:
        try:measure(toy,scale)
        except ValueError:pass
        else:raise AssertionError('Invalid scale accepted')
    with tempfile.TemporaryDirectory() as tmp:
        sample=Path(tmp)/'line-endings.json'
        sample.write_bytes(b'{"value":1}\r\n')
        expected=artifact_sha256(sample)
        sample.write_bytes(b'{"value":1}\n')
        assert artifact_sha256(sample)==expected
        sample.write_bytes(b'{"value":2}\n')
        assert artifact_sha256(sample)!=expected
        binary=Path(tmp)/'binary.bin'
        binary.write_bytes(b'\r\n');digest=artifact_sha256(binary)
        binary.write_bytes(b'\n');assert artifact_sha256(binary)!=digest
        result=run(ROOT/'data/toy/case.json',Path(tmp),.5,True,5)
        assert result['counts']==dict(all=4,kept=2,removed=2)
        assert np.count_nonzero(read_mask(Path(tmp)/'filtered_mask.npy'))==28
        empty=run(ROOT/'data/toy/case.json',Path(tmp)/'empty',min_area=1e6)
        assert empty['counts']['kept']==0
    checks.append('Text newline normalization, changed-content detection, binary integrity, independent geometry, scale, sparse IDs, edges, holes, invalid inputs, exports, empty selection')
    (ROOT/'verification').mkdir(exist_ok=True)
    (ROOT/'verification/measurements.json').write_text(json.dumps({'status':'passed','checks':checks},indent=2)+'\n',encoding='utf-8')
    print('\n'.join(checks))


if __name__=='__main__':main()
