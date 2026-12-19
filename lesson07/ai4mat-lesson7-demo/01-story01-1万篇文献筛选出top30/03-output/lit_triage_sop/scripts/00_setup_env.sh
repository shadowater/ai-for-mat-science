#!/usr/bin/env bash
# 第 0 步：建虚拟环境并安装依赖（国内网络必须走镜像源）。
# 用法：bash scripts/00_setup_env.sh
set -euo pipefail
cd "$(dirname "$0")/.."

INDEX="${PIP_INDEX_URL:-https://pypi.tuna.tsinghua.edu.cn/simple}"
PY="${PYTHON_BIN:-python3}"

echo "== 环境自检 =="
"$PY" -V
command -v uv >/dev/null 2>&1 && uv --version || echo "uv 未安装，回退到 python -m venv"

if [ ! -d .venv ]; then
  if command -v uv >/dev/null 2>&1; then
    uv venv .venv --python "$PY"
  else
    "$PY" -m venv .venv
  fi
fi

if command -v uv >/dev/null 2>&1; then
  uv pip install --python .venv/bin/python --index-url "$INDEX" -r requirements.txt
else
  .venv/bin/python -m pip install --index-url "$INDEX" -r requirements.txt
fi

{
  echo "# 环境证据 $(date '+%Y-%m-%d %H:%M:%S')"
  echo "# index: $INDEX"
  .venv/bin/python -V
  if command -v uv >/dev/null 2>&1; then uv pip freeze --python .venv/bin/python; else .venv/bin/python -m pip freeze; fi
  .venv/bin/python - <<'PY'
import duckdb, openpyxl
print("duckdb", duckdb.__version__, "| openpyxl", openpyxl.__version__)
c = duckdb.connect()
c.execute("create table t as select 1 a union all select 2")
c.execute("COPY t TO '/tmp/_envprobe.parquet' (FORMAT parquet)")
print("parquet smoke:", c.execute("select count(*) from '/tmp/_envprobe.parquet'").fetchone()[0])
PY
} | tee .venv/ENV_EVIDENCE.txt

echo "== 完成：用 .venv/bin/python 运行 scripts/10_*.py 起 =="
