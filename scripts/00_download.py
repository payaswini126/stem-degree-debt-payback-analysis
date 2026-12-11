"""Download the latest College Scorecard Field-of-Study file (U.S. Department of Education, public domain)."""
import hashlib, pathlib, urllib.request, zipfile

URL = "https://ed-public-download.scorecard.network/downloads/Most-Recent-Cohorts-Field-of-Study_10152026.zip"
RAW = pathlib.Path(__file__).resolve().parents[1] / "data" / "raw"
RAW.mkdir(parents=True, exist_ok=True)
zp = RAW / "fos.zip"
csv = RAW / "Most-Recent-Cohorts-Field-of-Study.csv"
if not csv.exists():
    if not zp.exists():
        print("downloading", URL)
        urllib.request.urlretrieve(URL, zp)
    with zipfile.ZipFile(zp) as z:
        z.extractall(RAW)
print("sha256", hashlib.sha256(csv.read_bytes()).hexdigest()[:16], csv.stat().st_size, "bytes")
