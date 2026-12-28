---
name: duckdb-json-parse-simplified
description: 基于 DuckDB 的本地数据清洗引擎（教学简化版）。把 CSV/XLSX/JSON/JSONL 等本地文件导入 DuckDB 进行矢量化处理；JSON 字段保持 text 类型，不转 struct，SQL 风格兼容 PostgreSQL。当用户提到“导入 CSV”“读取 JSON”“本地数据清洗”“unnest”“json_extract”“文件转表”“parquet”时触发。
---

# DuckDB 本地数据清洗引擎（教学简化版）

面向不会编程或不熟数据库的材料/化学/化工研究生：先摸清数据长什么样，再用 SQL 批量处理，最后把中间结果落成 parquet 以便复查。示例默认在本地离线运行，不需要任何 API Key。

## 核心原则

| 原则 | 说明 |
| :--- | :--- |
| **JSON 即 Text** | 用 `json_extract_string` / `->>` 提取字段，保持 `VARCHAR`/`TEXT`，**不要**把 JSON 转成 DuckDB `STRUCT`；SQL 风格与 PostgreSQL 兼容，后续迁移成本低 |
| **小数据内存跑** | `< 1 GB` 的数据用 `duckdb.connect()`（内存库）足够快 |
| **大数据落盘** | `> 1 GB` 或需要复用中间结果时，`duckdb.connect('data.duckdb')`，并把大结果 `COPY ... (FORMAT parquet)` |
| **矢量化优先** | `unnest` / SQL 聚合/窗口函数优先，避免 Python `for` 循环逐行解析 |
| **防御性边界** | 多层展开（嵌套数组）前先统计数组长度，防止行数爆炸 |
| **Schema 先行** | 写清洗脚本前先 `DESCRIBE` / 看样本，确认真实列名与类型，禁止猜字段名 |

## Step 0 · 探索四步（先看再写代码）

```python
import duckdb
con = duckdb.connect()                         # 内存库

# ① 有多少行 / 什么列
con.execute("SELECT count(*) FROM read_csv_auto('input/*.csv', all_varchar=true)").fetchall()
con.execute("DESCRIBE SELECT * FROM read_csv_auto('input/*.csv', all_varchar=true)").fetchall()

# ② 看一行原始骨架（JSON 保持 text）
row = con.execute("SELECT log_data FROM read_json_auto('input/raw.jsonl', format='newline_delimited') LIMIT 1").fetchone()
print(row[0])

# ③ 抽关键键名，生成投影 SQL
con.execute("""
  SELECT json_extract_string(log_data, '$.user.id') AS user_id,
         json_extract_string(log_data, '$.city')    AS city
  FROM read_json_auto('input/raw.jsonl', format='newline_delimited')
  LIMIT 5
""").fetchall()

# ④ 覆盖率：先统计空值/键是否存在，再决定清洗口径
con.execute("""
  SELECT count(*) AS total,
         count(*) FILTER (WHERE coalesce(json_extract_string(log_data, '$.desc'), '') <> '') AS has_desc
  FROM read_json_auto('input/raw.jsonl', format='newline_delimited')
""").fetchall()
```

> 数据量不大或字段规整时，也可用 `read_csv('file.csv')` / `read_json_auto('file.json')`；
> 全量原始文本先 `all_varchar=true` 读入，再显式 `CAST`，可避免自动类型推断把前导 0 或日期吃掉。

## 常用招式

### 1) CSV / XLSX / JSON → 表

```sql
-- CSV（自动识别分隔符与编码，全量先当文本）
CREATE TABLE raw AS SELECT * FROM read_csv_auto('data/export.csv', all_varchar=true);

-- Excel 某一页（需先 INSTALL/LOAD excel 扩展；离线环境可用 openpyxl 转 CSV 再读）
INSTALL excel; LOAD excel;
CREATE TABLE raw AS SELECT * FROM st_read('data/report.xlsx');

-- JSON / JSONL：字段保持 text
CREATE TABLE logs AS
SELECT * FROM read_json_auto('data/events.jsonl', format='newline_delimited');
```

### 2) JSON 字段投影（保持 PG 兼容）

```sql
SELECT id,
       json_extract_string(payload, '$.name')        AS name,
       json_extract_string(payload, '$.meta.city')   AS city
FROM logs;
```

### 3) 数组展开：先探长度再 unnest

```sql
-- 先看每个数组有多长，避免展开后内存爆炸
SELECT min(json_array_length(payload, '$.items')) AS min_len,
       max(json_array_length(payload, '$.items')) AS max_len
FROM logs;

-- 再展开成一行一个 item
SELECT id,
       unnest(from_json(payload, '["VARCHAR"]')) AS item
FROM logs
WHERE json_array_length(payload, '$.items') BETWEEN 0 AND 100;
```

### 4) 去重、窗口与落盘

```sql
-- 每个主键保留最新一条
CREATE TABLE clean AS
SELECT * EXCLUDE (rn)
FROM (
  SELECT t.*,
         row_number() OVER (PARTITION BY pk ORDER BY updated_at DESC) AS rn
  FROM raw t
) WHERE rn = 1;

-- 中间结果写 parquet（列式压缩，可被 pandas/polars/DuckDB 直接读）
COPY clean TO 'out/clean.parquet' (FORMAT parquet);
```

## 高频坑

| # | 坑 | 正确做法 |
| :-: | :--- | :--- |
| 1 | 把 pandas 写法搬进 DuckDB：逐行循环 `json.loads` | 一条 SQL 矢量化提取；大文件落 parquet |
| 2 | 把 JSON 直接 `::STRUCT` 或强转嵌套类型 | JSON 字段保持 text，用 `json_extract_string` 取标量 |
| 3 | `describe` 当列名触发语法错误 | 保留字/中文列名用双引号：`coalesce("describe",'')` |
| 4 | 自动类型推断吞前导 0 / 日期 | `read_csv_auto(..., all_varchar=true)` + 显式 `CAST` |
| 5 | 展开嵌套数组后行数暴涨 | 先 `json_array_length` 统计/过滤，再 `unnest` |
| 6 | 直接覆盖原始文件 | 原始数据只读；所有中间/最终结果写新目录，施工前后算 sha256 |

## 自包含最小示例

`scripts/demo_etl.py` 会创建临时样例 JSONL，演示：读 JSONL（保持 text）→ 抽字段 → 过滤 →
聚合 → 导出 parquet → 读回校验；不需要联网或额外数据文件。

```bash
python scripts/demo_etl.py
# 若使用项目虚拟环境：
.venv/bin/python scripts/demo_etl.py
```
