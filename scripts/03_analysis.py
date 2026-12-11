"""Charts, a field-vs-school variance test (scikit-learn) and reports/findings.json."""
import json, pathlib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from sklearn.linear_model import Ridge
from sklearn.metrics import r2_score
from sklearn.model_selection import KFold
from sklearn.preprocessing import OneHotEncoder

ROOT = pathlib.Path(__file__).resolve().parents[1]
P = ROOT / "data" / "processed"
SQL = P / "sql_results"
CH = ROOT / "charts"; CH.mkdir(exist_ok=True)
df = pd.read_csv(P / "programs_debt_earnings.csv", dtype={"cip": str})
stem = df[df["stem"]].copy()
INK, BG = "#15131F", "#F6F5F1"
PAL = ["#A99BF0", "#DFFF3A", "#F26B5B", "#F9D65C", "#BDEFD5", "#6FA8F5", "#F7A8D8", "#2F8F83"]
plt.rcParams.update({"font.family": "DejaVu Sans", "axes.facecolor": BG, "figure.facecolor": BG, "axes.edgecolor": INK,
                     "axes.spines.top": False, "axes.spines.right": False, "font.size": 11})

# 1. family league (debt in years of first-year pay)
lg = pd.read_csv(SQL / "q02_family_league.csv")
fig, axes = plt.subplots(1, 2, figsize=(13, 6), sharex=True)
for ax, cred in zip(axes, ["Bachelor's", "Master's"]):
    d = lg[lg["credential"] == cred].sort_values("median_debt_years")
    cols = [PAL[0] if "comparison" in f else PAL[1] for f in d["family"]]
    ax.barh(d["family"].str.replace(" (comparison)", "*", regex=False), d["median_debt_years"], color=cols, edgecolor=INK, height=.7)
    ax.set_title(f"{cred}: median debt ÷ first-year pay", loc="left", fontweight="bold")
    ax.invert_yaxis()
axes[0].set_xlabel("years of first-year earnings (lower is better)"); axes[1].set_xlabel("years of first-year earnings")
fig.text(.01, .01, "* non-STEM comparison · Source: U.S. Dept. of Education College Scorecard, Field of Study file (Oct 2026)", fontsize=9)
fig.tight_layout(rect=(0, .03, 1, 1)); fig.savefig(CH / "01_family_league.png", dpi=130); plt.close(fig)

# 2. scatter debt vs earnings for STEM master's, coloured by family
fig, ax = plt.subplots(figsize=(11, 7))
m = stem[stem["credlev"] == 5]
for i, (fam, g) in enumerate(m.groupby("family")):
    ax.scatter(g["earn1"] / 1000, g["debt_mdn"] / 1000, s=np.clip(g["completers"].fillna(20), 15, 400) / 3, alpha=.75,
               color=PAL[i % len(PAL)], edgecolor=INK, linewidth=.5, label=fam)
x = np.linspace(20, 200, 50); ax.plot(x, x * .08 / (12 * 0.01137), color=PAL[2], lw=2, ls="--")  # 8% line (approx. 10-yr payment factor)
ax.text(158, 158 * .08 / (12 * .01137) - 16, "8% payment line", color=PAL[2], fontweight="bold")
ax.set_xlabel("median earnings 1 year after (US$ '000)"); ax.set_ylabel("median federal debt (US$ '000)")
ax.set_title("STEM master's programs: what you borrow vs what you earn", loc="left", fontweight="bold")
ax.legend(frameon=False, fontsize=9); fig.tight_layout(); fig.savefig(CH / "02_masters_scatter.png", dpi=130); plt.close(fig)

# 3. within-field spread
sp = pd.read_csv(SQL / "q04_within_field_spread.csv")
fig, ax = plt.subplots(figsize=(11, 6))
sp["label"] = sp["family"] + " · " + sp["credential"]
sp = sp.sort_values("p90_p10_ratio")
ax.hlines(sp["label"], sp["p10_debt_years"], sp["p90_debt_years"], color=INK, lw=6, alpha=.25)
ax.scatter(sp["p10_debt_years"], sp["label"], color=PAL[4], s=120, edgecolor=INK, zorder=3, label="best 10% of schools")
ax.scatter(sp["p50_debt_years"], sp["label"], color=PAL[3], s=120, edgecolor=INK, zorder=3, label="median")
ax.scatter(sp["p90_debt_years"], sp["label"], color=PAL[2], s=120, edgecolor=INK, zorder=3, label="worst 10% of schools")
ax.set_xlabel("debt ÷ first-year pay"); ax.legend(frameon=False)
ax.set_title("Same field, different school: the spread is 2-4x", loc="left", fontweight="bold")
fig.tight_layout(); fig.savefig(CH / "03_within_field_spread.png", dpi=130); plt.close(fig)

# 4. control
ct = pd.read_csv(SQL / "q05_control_pass_rate.csv")
fig, ax = plt.subplots(figsize=(10, 5))
piv = ct.pivot(index="control", columns="credential", values="pass8_rate").reindex(["Public", "Private, nonprofit", "Private, for-profit"])
piv.plot.bar(ax=ax, color=[PAL[5], PAL[6]], edgecolor=INK, rot=0, width=.7)
ax.set_ylabel("share passing the 8% payment test"); ax.set_ylim(0, 1)
ax.set_title("STEM programs passing an 8% debt-to-earnings test, by school type", loc="left", fontweight="bold")
ax.legend(frameon=False); fig.tight_layout(); fig.savefig(CH / "04_control_pass.png", dpi=130); plt.close(fig)

# 5. field vs school: how much of the payback variation does the field explain? (5-fold CV, Ridge)
d = stem.dropna(subset=["debt_years"]).copy(); d = d[d["debt_years"] > 0]
d["y"] = np.log(d["debt_years"]); d["key"] = d["cip"] + "|" + d["credlev"].astype(str)
kf = KFold(5, shuffle=True, random_state=42)
pred_a, pred_b = np.zeros(len(d)), np.zeros(len(d))
for tr, te in kf.split(d):
    a, b = d.iloc[tr], d.iloc[te]
    enc = OneHotEncoder(handle_unknown="ignore", min_frequency=5).fit(a[["key", "control"]])
    ma = Ridge(alpha=1.0).fit(enc.transform(a[["key", "control"]]), a["y"])
    pred_a[te] = ma.predict(enc.transform(b[["key", "control"]]))
    # school effect: mean residual of the school's OTHER programs in the training fold (target encoding)
    res = a["y"] - ma.predict(enc.transform(a[["key", "control"]]))
    school_eff = res.groupby(a["unitid"]).mean()
    pred_b[te] = pred_a[te] + b["unitid"].map(school_eff).fillna(0).values
r2_field = r2_score(d["y"], pred_a); r2_school = r2_score(d["y"], pred_b)
print(f"R2 field+credential+control={r2_field:.3f}  + school effect={r2_school:.3f}")

ov = pd.read_csv(SQL / "q01_overview.csv")
pr = pd.read_csv(SQL / "q06_masters_premium_paired.csv")
big = pd.read_csv(SQL / "q10_biggest_cs_data_masters.csv")
cs_m = stem[(stem["family"] == "Computer Science & IT") & (stem["credlev"] == 5)]
bio_m = stem[(stem["family"] == "Biological Sciences") & (stem["credlev"] == 5)]
F = {
    "programs_in_file": 223587, "programs_in_scope": int(len(pd.read_csv(P / "programs_all.csv", usecols=["cip"]))),
    "programs_with_debt_and_earnings": int(len(df)), "stem_programs": int(len(stem)),
    "stem_bachelors": int((stem["credlev"] == 3).sum()), "stem_masters": int((stem["credlev"] == 5).sum()),
    "overview": ov.to_dict("records"),
    "cs_masters_pass8": round(float(cs_m["pass8"].mean()), 3), "bio_masters_pass8": round(float(bio_m["pass8"].mean()), 3),
    "cs_masters_median_earn1": float(cs_m["earn1"].median()), "bio_masters_median_earn1": float(bio_m["earn1"].median()),
    "r2_field_credential_control": round(r2_field, 3), "r2_plus_school": round(r2_school, 3),
    "masters_premium": pr.to_dict("records"),
    "georgia_tech_vs_cmu": big[big["school"].str.contains("Georgia Institute|Carnegie Mellon")].to_dict("records"),
    "usd_inr": 92.7148, "usd_inr_source": "RBI reference rate valid from 10 Dec 2026",
}
(ROOT / "reports").mkdir(exist_ok=True)
(ROOT / "reports" / "findings.json").write_text(json.dumps(F, indent=2, default=float))
print(json.dumps({k: v for k, v in F.items() if not isinstance(v, list)}, indent=1))
