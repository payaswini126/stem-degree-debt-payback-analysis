"""Run every named query in sql/02_queries.sql on DuckDB and save the results as CSV."""
import pathlib, re
import duckdb

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "processed" / "sql_results"
OUT.mkdir(parents=True, exist_ok=True)
con = duckdb.connect()
con.execute(f"CREATE VIEW programs AS SELECT * FROM read_csv_auto('{ROOT / 'data/processed/programs_debt_earnings.csv'}', header=true)")
sql = (ROOT / "sql" / "02_queries.sql").read_text()
for name, body in re.findall(r"-- name: (\w+)\n(.*?;)", sql, flags=re.S):
    df = con.execute(body).fetchdf()
    df.to_csv(OUT / f"{name}.csv", index=False)
    print(f"{name}: {len(df)} rows")
