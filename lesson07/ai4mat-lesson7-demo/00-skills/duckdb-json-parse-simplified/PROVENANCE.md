# Provenance · duckdb-json-parse-simplified

- 来源参考：本机 `~/.claude/skills/duckdb-json-parse/`（`SKILL.md` 与脚本经验；读取日期 2026-12-19）
- 原始 skill 未被修改；本目录为教学简化重写版。

## 保留的方法论主干

- JSON 即 text、保持 PostgreSQL 语法兼容（不用 DuckDB `STRUCT` 强转）
- 内存库 / 落盘库与 parquet 的分界思路
- 先探结构（DESCRIBE / 样本 / 覆盖率）再写 SQL 的探索四步
- `unnest` 矢量化、数组长度防御、常见坑与 CSV/JSON/Excel 读取套路

## 已剥离内容（面向课程去标记化）

- 内部数据封装模块与内部数据库连接辅助函数（含内部库名、ssh 隧道用法）
- 内部项目名称与内部行业案例（内部语料清洗示例等）
- 个人绝对路径、内部数据源地址与内部工具函数调用说明
- 与当前教学无关的私有依赖树假设

## 新增内容

- `scripts/demo_etl.py`：零外部依赖（仅 duckdb）的自包含最小示例，创建临时 JSONL → 投影 → 聚合 → parquet 读回断言
- 面向初学者的“Schema 先行 / 高频坑”补写与双引号保留字等示例
