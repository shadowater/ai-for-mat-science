# 单元 A：LaTeX 基础 45 分钟实操

[返回第五课](../README.md)

这一节不讲 TeX 历史，也不追求排版美学，只解决一件事：**看到一段 LaTeX 代码，知道它会长成什么样；自己想写时，能查到自己缺哪条命令。**

上课方式：教师打开这份 Markdown，学生在 VS Code 里打开 `trail.tex`，**跟着一段一段敲**，每敲完一段保存、编译、看 PDF。每段都给出“应看到什么”和“常见错误”，出错时按最后一张表查。

## 时间安排

| 时间 | 内容 | 敲完应看到 |
|---|---|---|
| 0–5 | 最小文档与编译 | 一页 PDF，一行字 |
| 5–10 | 文字、章节、字体 | 标题、粗体、斜体、`\LaTeX` 标志 |
| 10–15 | 常用宏包 | 编译通过，知道缺包怎么报错 |
| 15–27 | 数学模式 | 行内公式、编号公式、对齐、矩阵、单位 |
| 27–34 | 插图 | 一张带图注和图号的图 |
| 34–40 | 表格与交叉引用 | 三线表，正文能引用图表和公式 |
| 40–45 | 文献与化学式 | 参考文献列表，`\ce{}` 化学式 |

## 0. 最小文档（5 分钟）

打开 `trail.tex`，只保留骨架：

```latex
\documentclass{article}
\begin{document}
hello, everyone!
\end{document}
```

保存，按 `Ctrl+Alt+B` 编译。右侧或标签页出现 PDF，应看到一页只有一行字。

**常见错误**：`Missing \begin{document}` 通常是 `\documentclass` 后面少了 `\begin{document}`；`Undefined control sequence` 是命令拼错。

## 1. 文字、章节与字体（5 分钟）

```latex
\section{Introduction}
This is a paragraph. This is \textit{italic}, this is \textbf{bold}.

A new paragraph starts after a blank line.

\LaTeX{} is typeset with a logo. Use \textsf{sans serif} or \texttt{monospace}.
```

应看到：带编号的节标题、斜体、粗体、`LaTeX` 标志、无衬线/等宽字体。

- 空行分段，不是 `\\`；
- `\LaTeX{}` 后面加 `{}`，避免吞掉后面的空格；
- 章节编号由 LaTeX 自动生成，不要手写“1. 引言”。

## 2. 常用宏包（5 分钟）

宏包写在 `\documentclass` 之后、`\begin{document}` 之前：

```latex
\usepackage{amsmath}     % 数学
\usepackage{graphicx}   % 插图
\usepackage{booktabs}   % 三线表
\usepackage{siunitx}    % 单位
\usepackage{mhchem}     % 化学式
\usepackage{hyperref}   % 链接与书签
\usepackage{float}      % [H] 固定位置
\usepackage{caption}    % 图注格式
```

本课常用的就这几条。缺包时的报错是 `File 'xxx.sty' not found`；MiKTeX 一般会自动安装，装不上再查包名。

## 3. 数学模式（12 分钟）

### 行内与行间

```latex
行内：$\alpha$、$T_{\mathrm{g}}$、$M_w/M_n$。

行间：
\[
  E = mc^2
\]
```

- `$...$` 行内，`\[...\]` 行间；
- 变量斜体，单位与描述用正体：`T_{\mathrm{g}}`；
- 中文标点不要进公式。

### 编号公式与对齐

```latex
\begin{equation}
  k = A \exp\left(-\frac{E_a}{RT}\right)
  \label{eq:arrhenius}
\end{equation}

\begin{align}
  q_e &= \frac{q_m K_L C_e}{1 + K_L C_e} \\
  \frac{C_e}{q_e} &= \frac{1}{q_m K_L} + \frac{C_e}{q_m}
\end{align}
```

应看到：公式带编号，`align` 按等号对齐。`\label` 放在公式内部，后面用 `\eqref{eq:arrhenius}` 引用。


## 4. 插图（7 分钟）

把一张图放进 `figures/`，例如 `figures/fig1.pdf`：

```latex
\begin{figure}[htbp]
  \centering
  \includegraphics[width=0.7\textwidth]{figures/fig1}
  \caption{An example figure.}
  \label{fig:example}
\end{figure}

As shown in Figure~\ref{fig:example}, ...
```

应看到：图、图注、图号，正文引用显示为“Figure 1”。

- `width=0.7\textwidth` 控制宽度，单栏常用 8.3 cm，双栏 17.4 cm；
- 扩展名可省略，PDF/EPS/PNG/JPG 都行，**不要用截图**；
- `[htbp]` 让 LaTeX 自己找位置；要强制在这里用 `\usepackage{float}` 加 `[H]`；
- `Figure~\ref{}` 里的 `~` 是不换行空格。

## 5. 表格与三线表（6 分钟）

```latex
\begin{table}[htbp]
  \centering
  \caption{Processing conditions.}
  \label{tab:conditions}
  \begin{tabular}{lcc}
    \toprule
    Sample & Thickness (nm) & Stress (kPa) \\
    \midrule
    A & 88.0 & 44 \\
    B & 64.3 & 56 \\
    \bottomrule
  \end{tabular}
\end{table}
```

应看到：只有顶线、中线、底线，没有竖线。

- `lcc` 是列对齐：左、居中、居中；
- 每行末尾 `\\`，列之间 `&`；
- 表注放 `\caption`，表号自动生成。

## 6. 交叉引用（2 分钟，并入上一节）

```latex
\section{Results}\label{sec:results}
...
see Section~\ref{sec:results}, Figure~\ref{fig:example},
Equation~\eqref{eq:arrhenius}, and Table~\ref{tab:conditions}.
```

第一次编译后引用可能是 `??`，**再编译一次**就正常。这是 LaTeX 的两遍机制，不是代码错。

## 7. 参考文献（5 分钟）

新建 `refs_demo.bib`：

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

正文引用：

```latex
Thin films show a depressed glass transition temperature~\cite{Keddie_1994}.
```

文末：

```latex
\bibliographystyle{plain}
\bibliography{refs_demo}
```

用 `latexmk` 编译，它会自动跑 BibTeX。应看到正文 `[1]` 和文末参考文献表。

**常见错误**：`Citation ... undefined` 是没跑 BibTeX 或只编译一遍；`I couldn't open database file` 是 bib 文件名写错。

## 8. 化学式（3 分钟）

```latex
\ce{H2SO4}, \ce{Fe^{3+}}, \ce{CH3COOH}

\ce{A + B -> C}
```

应看到：下标、电荷、反应箭头都自动排好。

需要画结构式（键线式）时再用 `chemfig`，本课不展开；先掌握 `\ce{}` 足够写反应式和物种。

## 在线工具

不装 TeX 或不想手敲复杂结构时，先用这些工具生成代码，再粘回 `trail.tex`：

| 用途 | 链接 | 说明 |
|---|---|---|
| 在线 LaTeX 编辑器 | <https://www.overleaf.com> | 零安装，浏览器里直接编译；适合没装 MiKTeX 的同学。注意它与本地 Git 仓库不连通，不能替代版本控制练习。 |
| 在线公式编辑器 | <https://fxeditor.codecogs.com/home#equation-editor> | 点选符号或手写，生成 LaTeX 代码，粘贴到 `$...$` 或 `\[...\]` 里。适合记不住 `\left(`、矩阵、积分这类写法时。 |
| 在线表格生成器 | <https://www.tablesgenerator.com/latex_tables> | 粘贴 Excel/CSV 内容，生成 `tabular` 代码；可以勾选 `booktabs` 三线表样式。 |

用法建议：

- 公式先在编辑器里调好，再把生成的代码粘进正文，不要整段截图；
- 表格生成后，把 `\hline` 换成 `\toprule`、`\midrule`、`\bottomrule`，才是本课要求的三线表；
- Overleaf 上编译通过，不等于本地 MiKTeX 也能通过（宏包版本可能不同），最终以本地 PDF 为准。

## 收尾：出错怎么查

| 日志 | 含义 | 处理 |
|---|---|---|
| `Undefined control sequence` | 命令不认识 | 拼写、宏包 |
| `Missing $ inserted` | 数学符号在正文 | 补 `$` |
| `Missing } inserted` | 括号不配对 | 从报错行往上找 `{` |
| `Environment ... undefined` | 环境名错或没加载宏包 | 检查 `\begin{...}` |
| `File ... not found` | 图/文件路径错 | 检查路径与大小写 |
| `Citation ... undefined` | 没跑 BibTeX | 用 `latexmk` |
| `Overfull \hbox` | 只是警告 | 一般不致命 |

看日志的顺序：`Ctrl+Shift+M` 打开 Problems → 双击第一条 → 修完再编译。报错行指向 `\end{document}` 时，真正的问题通常在**前面**，从最近一个 `\begin` 往上找。

## 课后

把这一节的代码合并成一份 [basics_demo.tex](basics_demo.tex)（随课提供），对照检查自己漏了哪条命令。下一步再把这些片段搬进投稿工程：期刊要求、图宽、参考文献格式另见投稿流程讲义（整理中）。

同一篇稿件的三种模板版本和换刊步骤，见 [02_yu2023ms/格式转换说明.md](02_yu2023ms/格式转换说明.md)：achemso → ACS 官方模板 → RSC 模板。
