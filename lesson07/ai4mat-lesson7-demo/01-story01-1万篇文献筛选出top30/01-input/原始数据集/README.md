# 原始数据集（Web of Science 导出 ciw，gzip 全量保存）

- 来源：Web of Science 核心合集 Plain Text 导出，共 11 个文件，10 078 条记录（`savedrecs1–10` 各 1 000 条，`savedrecs11` 78 条）。
- 本目录保存 **11 个全量 `.ciw.gz`**（无损 gzip 压缩；解压后与原始 `.ciw` 的 sha256 完全一致）。
- 哈希清单见 [`SHA256SUMS.txt`](SHA256SUMS.txt)：同时登记解压后原件与 `.gz` 压缩件的 sha256。
- 原件在施工/重建全程只读，本目录仅做压缩副本，不修改任何记录。

## 核对

```bash
# 校验 .gz 文件本身（对照 SHA256SUMS.txt 中 "# gzip archive sha256" 一节）
shasum -a 256 savedrecs*.ciw.gz
```

## 原样解压（重跑 Story01 全链前）

历史脚本 `20_load_to_duckdb.py` / `50_check.py` 默认从 `lit_triage_sop/../`（即 `03-output/`）读取
`savedrecs*.ciw`。需要重跑时，把 gz 解压到 `03-output/` 并核对原件哈希：

```bash
cd ../../../03-output
for f in ../01-input/原始数据集/savedrecs*.ciw.gz; do
  gzip -dc "$f" > "$(basename "${f%.gz}")"
done
shasum -a 256 savedrecs*.ciw   # 对照 SHA256SUMS.txt 中 "# Original uncompressed .ciw sha256"
# 跑完脚本后可删除解压出的临时 .ciw，保持演示包只存压缩件
```

本次重建已按上述流程验证：解压后 11 个哈希与历史 `01_原始数据说明.md` 全部一致，重建产物
`out/scored_for_hash.csv` sha256 = `367ded855ccbacce81280a8c337c6bbc5aaadec9023da33dbb5d2cae7143cc1c`。
