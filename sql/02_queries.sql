-- Payback Radar: analysis queries (run on DuckDB by scripts/02_run_sql.py; standard SQL, MySQL 8 compatible except MEDIAN/QUANTILE helpers)
-- name: q01_overview
SELECT CASE WHEN stem THEN 'STEM' ELSE 'Non-STEM comparison' END AS group_name, credential,
       COUNT(*) AS programs, SUM(completers) AS completers,
       MEDIAN(debt_mdn) AS median_debt, MEDIAN(earn1) AS median_earn1, MEDIAN(earn4) AS median_earn4,
       ROUND(MEDIAN(debt_years), 3) AS median_debt_years,
       ROUND(AVG(CASE WHEN pass8 THEN 1.0 ELSE 0 END), 3) AS pass8_rate
FROM programs GROUP BY 1, 2 ORDER BY 2, 1;

-- name: q02_family_league
SELECT family, credential, COUNT(*) AS programs, MEDIAN(debt_mdn) AS median_debt, MEDIAN(earn1) AS median_earn1,
       MEDIAN(earn4) AS median_earn4, ROUND(MEDIAN(debt_years), 3) AS median_debt_years,
       ROUND(MEDIAN(pay_share), 4) AS median_pay_share, ROUND(AVG(CASE WHEN pass8 THEN 1.0 ELSE 0 END), 3) AS pass8_rate
FROM programs GROUP BY 1, 2 HAVING COUNT(*) >= 20 ORDER BY credential, median_debt_years;

-- name: q03_stem_fields_masters
SELECT cip, field, family, COUNT(*) AS programs, MEDIAN(debt_mdn) AS median_debt, MEDIAN(earn1) AS median_earn1,
       ROUND(MEDIAN(debt_years), 3) AS median_debt_years, ROUND(AVG(CASE WHEN pass8 THEN 1.0 ELSE 0 END), 3) AS pass8_rate
FROM programs WHERE stem AND credlev = 5 GROUP BY 1, 2, 3 HAVING COUNT(*) >= 15 ORDER BY median_debt_years;

-- name: q04_within_field_spread
SELECT family, credential, COUNT(*) AS programs,
       ROUND(QUANTILE_CONT(debt_years, 0.10), 3) AS p10_debt_years, ROUND(MEDIAN(debt_years), 3) AS p50_debt_years,
       ROUND(QUANTILE_CONT(debt_years, 0.90), 3) AS p90_debt_years,
       ROUND(QUANTILE_CONT(debt_years, 0.90) / NULLIF(QUANTILE_CONT(debt_years, 0.10), 0), 1) AS p90_p10_ratio
FROM programs WHERE stem GROUP BY 1, 2 HAVING COUNT(*) >= 20 ORDER BY credential, p90_p10_ratio DESC;

-- name: q05_control_pass_rate
SELECT control, credential, COUNT(*) AS programs, MEDIAN(debt_mdn) AS median_debt, MEDIAN(earn1) AS median_earn1,
       ROUND(MEDIAN(debt_years), 3) AS median_debt_years, ROUND(AVG(CASE WHEN pass8 THEN 1.0 ELSE 0 END), 3) AS pass8_rate
FROM programs WHERE stem GROUP BY 1, 2 HAVING COUNT(*) >= 10 ORDER BY credential, pass8_rate DESC;

-- name: q06_masters_premium_paired
WITH b AS (SELECT unitid, cip, family, debt_mdn, earn1 FROM programs WHERE stem AND credlev = 3),
     m AS (SELECT unitid, cip, debt_mdn, earn1 FROM programs WHERE stem AND credlev = 5)
SELECT b.family, COUNT(*) AS paired_programs,
       MEDIAN(m.earn1 - b.earn1) AS median_extra_pay, MEDIAN(m.debt_mdn) AS median_masters_debt,
       ROUND(MEDIAN(m.debt_mdn / NULLIF(m.earn1 - b.earn1, 0)), 2) AS years_of_premium_to_cover_debt,
       ROUND(AVG(CASE WHEN m.earn1 > b.earn1 THEN 1.0 ELSE 0 END), 3) AS share_masters_pays_more
FROM b JOIN m USING (unitid, cip) GROUP BY 1 HAVING COUNT(*) >= 10 ORDER BY median_extra_pay DESC;

-- name: q07_growth_1_to_4_years
SELECT family, credential, COUNT(*) AS programs, MEDIAN(earn1) AS median_earn1, MEDIAN(earn4) AS median_earn4,
       ROUND(MEDIAN(growth), 3) AS median_growth
FROM programs WHERE earn4 IS NOT NULL GROUP BY 1, 2 HAVING COUNT(*) >= 20 ORDER BY credential, median_growth DESC;

-- name: q08_best_value_cs_masters
SELECT school, control, field, completers, debt_mdn, earn1, ROUND(debt_years, 3) AS debt_years, ROUND(pay_share, 4) AS pay_share
FROM programs WHERE family IN ('Computer Science & IT', 'Data Science & Analytics') AND credlev = 5 AND completers >= 50
ORDER BY debt_years ASC, earn1 DESC LIMIT 10;

-- name: q09_riskiest_stem_masters
SELECT school, control, field, completers, debt_mdn, earn1, ROUND(debt_years, 3) AS debt_years, ROUND(pay_share, 4) AS pay_share
FROM programs WHERE stem AND credlev = 5 AND completers >= 30
ORDER BY pay_share DESC LIMIT 10;

-- name: q10_biggest_cs_data_masters
SELECT school, control, field, completers, debt_mdn, earn1, earn4, ROUND(debt_years, 3) AS debt_years,
       CASE WHEN pass8 THEN 'pass' ELSE 'fail' END AS gainful_test
FROM programs WHERE family IN ('Computer Science & IT', 'Data Science & Analytics') AND credlev = 5
ORDER BY completers DESC LIMIT 15;
