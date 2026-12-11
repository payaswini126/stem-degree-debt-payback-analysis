"""Clean the Field-of-Study file into a tidy program-level table for STEM + comparison fields."""
import pathlib
import numpy as np
import pandas as pd

ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "Most-Recent-Cohorts-Field-of-Study.csv"
OUT = ROOT / "data" / "processed"

COLS = {
    "UNITID": "unitid", "INSTNM": "school", "CONTROL": "control", "CIPCODE": "cip", "CIPDESC": "field",
    "CREDLEV": "credlev", "CREDDESC": "credential", "IPEDSCOUNT2": "completers",
    "DEBT_ALL_STGP_EVAL_N": "debt_n", "DEBT_ALL_STGP_EVAL_MDN": "debt_mdn",
    "DEBT_ALL_STGP_EVAL_MDN10YRPAY": "pay_month", "EARN_COUNT_WNE_1YR": "earn1_n",
    "EARN_MDN_1YR": "earn1", "EARN_MDN_4YR": "earn4", "EARN_MDN_5YR_NAT": "earn5_nat",
}
FAMILY = {"11": "Computer Science & IT", "14": "Engineering", "15": "Engineering Technology",
          "26": "Biological Sciences", "27": "Math & Statistics", "40": "Physical Sciences"}
DATA_SCI = {"3070": "Data Science & Analytics", "3071": "Data Science & Analytics", "3008": "Data Science & Analytics"}
COMPARE = {"52": "Business (comparison)", "42": "Psychology (comparison)", "45": "Social Sciences (comparison)",
           "23": "English (comparison)", "50": "Arts (comparison)"}

df = pd.read_csv(RAW, usecols=list(COLS), dtype=str).rename(columns=COLS)
print("raw rows", len(df))
for c in ["completers", "debt_n", "debt_mdn", "pay_month", "earn1_n", "earn1", "earn4", "earn5_nat"]:
    df[c] = pd.to_numeric(df[c], errors="coerce")  # 'PS' / 'PrivacySuppressed' -> NaN
df["cip"] = df["cip"].str.zfill(4)
df["field"] = df["field"].str.rstrip(".")
df = df[df["credlev"].isin(["3", "5"])].copy()  # bachelor's + master's
df["cip2"] = df["cip"].str[:2]
df["family"] = df["cip"].map(DATA_SCI).fillna(df["cip2"].map(FAMILY)).fillna(df["cip2"].map(COMPARE))
df = df[df["family"].notna()].copy()
df["stem"] = ~df["family"].str.contains("comparison")
df["credential"] = df["credential"].str.replace("'s Degree", "'s", regex=False)
# headline metrics
df["debt_years"] = df["debt_mdn"] / df["earn1"]                 # median debt in years of first-year pay
df["pay_share"] = df["pay_month"] * 12 / df["earn1"]           # 10-yr standard payment as % of first-year pay
df["pass8"] = df["pay_share"] <= 0.08                          # Gainful-Employment style 8% annual D/E test
df["growth"] = df["earn4"] / df["earn1"] - 1
both = df.dropna(subset=["debt_mdn", "earn1"]).copy()
both["pass8"] = both["pass8"].astype("boolean")
both.loc[both["pay_share"].isna(), "pass8"] = pd.NA
print("programs (bachelor/master in scope)", len(df), "with debt+earnings", len(both))
df.to_csv(OUT / "programs_all.csv", index=False)
both.to_csv(OUT / "programs_debt_earnings.csv", index=False)
