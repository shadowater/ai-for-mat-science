# Logseq 演示数据集（derived from current AI4mat Lesson 7 datasets）

本目录是一个可直接用 **Logseq 文件图谱（File Graph）** 打开的演示集合；内容全部衍生自本项目当前真实处理过的数据：
`CO2 加氢制甲醇` 文献筛选、候选池统计、Top30 精读清单、CDCA 流程、PKMS 方法，以及课程中的真实附件（`催化剂分类.png`、`stats.json`、`top30.md`、样例 `savedrecs11.ciw.gz`）。

## 打开方式

1. 打开 Logseq（桌面端，建议使用支持 Markdown 文件图谱的版本）。
2. 选择 **Open a local directory / 打开本地目录**，选中本目录下的 `graph/` 文件夹。
3. 打开后进入日记页 `2026-12-19`（文件 `graph/journals/2026_12_19.md`），按下面的演示顺序操作。

> 若你的 Logseq 版本默认使用数据库图谱（DB Graph），可在新建图谱时选择 Markdown file graph / 导入 Markdown 文件目录；
> 图谱内容为标准 Markdown + Logseq 属性/块引用/查询块语法，不含个人隐私记录。

## 目录层级

```text
03-logseq-demo/
├── README.md
└── graph/
    ├── journals/
    │   └── 2026_12_19.md            # 日记主轴 + 查询块演示
    ├── pages/
    │   ├── AI4mat Lesson 7 Demo.md  # 索引页（双链/块引用/块内嵌）
    │   ├── 文献筛选流水线.md
    │   ├── CO2 加氢制甲醇.md
    │   ├── Top30 精读清单.md
    │   ├── 催化剂分类.md
    │   ├── CDCA 开发宪章.md
    │   └── 个人知识管理 PKMS.md
    ├── assets/
    │   ├── 催化剂分类.png            # 真实科研需求附件（衍生自 01-input）
    │   ├── stats.json               # 真实漏斗统计（衍生自 Story01 out/）
    │   ├── top30.md                 # 真实 Top30 清单（衍生自 Story01 out/）
    │   └── savedrecs11.ciw.gz       # 真实样例数据附件（78 条记录）
    └── whiteboards/
        └── literature-pipeline.edn  # 合法 Logseq tldraw 白板（:blocks 形状 + :pages 元数据；打开后显示漏斗流程）
```

## 最常用操作演示顺序

| 步 | 操作 | 在哪里看 |
| :-: | :--- | :--- |
| 1 | **日记主轴**：每天打开 `journals/YYYY_MM_DD.md`，今日主题与步骤自然串联 | `journals/2026_12_19.md` |
| 2 | **双链接**：点击 `[[…]]` 在页面之间跳转并查看 Linked References 反链 | `AI4mat Lesson 7 Demo.md` → `[[文献筛选流水线]]` 等 |
| 3 | **块的引用**：`((uuid))` 把一个块的内容引用到另一页（改一处，处处同步） | `AI4mat Lesson 7 Demo.md` 引用 `文献筛选流水线` 的漏斗块 |
| 4 | **块的内嵌**：`{{embed ((uuid))}}` 在原位置直接展开该块内容 | `AI4mat Lesson 7 Demo.md` 嵌入 `Top30 精读清单` 的说明块 |
| 5 | **高级查询语法**：`#+BEGIN_QUERY … #+END_QUERY` 在日记页按页面名前缀筛选页面 | `journals/2026_12_19.md` |
| 6 | **附件/file**：页面内相对路径引用 `../assets/…`，可点击查看图片/下载文件 | `CO2 加氢制甲醇.md`、`Top30 精读清单.md` |
| 7 | **白板**：打开 `literature-pipeline` 白板查看 14 个形状组成的文献流水线图（Logseq 白板的 `:blocks` + `:pages` EDN 格式） | `whiteboards/literature-pipeline.edn` |

## 内容衍生来源

| Logseq 内容 | 真实来源 |
| :--- | :--- |
| 漏斗数字 10 078 → 4 125 → 30；1634 / 417 / 41 | `01-story01-…/03-output/lit_triage_sop/out/stats.json` |
| Top30 精读清单与配额 10/4/5/4/4/3 | `01-story01-…/03-output/lit_triage_sop/out/top30.md` |
| 催化剂分类图 | `01-story01-…/01-input/科研需求/催化剂分类.png` |
| 样例原始数据（78 条） | `01-story01-…/01-input/原始数据集/savedrecs11.ciw.gz` |
| CDCA / PKMS 页面 | `04-slides/`、`00-skills/cdc-rules-simplified/` 的课程主题衍生 |

> 本演示图谱不含任何个人隐私或内部项目信息；如需清空演示痕迹，直接用 Logseq 新建图谱即可。
