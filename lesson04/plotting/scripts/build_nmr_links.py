"""由随包 MOL 中的 atom-map ID 生成网页索引；不按 SMILES 顺序猜测编号。"""
import json
from pathlib import Path
import xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[1]

def build():
    result={}
    for case in json.loads((ROOT/'data/nmr.json').read_text(encoding='utf8')):
        lines=(ROOT/f"assets/{case['id']}.mol").read_text(encoding='utf8').splitlines()
        count=int(lines[3][:3])
        mapping={int(line[60:63]):i for i,line in enumerate(lines[4:4+count])}
        assert len(mapping)==count and 0 not in mapping
        svg=ET.parse(ROOT/f"assets/{case['id']}_structure.svg")
        classes={el.get('class') for el in svg.iter('{http://www.w3.org/2000/svg}ellipse')}
        for group in case['groups']:
            for atom_map in group['atom_maps']:
                assert f'atom-{mapping[atom_map]}' in classes
        result[case['id']]=mapping
    (ROOT/'data/structure_atom_indices.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf8')
    print('已核对 3 个结构的 MOL 编号与 SVG 高亮区域')
if __name__=='__main__':build()
