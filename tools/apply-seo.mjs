// Applies the SEO head block (shared seo-lib) to every page and writes robots.txt + sitemap.xml.
import fs from 'fs';
import { applyHead, sitemap, robots } from '/home/box/portfolio-builder/tools/seo/seo-lib.mjs';
const base = 'https://stem-degree-debt-payback-analysis.vercel.app/';
const site = { url: base, siteName: 'Payback Radar', kind: 'CreativeWork', label: 'Data Analyst project', themeColor: '#F6F5F1',
  desc: 'Data analysis of 5,186 real U.S. STEM programmes: median loan debt vs first-year pay, an 8% payment test, school spread and a rupee EMI calculator.',
  ogTitle: 'Payback Radar', ogSub: 'Will your STEM degree pay back the loan?',
  keywords: 'data analysis, education loan, STEM degree ROI, College Scorecard, debt to earnings, study abroad, Python, DuckDB, SQL, Pandas',
  codeRepository: 'https://github.com/payaswini126/stem-degree-debt-payback-analysis' };
const pages = [
  ['site/index.html', { url: base, title: 'Payback Radar: STEM Degree Debt vs Earnings Analysis', desc: site.desc }],
  ['site/explorer/index.html', { url: base + 'explorer/', name: 'STEM Programme Payback Explorer', title: 'STEM Programme Payback Explorer · Payback Radar', desc: "Search 5,186 U.S. STEM bachelor's and master's programmes by debt, first-year pay and payback, then see the loan EMI in rupees." }],
  ['site/404.html', { url: base + '404.html', title: 'Page not found · Payback Radar', desc: 'This page is not on the radar. Go back to the STEM debt vs earnings dashboard or the programme explorer.', robots: 'noindex, follow' }],
];
for (const [f, p] of pages) { applyHead(f, site, p); console.log(f, p.title.length, p.desc.length); }
fs.writeFileSync('site/sitemap.xml', sitemap([{ loc: base, pri: '1.0' }, { loc: base + 'explorer/', pri: '0.8' }]));
fs.writeFileSync('site/robots.txt', robots(base));
