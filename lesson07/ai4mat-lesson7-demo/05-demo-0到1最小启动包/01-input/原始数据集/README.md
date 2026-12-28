# 原始数据集（Web of Science 导出 ciw，gzip 全量保存）

- 来源：Web of Science 核心合集 Plain Text 导出，共 11 个文件，10 078 条记录（`savedrecs1–10` 各 1 000 条，`savedrecs11` 78 条）。
- 本目录保存 **11 个全量 `.ciw.gz`**（无损 gzip 压缩；解压后与原始 `.ciw` 的 sha256 完全一致）。
- 哈希清单见 [`SHA256SUMS.txt`](SHA256SUMS.txt)：同时登记解压后原件与 `.gz` 压缩件的 sha256。
- 原件在施工/重建全程只读，本目录仅做压缩副本，不修改任何记录。

## 课堂展示样例（10 条 · 用于展示 CIW 原始格式）

从 `savedrecs1.ciw.gz` 前 10 条记录原样抽出并做字段中文标注，放在同目录：

| 文件 | 内容 | 用途 |
| :--- | :--- | :--- |
| `sample_10_annotated.txt` | 10 条记录，**第 1 条逐字段中文标签**（如 `数据来源/文件名      FN ...`；中文标签为教学添加，不属于原始 CIW），并附第 2–10 条新增字段（AR/EA/EI/EY/HO/IS）说明；其余记录保持原始 CIW 格式 | 展示 CIW 原始格式并讲解每个两字母标签的含义 |

> 说明：原始 `.ciw` 是 WoS Plain Text 标签格式（每行 `标签 内容`，续行缩进 3 个空格，`ER` 表示一条记录结束）；标签如 `PT` 文献类型、`TI` 标题、`AB` 摘要、`PY` 年份、`DI` DOI、`UT` WoS 唯一入藏号等。

## 核对

```bash
# 校验 .gz 文件本身（对照 SHA256SUMS.txt 中 "# gzip archive sha256" 一节）
shasum -a 256 savedrecs*.ciw.gz
```

## 原样解压（重跑 Story01 全链前）

历史脚本 `20_load_to_duckdb.py` / `50_check.py` 默认从 `lit_triage_sop/../`（即 `03-output/`）读取
`savedrecs*.ciw`。需要重跑时，把 gz 解压到 `03-output/` 并核对原件哈希：

```bash
cd ../../../01-story01-1万篇文献筛选出top30/03-output
for f in ../../05-demo-0到1最小启动包/01-input/原始数据集/savedrecs*.ciw.gz; do
  gzip -dc "$f" > "$(basename "${f%.gz}")"
done
shasum -a 256 savedrecs*.ciw   # 对照 05-demo/01-input/原始数据集/SHA256SUMS.txt 中 "# Original uncompressed .ciw sha256"
# 跑完脚本后可删除解压出的临时 .ciw，保持演示包只存压缩件
```

本次重建已按上述流程验证：解压后 11 个哈希与历史 `01_原始数据说明.md` 全部一致，重建产物
`out/scored_for_hash.csv` sha256 = `367ded855ccbacce81280a8c337c6bbc5aaadec9023da33dbb5d2cae7143cc1c`。
