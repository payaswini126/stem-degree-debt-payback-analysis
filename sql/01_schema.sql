-- MySQL 8 schema for the cleaned program table (data/processed/programs_debt_earnings.csv)
CREATE DATABASE IF NOT EXISTS payback_radar;
USE payback_radar;
CREATE TABLE IF NOT EXISTS programs (
  unitid      INT          NOT NULL,
  school      VARCHAR(160) NOT NULL,
  control     VARCHAR(32)  NOT NULL,         -- Public / Private, nonprofit / Private, for-profit / Foreign
  cip         CHAR(4)      NOT NULL,         -- 4-digit CIP field code
  field       VARCHAR(160) NOT NULL,
  credlev     TINYINT      NOT NULL,         -- 3 = bachelor's, 5 = master's
  credential  VARCHAR(32)  NOT NULL,
  completers  INT          NULL,
  debt_n      INT          NULL,
  debt_mdn    DECIMAL(10,0) NULL,            -- median federal debt at completion (USD)
  pay_month   DECIMAL(8,0) NULL,             -- 10-year standard monthly payment on that debt (USD)
  earn1_n     INT          NULL,
  earn1       DECIMAL(10,0) NULL,            -- median earnings 1 year after completion (USD)
  earn4       DECIMAL(10,0) NULL,            -- median earnings 4 years after completion (USD)
  earn5_nat   DECIMAL(10,0) NULL,
  family      VARCHAR(40)  NOT NULL,
  stem        BOOLEAN      NOT NULL,
  debt_years  DECIMAL(6,3) NULL,
  pay_share   DECIMAL(6,4) NULL,
  pass8       BOOLEAN      NULL,
  growth      DECIMAL(6,3) NULL,
  KEY idx_program (unitid, cip, credlev),   -- not unique: 2 rows repeat in the source file
  KEY idx_family (family, credlev),
  KEY idx_control (control)
);
-- LOAD DATA LOCAL INFILE 'data/processed/programs_debt_earnings.csv' INTO TABLE programs
--   FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"' IGNORE 1 LINES;
