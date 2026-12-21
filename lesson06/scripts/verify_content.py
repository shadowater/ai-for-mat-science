"""核对十四节双语公式/外链/章节数量及课堂文件相对路径。"""
import json,re
from pathlib import Path
from urllib.parse import unquote,urlsplit
ROOT=Path(__file__).resolve().parents[1]

def main():
    docs=sorted(ROOT.glob('6.*.md'))
    assert len(docs)==14,'课堂应为十四节'
    checks=[]
    for p in docs:
        zh=p.read_text(); en=(ROOT/'en'/p.name).read_text()
        display=lambda t:[re.sub(r'\\text\{[^}]*\}', '', eq) for eq in re.findall(r'\$\$(.*?)\$\$',t,re.S)]
        assert display(zh)==display(en),f'公式不一致：{p.name}'
        urls=lambda t:set(re.findall(r'\]\((https?://[^)]+)\)',t))
        assert urls(zh)==urls(en),f'来源链接不一致：{p.name}'
        assert len(re.findall(r'^### ',zh,re.M))==len(re.findall(r'^### ',en,re.M)),f'段落结构不一致：{p.name}'
        checks.append(p.name)
    files=docs+sorted((ROOT/'en').glob('*.md'))+[ROOT/'README.md',ROOT/'来源说明.md']
    broken=[]
    for p in files:
        for target in re.findall(r'\]\(([^)]+)\)',p.read_text()):
            url=urlsplit(target)
            if url.scheme or not url.path:continue
            if not (p.parent/unquote(url.path)).exists():broken.append([str(p.relative_to(ROOT)),target])
    assert not broken,f'本地链接缺失：{broken}'
    report={'bilingual_chapters':len(checks),'matching_display_equations':True,'matching_source_links':True,'matching_section_counts':True,'local_links':'passed','chapters':checks}
    (ROOT/'verification/content.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps(report,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
