# Zotero 与参考文献：导出干净 bib、让 Agent 读你的文献库

[返回第五课](../README.md)

这份材料解决两件事：

1. 从 Zotero 导出的 `.bib` 里**去掉 `abstract`、本地 PDF 路径**等不需要的字段；
2. 让 Claude Code 之类的 Agent **直接搜索、阅读、引用你的 Zotero 库**（可选的进阶用法）。

投稿只需要的字段通常是：`author`、`title`、`journal`、`year`、`volume`、`pages`、`doi`。其余字段越多，bib 越难核对，也容易把本地路径带进公开仓库。

---

## 一、Zotero 桌面版 + Better BibTeX（推荐）

Zotero 自带的 BibTeX 导出器**没有**字段筛选功能，`abstract`、`file` 会原样导出。解决办法是装 **Better BibTeX（BBT）** 插件。

### 1. 安装插件

1. 打开 <https://retorque.re/zotero-better-bibtex/>，下载最新的 `.xpi` 文件；
2. 打开 Zotero：
   - Zotero 7：**工具 → 插件**（Tools → Plugins）；
   - Zotero 6：**工具 → 附加组件**；
3. 点右上角齿轮 → **Install Plugin From File…**（从文件安装插件）；
4. 选刚下载的 `.xpi`，重启 Zotero。

安装成功后，导出对话框里会多出 **Better BibTeX** 和 **Better BibLaTeX** 两种格式。

### 2. 设置“导出时忽略的字段”

1. Zotero → **编辑 → 设置**（macOS 是 Zotero → Settings）；
2. 左侧选 **Better BibTeX**；
3. 切到 **Export** 选项卡；
4. 找到 **Fields to omit from export**（有的版本叫 *Do not export these fields*），填入：

```text
abstract,file,keywords,note,annote
```

5. 关闭设置窗口，立即生效。

### 3. 导出

**导出整个分类**：右键分类 → **Export Collection…** → 格式选 **Better BibTeX**。

**导出选中条目**：选中条目 → 右键 → **Export Items…** → 格式选 **Better BibTeX**。

导出对话框里两个有用选项：

- **Keep updated**：勾选后，Zotero 里改了条目，bib 文件自动同步；
- **Export Notes**：不要勾，笔记会变成 `note` 字段。

### 4. 检查结果

导出的条目应该只剩：

```bibtex
@article{Keddie_1994,
  author  = {Keddie, J. L. and Jones, R. A. L. and Cory, R. A.},
  title   = {Size-Dependent Depression of the Glass Transition Temperature in Polymer Films},
  journal = {Europhysics Letters},
  year    = {1994},
  volume  = {27},
  pages   = {59--64},
  doi     = {10.1209/0295-5075/27/1/011}
}
```

如果还有 `abstract` 或 `file`，说明第 2 步的字段名没写对，或导出时选的是 Zotero 自带的 **BibTeX** 而不是 **Better BibTeX**。

### 5. citation key 为什么稳定

BBT 默认按 `作者_年份` 生成 key（如 `Keddie_1994`），条目改了也不会变，`\cite{}` 不会断。若需要固定某个 key，可在条目上右键 → Better BibTeX → **Pin Citation Key**。

---

## 二、不用桌面版：网页版导出 + 清理

如果只用 Zotero 网页版，没有 BBT，导出后字段会偏多。两条路：

### 路线 A：网页导出后清理

1. 网页版选中条目 → Export → BibTeX；
2. 用脚本删字段（需要 `pip install bibtexparser`）：

```python
import bibtexparser

with open("refs.bib", encoding="utf-8") as f:
    db = bibtexparser.load(f)

drop = {"abstract", "file", "keywords", "note", "annote"}
for entry in db.entries:
    for key in list(entry):
        if key.lower() in drop:
            del entry[key]

with open("refs_clean.bib", "w", encoding="utf-8") as f:
    bibtexparser.dump(db, f)
```

### 路线 B：DOI → Crossref 直接生成

只有 DOI 清单时，最干净：

```text
https://api.crossref.org/works/<DOI>
```

返回的 JSON 里有作者、期刊、卷、页、年份，脚本可以直接拼成 bib。课程里核对 DOI 用的就是这条接口。

---

## 三、zotero-mcp：让 Agent 读你的文献库（进阶）

项目：<https://github.com/54yyyu/zotero-mcp>（MIT，Python 3.10+）

它不是导出工具，而是把 Zotero 库接到 Claude、ChatGPT、Codex 等 Agent：

- 按标题、作者、标签、全文、语义搜索；
- 读元数据、BibTeX、PDF 全文和指定页；
- 按 DOI/URL/ISBN/BibTeX 添加条目；
- 读/写批注、笔记，管理分类和标签。

### 它仍然需要一个 Zotero 库

| 模式 | 是否需要桌面版 | 说明 |
|---|---|---|
| local | **需要** | Zotero 7+ 运行中，设置里允许本地通信，直接读 `zotero.sqlite` |
| web | 不需要 | 用 Zotero 网页 API，需要 API key 和 library ID |

### 安装

```powershell
uv tool install zotero-mcp-server
# 或
pip install zotero-mcp-server
```

### local 模式

1. 打开 Zotero 7 → 设置 → 高级 → 勾选 **Allow other applications on this computer to communicate with Zotero**；
2. 设置环境变量：

```powershell
$env:ZOTERO_LOCAL = "true"
```

local 模式默认只读；写入需要 Zotero 10 的 `zotero-mcp authorize-local`，或在旧版本上配合 web API 写入。

### web 模式

1. 打开 <https://www.zotero.org/settings/keys> 创建 API key（至少 Read 权限）；
2. 记下 user ID / group ID；
3. 设置：

```powershell
$env:ZOTERO_API_KEY = "你的 key"
$env:ZOTERO_LIBRARY_ID = "你的 library id"
$env:ZOTERO_LIBRARY_TYPE = "user"   # 或 group
```

### 在 Claude Code 里用 skill 而不是 MCP server

Claude Code 有 shell，官方建议装 **CLI skill**：它只在需要时加载，上下文开销小得多。

在项目根目录运行：

```powershell
zotero-mcp install-skill
```

它会检测 `.claude/`、`AGENTS.md` 等宿主目录，把 skill 写到 `.claude/skills/zotero-cli/`。之后可以直接说：

```text
在我的 Zotero 库里找关于 polymer dewetting 的文献，列 5 篇。
把 Keddie 1994 这条的 BibTeX 给我。
按 DOI 10.1021/ma060798s 把这篇加进我的库。
读一下这篇 PDF 的第 4 页，解释这个公式。
```

### 限制

- 它导出的 BibTeX 仍来自 Zotero 条目，`abstract`、`file` 可能还在；干净导出仍建议 BBT 或脚本清理；
- local 模式要求 Zotero 正在运行；
- API key 至少给 Read 权限即可，不要给 Write 除非确实需要；
- 条目元数据和 PDF 文本会进入模型上下文，未发表或受限文献先确认数据政策。

---

## 四、怎么选

| 目标 | 建议 |
|---|---|
| 只要一份干净的投稿 bib | Zotero 桌面版 + Better BibTeX |
| 没有桌面版 | 网页导出 + 清理脚本，或 DOI → Crossref |
| 想让 Agent 搜库、读 PDF、按页引用 | zotero-mcp 的 CLI skill |
| 课堂演示时间有限 | 只讲 BBT；zotero-mcp 作为扩展阅读 |

## 五、检查清单

- [ ] 导出的 bib 里没有 `abstract`、`file`；
- [ ] 每条都有 `doi`，并用 Crossref 核对过卷、页、年份；
- [ ] citation key 稳定，正文 `\cite{}` 都能对上；
- [ ] 公开仓库里的 bib 不含本地路径或未发表信息。

## 参考链接

- Better BibTeX：<https://retorque.re/zotero-better-bibtex/>
- Zotero 网页 API key：<https://www.zotero.org/settings/keys>
- zotero-mcp：<https://github.com/54yyyu/zotero-mcp>
- Crossref API：<https://api.crossref.org/>
