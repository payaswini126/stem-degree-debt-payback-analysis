# Payback Radar: Will your STEM degree pay back the loan?

**Data Analyst project** · Python · Pandas · DuckDB SQL · scikit-learn · Matplotlib · static dashboard on Vercel

Payback Radar compares what graduates of **5,186 real U.S. STEM degree programmes** borrowed with what they earned one year later. It answers one question a student should be able to see before signing an education loan: **how many years of salary will this debt cost me?**

![Payback Radar dashboard hero](docs/screenshots/dashboard-hero.png)

## Live demo

**https://stem-degree-debt-payback-analysis.vercel.app** (static site in `site/`. Import the repo on Vercel to publish it at this URL; the settings are below.)

- Dashboard: `/` (radar hero, findings, field league, school spread, school type, programme lists, rupee EMI calculator, charts, method)
- Programme explorer: `/explorer/` (search, filter and sort all 5,186 programmes, then click one to see its EMI in rupees)

## The problem

Razorpay's [Fix My Itch](https://razorpay.com/m/fix-my-itch/) list (Career) asks: *"Why do STEM students face education loan anxiety from unclear costs in 2026?"*

- India is the top sender of international students to the U.S.: **363,019 students in 2024/25**, and **74% of them study STEM** ([IIE Open Doors 2025](https://www.iie.org/news/open-doors-2025-press-release/)). 177,892 of them are graduate students.
- Indian banks' outstanding education loans reached about **₹1.5 lakh crore, up 14.8% year on year** ([Times of India, 20 Feb 2026, RBI data](https://timesofindia.indiatimes.com/business/india-business/edu-advances-hold-up-well-despite-visa-ai-headwinds/articleshow/128583490.cms)).
- A student choosing a programme sees a fee, not the payback. The data to judge payback exists at programme level, but it is buried in a 198 MB government file.

## Why it matters

The answer depends on the **programme**, not just the field. In this data, field + degree + school type explain only **half** of the variation in payback. A loan decision based on "CS pays well" misses a 2.5x gap between the best and worst CS master's programmes.

## Key findings

| # | Finding | Number |
|---|---|---|
| 1 | Median STEM master's graduate owes **0.40 years** of first-year pay ($37,500 debt vs $94,361 pay); non-STEM master's owe 0.49 years | 0.40 vs 0.49 |
| 2 | Share of programmes whose 10-year standard payment is ≤ 8% of first-year pay: **CS master's 92.8%**, **biology master's 31.4%** | 92.8% vs 31.4% |
| 3 | Fastest payback (master's): Engineering 0.28 years, Math & Statistics 0.30, Engineering Technology 0.32, CS & IT 0.38; slowest STEM: Biological Sciences 0.77 | league |
| 4 | Same field, different school: CS master's runs from 0.21 to 0.53 years (10th vs 90th percentile, 2.5x); biology master's 0.44 to 1.80 (4.1x) | 2.5x to 4.1x |
| 5 | Field + degree + school type explain **50%** of the variation in log debt-to-pay (ridge, 5-fold CV); adding a school effect lifts it to **60.5%** | R² 0.50 to 0.605 |
| 6 | Same school, same field: a CS master's earns **$19,577 more** in year one than the bachelor's (145 pairs); its median debt is covered by **1.5 years** of that premium; 94.5% of pairs pay more | +$19,577 |
| 7 | School type (STEM bachelor's passing the 8% test): public 92.0%, private nonprofit 75.8%, for-profit 46.3% | 92% vs 46% |
| 8 | Georgia Tech computer & information sciences master's: 3,014 graduates, $21,664 debt, $166,436 pay (0.13 years). Carnegie Mellon: $65,734 debt, $139,825 pay (0.47 years) | 0.13 vs 0.47 |

![Findings](docs/screenshots/findings.png)

## Approach

1. **Download** (`scripts/00_download.py`): College Scorecard *Most Recent Cohorts, Field of Study* file (U.S. Department of Education, release dated 15 Oct 2026, public domain), 223,587 rows of school × field (4-digit CIP) × credential.
2. **Clean** (`scripts/01_clean.py`, Pandas): privacy-suppressed values ("PS") become missing; keep bachelor's and master's in 6 STEM families (CIP 11, 14, 15, 26, 27, 40) plus data science (CIP 30.08, 30.70, 30.71), and 5 non-STEM comparison families (business, psychology, social sciences, English, arts). 57,739 programmes, **14,841 with both debt and earnings** (5,186 STEM).
3. **Metrics**
   - *Debt ÷ pay* = median federal debt at completion ÷ median earnings of working graduates one year after completing.
   - *8% test* = 12 × the published 10-year standard monthly payment ÷ first-year earnings ≤ 8%, the annual debt-to-earnings line used by the U.S. Gainful Employment rule (here on first-year rather than third-year earnings).
4. **SQL** (`sql/02_queries.sql`, run on DuckDB by `scripts/02_run_sql.py`): 10 queries: overview, field league, STEM master's fields, within-field percentiles, school type, paired bachelor's vs master's premium, earnings growth to year 4, best value, riskiest and biggest programmes. `sql/01_schema.sql` is the MySQL 8 schema for the same table.
5. **Analysis** (`scripts/03_analysis.py`): Matplotlib charts and a scikit-learn ridge model that tests how much of payback the field explains vs the school (5-fold CV, school effect target-encoded from the school's other programmes in the training fold only).
6. **Dashboard** (`scripts/04_export_site.py` → `site/data/*.json`): plain HTML/CSS/JS, no build step.

## Charts

| | |
|---|---|
| ![STEM master's: debt vs earnings](charts/02_masters_scatter.png) | ![Within-field spread](charts/03_within_field_spread.png) |
| ![Field league](charts/01_family_league.png) | ![Pass rate by school type](charts/04_control_pass.png) |

## Dashboard screenshots

| Field league (pill toggle) | Same field, different school |
|---|---|
| ![Field league](docs/screenshots/field-league.png) | ![School spread](docs/screenshots/school-spread.png) |
| **Rupee EMI calculator** | **Programme explorer** |
| ![Rupee calculator](docs/screenshots/rupee-calculator.png) | ![Explorer](docs/screenshots/explorer.png) |

Mobile: ![Mobile hero](docs/screenshots/mobile.png)

## Results and impact

- A student can look up any of 5,186 U.S. STEM programmes and see debt, pay, debt ÷ pay and an 8% pass/fail tag in seconds, then convert an Indian loan into an EMI and a share of that programme's median pay (₹92.71 per US$, RBI reference rate, 10 Dec 2026).
- The analysis shows *where* the uncertainty is: half of payback is not explained by the field, so programme-level comparison matters more than "which branch pays".
- Biology and life-science master's are the riskiest STEM bets in this data (31.4% pass), while engineering, math and CS master's mostly pass.

## Data notes and limitations (honest caveats)

- **Real data, nothing synthetic.** Every number comes from the College Scorecard file or the cited sources.
- **Debt is federal loans only** (Stafford + Grad PLUS), which are capped by law, so it is a *floor*. International students cannot take U.S. federal loans and usually pay the full fee, so their real borrowing is higher. Many master's medians sit at $41,000, which is two years at the federal unsubsidised loan limit.
- **Earnings** are medians for U.S. federally aided graduates who are working, one year (and four years) after completion; they are not specific to international graduates.
- Small cohorts are privacy-suppressed in the source, so smaller programmes drop out.
- The rupee calculator uses your own loan amount and rate (defaults are illustrative, not a lender quote).

## Tech stack

Python 3 · Pandas · NumPy · DuckDB (SQL) · MySQL 8 schema · scikit-learn · Matplotlib · HTML/CSS/JavaScript · [Lenis](https://lenis.dev/) smooth scroll and [Motion](https://motion.dev/) (both from the jsDelivr CDN) · Vercel (static)

**Design and component credits:** headline blur-in and in-view reveals recreate [motion-primitives](https://motion-primitives.com/) *Text Effect* / *In View* (MIT) with Motion's `animate()` and `inView()`; the magnetic buttons and sliding pill toggle follow [21st.dev](https://21st.dev/) community patterns, rewritten in plain JS/CSS (no code copied). Radar hero, gauges and charts are my own.

## How to run

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
./run_all.sh                     # download (34 MB zip), clean, SQL, charts, site data
cd site && python -m http.server 8000   # open http://localhost:8000
```

Optional MySQL: `mysql < sql/01_schema.sql`, then load `data/processed/programs_debt_earnings.csv` (see the comment in the schema file).

## Repository layout

```
scripts/      00_download · 01_clean · 02_run_sql · 03_analysis · 04_export_site
sql/          01_schema.sql (MySQL 8) · 02_queries.sql (10 named queries, run on DuckDB)
data/raw/     (git-ignored) College Scorecard download
data/processed/  programs_all.csv · programs_debt_earnings.csv · sql_results/*.csv
charts/       Matplotlib PNGs          reports/findings.json
site/         static dashboard (index.html, explorer/, data/, charts/, SEO files)
vercel.json   static config (framework null, no build, outputDirectory "site")
```

## Deploying on Vercel

Import the repo on Vercel with the defaults: Framework Preset **Other**, Root Directory empty, no overrides, no environment variables. `vercel.json` sets `framework: null`, empty build/install commands and `outputDirectory: "site"`, and serves `robots.txt` as `text/plain` and `sitemap.xml` as `application/xml`. `.vercelignore` keeps the Python files out so Vercel never detects a Python project.

## Sources

- U.S. Department of Education, College Scorecard data: https://collegescorecard.ed.gov/data/ (Field of Study file `Most-Recent-Cohorts-Field-of-Study_10152026.zip`)
- Razorpay Fix My Itch: https://razorpay.com/m/fix-my-itch/
- IIE Open Doors 2025: https://www.iie.org/news/open-doors-2025-press-release/ and fact sheet https://opendoorsdata.org/wp-content/uploads/2025/11/OpenDoors_Country_Fact-Sheet_India-2025.pdf
- Times of India (RBI data), 20 Feb 2026: https://timesofindia.indiatimes.com/business/india-business/edu-advances-hold-up-well-despite-visa-ai-headwinds/articleshow/128583490.cms
- Reserve Bank of India reference rate (₹92.7148 per US$, 10 Dec 2026): https://www.rbi.org.in/home.aspx

---
Built by [Payaswini N](https://payaswini-portfolio-seven.vercel.app/) · [GitHub](https://github.com/payaswini126)
