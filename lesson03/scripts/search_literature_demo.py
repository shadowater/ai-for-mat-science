"""Fetch Crossref metadata; compare exact words with a semantic-screening prompt.
获取 Crossref 元信息；对比字面匹配和按研究含义筛选。仅用 Python 标准库。
"""
import argparse
import json
import re
from urllib.request import urlopen, Request
from urllib.parse import urlencode, quote
from pathlib import Path

def fetch(path):
    with urlopen(Request('https://api.crossref.org/works'+path,
                        headers={'User-Agent': 'Lesson03-metadata-demo/1.0'}), timeout=30) as response:
        return json.load(response)['message']

def normalize(w):
    # 缺失值用 None，不能将“未查到”误写为零。
    return dict(title=' '.join(w.get('title', [])),
                authors=[' '.join([a.get('given',''),a.get('family','')]).strip() for a in w.get('author',[])],
                journal=' '.join(w.get('container-title',[])),
                year=w.get('published',{}).get('date-parts',[[None]])[0][0],doi=w['DOI'],
                abstract=w.get('abstract'),cited_by_count=w.get('is-referenced-by-count'),
                is_review=None, references=w.get('reference',[]),metadata_source='Crossref')

PROMPT = '''Read the title and available abstract. Decide whether the paper studies how
fluorinated polyimide molecular structure affects dielectric properties. Return include,
exclude, or uncertain, with quoted evidence. Missing abstracts imply uncertainty, not exclusion.
阅读标题和已有摘要：判断是否研究氟化聚酰亚胺分子结构对介电性能的影响。
返回纳入、排除或不确定，并引用依据。摘要缺失不能直接当作排除理由。'''

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--online', action='store_true', help='实时请求；默认离线演示')
    p.add_argument('--query',default='fluorinated polyimide')
    p.add_argument('--doi',default='10.3390/polym17111505')
    p.add_argument('--output',type=Path,default=Path(__file__).resolve().parents[1]/'data/literature_snowball_online.json')
    a=p.parse_args()
    if not a.online:
        local=Path(__file__).resolve().parents[1]/'data/literature_snowball_sample.json'
        data=json.loads(local.read_text(encoding='utf-8'))
        works=data['works']
        print('第一步：向 Agent 获取检索关键词/检索式（如 TS=(("fluorinated polyimide" OR polyimide) AND (modulus OR tensile OR dielectric))），手动从 Web of Science 检索并导出元信息。')
        print('第二步（离线演示）：基于导出的元信息（标题 + 摘要）进行筛选对比；除种子摘要外，abstract 为标注来源的教学概述。')
        print('关键词匹配：polyimide + modulus（包括复数形式）')
        for w in works:
            text=w['title']+' '+(w.get('abstract') or '')
            if re.search(r'\bpolyimides?\b',text,re.I) and re.search(r'\bmodulus\b',text,re.I):
                print('  命中：',w['doi'],w['title'])
        print('漏检：10.3390/polym17111505 的摘要写 E: 2.1–3.4 GPa，没有 modulus。')
        print('语义筛选：使用预先人工核对的标签，并非现场调用模型；core 是全文核对候选。')
        for w in works:
            if w['semantic_label'] in ('core','review'):
                print(' ',w['semantic_label'],w['doi'],w['screening_reason'])
        print('对比误检：')
        for w in works:
            if w['semantic_label']=='exclude': print(' ',w['doi'],w['screening_reason'])
        seed=next(w for w in works if w['doi']==data['seed_doi'])
        print('种子引用滚雪球：17 篇教学子集，并非全部参考文献')
        for ref in seed['references']:
            print(f"  [{ref['ref_number']}] {ref['title']} | {ref['journal']} {ref['year']} | {ref['doi']}")
        return
    seed=fetch('/'+quote(a.doi,safe=''))
    found=fetch('?'+urlencode({'query':a.query,'rows':19}))['items']
    works=list({w['DOI']:normalize(w) for w in [seed]+found}.values())
    # 正则表达式按字符模式匹配；它不能理解同义表达或推断研究目的。
    for w in works:
        w['keyword_match']=bool(re.search(r'fluorinat\w*.*polyimide|polyimide.*fluorinat',w['title'],re.I))
    a.output.write_text(json.dumps(dict(seed_doi=a.doi,works=works,semantic_screening_prompt=PROMPT),ensure_ascii=False,indent=2))
    print('已保存',len(works),'篇文献。参考文献列表可作为下一轮 DOI 查询输入。')

if __name__=='__main__':
    main()
