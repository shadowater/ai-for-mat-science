"""Read the local teaching JSON, or submit a PDF using the official client.
读取本地教学 JSON，或通过官方客户端提交 PDF。--online 需要安装 UniParser-Tools。
"""
from collections import Counter
import argparse
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def read_key(path):
    # 密钥是访问服务的凭证：只读取，不打印，不写入结果。
    key = os.getenv('UniParser_API_KEY') or os.getenv('UNIPARSER_API_KEY')
    if key:
        return key
    for line in Path(path).read_text().splitlines():
        name, sep, value = line.strip().partition('=')
        if sep and name in ('UniParser_API_KEY', 'UNIPARSER_API_KEY'):
            return value.strip().strip('\"\'')
    raise ValueError('未找到 UniParser_API_KEY')

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--online', action='store_true')
    parser.add_argument('--env', default=str(ROOT.parents[1] / '.env'))
    parser.add_argument('--token', help='已有任务编号；超时后复用，避免重复提交')
    args = parser.parse_args()
    if not args.online:
        data = json.loads((ROOT/'data/polym17111505_parsed.json').read_text())
        print(data['provenance'])
        print('内容块数量：', len(data['items']))
        print('各类别数量：', dict(Counter(i['type'] for i in data['items'])))
        print('第 6 页单体 SMILES（人工转录；recognition_model 为接口标签，未实际运行 OCSR）：')
        for item in data['items']:
            if item['page']==6 and item['type']=='chemical_structure':
                print(' ',item['label'],item['smiles'])
        print('第 14 页 Table 5 杨氏模量：')
        for item in data['items']:
            if item['page']==14 and item['type']=='table':
                for row in item['structured_rows']:
                    print(f"  {row['sample_id']}: {row['youngs_modulus_GPa']} ± {row['youngs_modulus_uncertainty_GPa']} GPa")
        return
    from uniparser_tools.api.clients import UniParserClient
    from uniparser_tools.common.constant import ParseMode, ParseModeTextual
    client = UniParserClient(host='https://uniparser.dp.tech/', api_key=read_key(args.env))
    # API 是程序间交换数据的接口。token 是任务编号，用于取回同一任务。
    token = args.token
    if not token:
        result = client.trigger_file(file_path=str(ROOT/'polym17111505.pdf'),
                                     textual=ParseModeTextual.OCRHighQuality,
                                     table=ParseMode.OCRHighQuality, molecule=ParseMode.OCRFast)
        token = result['token']
        (ROOT/'data/uniparser_task.json').write_text(json.dumps({'token': token}))
    result = client.get_formatted(token, content=True, objects=True, pages_dict=True)
    # 原始服务结果单独保存，不能把本地人工转录伪装成 OCSR 识别。
    (ROOT/'data/uniparser_response.json').write_text(json.dumps(result, ensure_ascii=False, indent=2))

if __name__ == '__main__':
    main()
