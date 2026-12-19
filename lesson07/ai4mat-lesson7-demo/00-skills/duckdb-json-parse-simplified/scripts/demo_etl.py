#!/usr/bin/env python3
"""自包含最小示例：JSONL → DuckDB（JSON 保持 text）→ 聚合 → parquet。

用法：python scripts/demo_etl.py
依赖：duckdb（pip install duckdb）
"""
import json
import tempfile
from pathlib import Path

import duckdb


def main():
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        src = td / "events.jsonl"
        records = [
            {"id": "u1", "payload": json.dumps({"name": "Ada", "meta": {"city": "Tianjin"}, "tags": ["a", "b"]}, ensure_ascii=False)},
            {"id": "u2", "payload": json.dumps({"name": "Bob", "meta": {"city": "Chengdu"}, "tags": ["a"]}, ensure_ascii=False)},
            {"id": "u3", "payload": json.dumps({"name": "Cid", "meta": {"city": "Tianjin"}, "tags": []}, ensure_ascii=False)},
        ]
        src.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in records) + "\n", encoding="utf-8")

        con = duckdb.connect()
        print("== Step 0 · Schema ==")
        print(con.execute("DESCRIBE SELECT * FROM read_json_auto(?, format='newline_delimited')", [str(src)]).fetchall())

        print("== 投影（JSON 保持 text）==")
        rows = con.execute("""
            SELECT id,
                   json_extract_string(payload, '$.name') AS name,
                   json_extract_string(payload, '$.meta.city') AS city
            FROM read_json_auto(?, format='newline_delimited')
            ORDER BY id
        """, [str(src)]).fetchall()
        print(rows)
        assert all(isinstance(r[1], str) for r in rows)

        print("== 聚合 + parquet ==")
        out = td / "clean.parquet"
        con.execute("""
            COPY (
              SELECT json_extract_string(payload, '$.meta.city') AS city,
                     count(*) AS n
              FROM read_json_auto(?, format='newline_delimited')
              GROUP BY 1 ORDER BY 2 DESC, 1
            ) TO ? (FORMAT parquet)
        """, [str(src), str(out)])
        back = con.execute("SELECT * FROM read_parquet(?)", [str(out)]).fetchall()
        print(back)
        assert back == [("Tianjin", 2), ("Chengdu", 1)]
        print("demo_etl OK")


if __name__ == "__main__":
    main()
