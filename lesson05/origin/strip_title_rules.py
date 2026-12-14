#!/usr/bin/env python3
"""去掉 Origin 导出的图外“孤立线段”（轴标题上/左的边框线）。

用法：
    python strip_title_rules.py <目录或 pdf...>

对每个 PDF：找出不属于坐标框、长度超过 20 pt 的黑色水平/竖直线段，用白色覆盖；
同名 PNG 按相同比例涂白。

判定方式：先由最长的四条水平/竖直线确定坐标框，框外的线段视为标题边框线。
不依赖固定坐标，换数据、换轴范围仍可用。
"""
from __future__ import annotations

import sys
from pathlib import Path

import fitz
from PIL import Image, ImageDraw


def find_rules(page: fitz.Page, tol: float = 1.0) -> list[fitz.Rect]:
    horiz, vert = [], []
    for dr in page.get_drawings():
        if dr.get("color") is None:  # 只处理描边，跳过填充
            continue
        r = dr["rect"]
        if r.height < 2 and r.width > 20:
            horiz.append(r)
        elif r.width < 2 and r.height > 20:
            vert.append(r)

    # 坐标框由最长的两条水平线和两条竖直线构成；标题边框线比它们短。
    frame_h = sorted(horiz, key=lambda r: r.width, reverse=True)[:2]
    frame_v = sorted(vert, key=lambda r: r.height, reverse=True)[:2]
    if len(frame_h) < 2 or len(frame_v) < 2:
        return []

    x0 = min(r.x0 for r in frame_v)
    x1 = max(r.x1 for r in frame_v)
    y0 = min(r.y0 for r in frame_h)
    y1 = max(r.y1 for r in frame_h)

    rules = []
    for r in horiz:
        if r.y0 < y0 - tol or r.y0 > y1 + tol:
            rules.append(r)
    for r in vert:
        if r.x0 < x0 - tol or r.x0 > x1 + tol:
            rules.append(r)
    return rules


def strip_png(png: Path, page_w: float, page_h: float, rules: list[fitz.Rect]) -> None:
    if not rules:
        return
    im = Image.open(png).convert("RGB")
    W, H = im.size
    sx, sy = W / page_w, H / page_h
    draw = ImageDraw.Draw(im)
    m = 2.0  # pt，与 PDF 覆盖范围一致
    for r in rules:
        draw.rectangle(
            [r.x0 * sx - m * sx, r.y0 * sy - m * sy,
             r.x1 * sx + m * sx, r.y1 * sy + m * sy],
            fill=(255, 255, 255),
        )
    im.save(png)


def process_pdf(pdf: Path) -> None:
    doc = fitz.open(pdf)
    page = doc[0]
    pw, ph = page.rect.width, page.rect.height
    rules = find_rules(page)
    for r in rules:
        page.draw_rect(
            fitz.Rect(r.x0 - 1, r.y0 - 1.5, r.x1 + 1, r.y1 + 1.5),
            color=None,
            fill=(1, 1, 1),
            overlay=True,
        )
    if rules:
        doc.saveIncr()
    doc.close()

    png = pdf.with_suffix(".png")
    if png.exists():
        strip_png(png, pw, ph, rules)
    print(f"{pdf.name}: removed {len(rules)} rule segment(s)")


def main() -> None:
    args = [Path(a) for a in sys.argv[1:]]
    if not args:
        print(__doc__)
        raise SystemExit(1)
    pdfs: list[Path] = []
    for a in args:
        pdfs.extend(sorted(a.glob("*.pdf")) if a.is_dir() else [a])
    for pdf in pdfs:
        process_pdf(pdf)


if __name__ == "__main__":
    main()
