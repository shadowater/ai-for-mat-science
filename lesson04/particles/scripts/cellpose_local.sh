#!/usr/bin/env bash
# 使用本课独立的 Python 环境和模型，不需要手动 activate。
set -euo pipefail
PARTICLES_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
export CELLPOSE_LOCAL_MODELS_PATH="$PARTICLES_ROOT/.cellpose/models"
export PYTHONNOUSERSITE=1
CELLPOSE_PYTHON="$PARTICLES_ROOT/.cellpose/venv/bin/python"
if [[ ! -x "$CELLPOSE_PYTHON" ]]; then
  echo '尚未部署 Cellpose 环境，请参阅 particles/环境配置.md。' >&2
  exit 1
fi
cd "$PARTICLES_ROOT"
if [[ $# -eq 0 ]]; then
  exec "$CELLPOSE_PYTHON" -m cellpose
fi
exec "$CELLPOSE_PYTHON" "$@"
