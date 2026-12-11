"""Export compact JSON for the static dashboard in site/data/."""
import json, pathlib, shutil
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[1]
P = ROOT / "data" / "processed"; SQL = P / "sql_results"; OUT = ROOT / "site" / "data"; OUT.mkdir(parents=True, exist_ok=True)
df = pd.read_csv(P / "programs_debt_earnings.csv", dtype={"cip": str})
F = json.loads((ROOT / "reports" / "findings.json").read_text())
recs = lambda n: json.loads(pd.read_csv(SQL / f"{n}.csv").to_json(orient="records"))
summary = {k: F[k] for k in ["programs_in_file", "programs_in_scope", "programs_with_debt_and_earnings", "stem_programs",
                             "stem_bachelors", "stem_masters", "cs_masters_pass8", "bio_masters_pass8",
                             "r2_field_credential_control", "r2_plus_school", "usd_inr", "usd_inr_source"]}
summary.update({n: recs(n) for n in ["q01_overview", "q02_family_league", "q03_stem_fields_masters", "q04_within_field_spread",
                                     "q05_control_pass_rate", "q06_masters_premium_paired", "q07_growth_1_to_4_years",
                                     "q08_best_value_cs_masters", "q09_riskiest_stem_masters", "q10_biggest_cs_data_masters"]})
summary["pay_factor"] = round(float((df["pay_month"] / df["debt_mdn"]).median()), 5)
(OUT / "summary.json").write_text(json.dumps(summary, separators=(",", ":")))
# explorer: every STEM bachelor's/master's program with debt + earnings (compact rows)
s = df[df["stem"]].copy()
fams = sorted(s["family"].unique()); ctrls = sorted(s["control"].unique()); fields = sorted(s["field"].unique())
rows = [[r.school, ctrls.index(r.control), fields.index(r.field), fams.index(r.family), 1 if r.credlev == 5 else 0,
         None if pd.isna(r.completers) else int(r.completers), int(r.debt_mdn), int(r.earn1),
         None if pd.isna(r.earn4) else int(r.earn4)] for r in s.itertuples()]
(OUT / "programs.json").write_text(json.dumps({"cols": ["school", "control", "field", "family", "masters", "completers", "debt", "earn1", "earn4"],
                                                "families": fams, "controls": ctrls, "fields": fields, "rows": rows}, separators=(",", ":")))
print("summary", (OUT / "summary.json").stat().st_size, "programs", len(rows), (OUT / "programs.json").stat().st_size)
# charts used on the site
(ROOT / "site" / "charts").mkdir(exist_ok=True)
for png in (ROOT / "charts").glob("*.png"):
    shutil.copy(png, ROOT / "site" / "charts" / png.name)
