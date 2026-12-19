# 环境探针落盘（R19）

> 执行时间：2026-12-13 17:09:27，执行者：DeepSeek V4.1 Flash（本会话）。目的：把 v2 声称的 duckdb 安装从「口头声明」变成可复核evidence。

## 1 · 命令与输出
```text
$ uv --version
uv 0.11.8 (Homebrew 2026-04-27 aarch64-apple-darwin)

$ uv venv /tmp/envprobe --python /opt/homebrew/opt/python@3.14/bin/python3.14
Using CPython 3.14.3 interpreter at: /opt/homebrew/opt/python@3.14/bin/python3.14
Creating virtual environment at: /tmp/envprobe
Activate with: source /tmp/envprobe/bin/activate

$ uv pip install --python /tmp/envprobe/bin/python --index-url https://pypi.tuna.tsinghua.edu.cn/simple duckdb openpyxl
Using Python 3.14.3 environment at: /private/tmp/envprobe
Resolved 3 packages in 284ms
Installed 3 packages in 14ms
 + duckdb==2.0.1
 + et-xmlfile==2.0.0
 + openpyxl==3.1.5

$ uv pip freeze --python /tmp/envprobe/bin/python
Using Python 3.14.3 environment at: /private/tmp/envprobe
duckdb==2.0.1
et-xmlfile==2.0.0
openpyxl==3.1.5

$ cat /tmp/envprobe/pyvenv.cfg
home = /opt/homebrew/opt/python@3.14/bin
implementation = CPython
uv = 0.11.8
version_info = 3.14.3
include-system-site-packages = false

$ /tmp/envprobe/bin/python -c "import duckdb, openpyxl; print(duckdb.__version__, openpyxl.__version__)"
2.0.1 3.1.5

# parquet 冒烟
parquet rows 2

# xlsx 冒烟（openpyxl 主路径）
xlsx sheet ['Sheet']

# 网络对照：直连 vs 清华源
curl: (28) Operation timed out after 8008 milliseconds with 61518 out of 3233408 bytes received
direct pypi: 200 7681 B/s
tuna: 200 269368 B/s
```

## 2 · 结论
- duckdb + openpyxl 在 Python 3.14（homebrew）venv 内可安装、可用；pip 直连 PyPI 在本机不可用，必须走国内源。
- pyvenv.cfg 与 freeze 输出即复核凭据；P1 的 `00_setup_env.sh` 会把同样内容写入 `.venv/ENV_EVIDENCE.txt`。
