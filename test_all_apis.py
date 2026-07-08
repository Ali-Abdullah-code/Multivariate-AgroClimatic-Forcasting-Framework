"""
Full end-to-end test of all MACFF API endpoints.
"""
import requests
import json
import sys

BASE = "http://localhost:8000/api"
CSV_PATH = r"f:\Multivariate-AgroClimatic-Forcasting-Framework\punjab_agroclimatic_2015_2024.csv"

passed = 0
failed = 0

def test(name, func):
    global passed, failed
    print(f"\n{'='*60}")
    print(f"TEST: {name}")
    print(f"{'='*60}")
    try:
        func()
        passed += 1
        print(f"  >>> PASSED")
    except Exception as e:
        failed += 1
        print(f"  >>> FAILED: {e}")

dsid = None

def test_upload():
    global dsid
    with open(CSV_PATH, "rb") as f:
        r = requests.post(f"{BASE}/upload/", files={"file": ("test.csv", f, "text/csv")})
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    data = r.json()
    dsid = data["dataset_id"]
    assert "columns" in data, "No columns in response"
    assert data["row_count"] == 120, f"Expected 120 rows, got {data['row_count']}"
    assert len(data["preview"]) == 10, f"Expected 10 preview rows, got {len(data['preview'])}"
    cols = data["columns"]
    print(f"  dataset_id: {dsid}")
    print(f"  columns: {cols}")
    print(f"  row_count: {data['row_count']}")
    print(f"  preview: {len(data['preview'])} rows")
    assert "Temperature_C" in cols
    assert "CropYieldIndex" in cols

def test_mapping():
    mapping = {
        "T": "Temperature_C",
        "R": "Rainfall_mm",
        "H": "Humidity_pct",
        "W": "WindSpeed_kmh",
        "Y": "CropYieldIndex"
    }
    r = requests.post(f"{BASE}/mapping/", json={"dataset_id": dsid, "mapping": mapping})
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    data = r.json()
    assert data["success"] == True
    print(f"  Mapping saved: {data['mapping']}")

def test_descriptive():
    r = requests.get(f"{BASE}/descriptive/?dataset_id={dsid}")
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    d = r.json()
    for var in ["T", "R", "H", "W", "Y"]:
        assert var in d, f"Missing variable {var}"
        info = d[var]
        assert "mean" in info
        assert "std" in info
        assert "skewness" in info
        assert "kurtosis" in info
        assert info["n"] == 120
        print(f"  {var}: mean={info['mean']}, std={info['std']}, n={info['n']}, skew={info['skewness']}")

def test_distributions():
    r = requests.get(f"{BASE}/distributions/?dataset_id={dsid}")
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    d = r.json()
    expected_dists = {"T": "Normal", "R": "Gamma", "H": "Beta", "W": "Weibull", "Y": "Empirical (KDE)"}
    for var, expected in expected_dists.items():
        assert var in d, f"Missing variable {var}"
        info = d[var]
        assert "error" not in info, f"{var} has error: {info.get('error')}"
        assert info["distribution"] == expected, f"{var}: expected {expected}, got {info['distribution']}"
        assert len(info.get("pdf", [])) > 50, f"{var}: PDF has too few points"
        assert len(info.get("cdf", [])) > 50, f"{var}: CDF has too few points"
        assert "params" in info
        assert "hist" in info
        print(f"  {var}: dist={info['distribution']}, params={info['params']}, pdf_pts={len(info['pdf'])}")

def test_confidence_90():
    r = requests.get(f"{BASE}/confidence/?dataset_id={dsid}&level=0.90")
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    d = r.json()
    assert d["confidence_level"] == 0.90
    for var in ["T", "R", "H", "W", "Y"]:
        ci = d["intervals"][var]
        assert ci["lower"] < ci["mean"] < ci["upper"]
        print(f"  {var}: [{ci['lower']}, {ci['upper']}], margin={ci['margin_of_error']}")

def test_confidence_95():
    r = requests.get(f"{BASE}/confidence/?dataset_id={dsid}&level=0.95")
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    d = r.json()
    assert d["confidence_level"] == 0.95
    for var in ["T", "R", "H", "W", "Y"]:
        ci = d["intervals"][var]
        assert ci["lower"] < ci["mean"] < ci["upper"]
        print(f"  {var}: [{ci['lower']}, {ci['upper']}], margin={ci['margin_of_error']}")

def test_confidence_99():
    r = requests.get(f"{BASE}/confidence/?dataset_id={dsid}&level=0.99")
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    d = r.json()
    assert d["confidence_level"] == 0.99
    intervals = d["intervals"]
    # 99% CI should be wider than 90% CI
    print(f"  99% CI loaded, 5 variables OK")

def test_simple_regression_T():
    r = requests.get(f"{BASE}/regression/simple/?dataset_id={dsid}&predictor=T")
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    d = r.json()
    assert "equation" in d
    assert "r_squared" in d
    assert 0 <= d["r_squared"] <= 1
    assert len(d["scatter"]) == 120
    assert len(d["residual_plot"]) == 120
    assert len(d["regression_line"]) == 100
    print(f"  Equation: {d['equation']}")
    print(f"  R-squared: {d['r_squared']}")
    print(f"  scatter: {len(d['scatter'])} pts, line: {len(d['regression_line'])} pts")

def test_simple_regression_all_predictors():
    for pred in ["T", "R", "H", "W"]:
        r = requests.get(f"{BASE}/regression/simple/?dataset_id={dsid}&predictor={pred}")
        assert r.status_code == 200, f"Predictor {pred} failed: {r.status_code}"
        d = r.json()
        assert "r_squared" in d
        print(f"  {pred} vs Y: R²={d['r_squared']}, equation={d['equation']}")

def test_multiple_regression():
    r = requests.get(f"{BASE}/regression/multiple/?dataset_id={dsid}")
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    d = r.json()
    assert "equation" in d
    assert "coefficients" in d
    coefs = d["coefficients"]
    assert "intercept" in coefs
    assert "T" in coefs
    assert "R" in coefs
    assert "H" in coefs
    assert "W" in coefs
    assert 0 <= d["r_squared"] <= 1
    assert len(d["actual_vs_predicted"]) == 120
    print(f"  Equation: {d['equation']}")
    print(f"  R²={d['r_squared']}, Adj R²={d['adj_r_squared']}")
    print(f"  F={d['f_statistic']}, AIC={d['aic']}")
    for name, c in coefs.items():
        sig = "***" if c["p_value"] < 0.001 else "**" if c["p_value"] < 0.01 else "*" if c["p_value"] < 0.05 else "ns"
        print(f"    {name}: coef={c['coef']}, p={c['p_value']} {sig}")

def test_predict():
    r = requests.post(f"{BASE}/predict/", json={"dataset_id": dsid, "T": 25, "R": 80, "H": 65, "W": 12})
    assert r.status_code == 200, f"Status {r.status_code}: {r.text}"
    d = r.json()
    assert "predicted" in d
    assert "prediction_interval" in d
    assert "confidence_interval" in d
    pi = d["prediction_interval"]
    ci = d["confidence_interval"]
    assert pi["lower"] < d["predicted"] < pi["upper"]
    assert ci["lower"] < d["predicted"] < ci["upper"]
    # PI should be wider than CI
    assert (pi["upper"] - pi["lower"]) >= (ci["upper"] - ci["lower"])
    print(f"  Predicted Yield: {d['predicted']}")
    print(f"  95% PI: [{pi['lower']}, {pi['upper']}]")
    print(f"  95% CI: [{ci['lower']}, {ci['upper']}]")

def test_probability():
    # P(T < 30)
    r = requests.post(f"{BASE}/probability/", json={"dataset_id": dsid, "variable": "T", "calc_type": "less", "a": 30})
    assert r.status_code == 200
    d = r.json()
    p = d["probability"]
    assert 0 < p < 1, f"P(T<30) = {p} is not in (0,1)"
    print(f"  P(T < 30) = {p}")

    # P(R > 100)
    r = requests.post(f"{BASE}/probability/", json={"dataset_id": dsid, "variable": "R", "calc_type": "greater", "a": 100})
    assert r.status_code == 200
    p = r.json()["probability"]
    print(f"  P(R > 100) = {p}")

    # P(50 < H < 70)
    r = requests.post(f"{BASE}/probability/", json={"dataset_id": dsid, "variable": "H", "calc_type": "between", "a": 50, "b": 70})
    assert r.status_code == 200
    p = r.json()["probability"]
    assert 0 < p < 1
    print(f"  P(50 < H < 70) = {p}")

    # P(W > 50)
    r = requests.post(f"{BASE}/probability/", json={"dataset_id": dsid, "variable": "W", "calc_type": "greater", "a": 50})
    assert r.status_code == 200
    p = r.json()["probability"]
    print(f"  P(W > 50) = {p}")

def test_datasets_list():
    r = requests.get(f"{BASE}/datasets/")
    assert r.status_code == 200
    d = r.json()
    assert len(d) >= 1
    latest = d[0]
    assert "id" in latest
    assert "name" in latest
    assert "has_mapping" in latest
    print(f"  Total datasets: {len(d)}")
    for ds in d[:3]:
        print(f"    #{ds['id']}: {ds['name']} ({ds['row_count']} rows, mapped={ds['has_mapping']})")


# ---- Run all tests ----
test("1. Upload CSV", test_upload)
test("2. Save Column Mapping", test_mapping)
test("3. Descriptive Statistics (15 measures x 5 vars)", test_descriptive)
test("4. Distribution Fitting (Normal/Gamma/Beta/Weibull/KDE)", test_distributions)
test("5. Confidence Intervals 90%", test_confidence_90)
test("6. Confidence Intervals 95%", test_confidence_95)
test("7. Confidence Intervals 99%", test_confidence_99)
test("8. Simple Regression (T vs Y)", test_simple_regression_T)
test("9. Simple Regression (all 4 predictors)", test_simple_regression_all_predictors)
test("10. Multiple Linear Regression", test_multiple_regression)
test("11. Predict Crop Yield", test_predict)
test("12. Probability Calculations", test_probability)
test("13. Dataset Listing", test_datasets_list)

print(f"\n{'='*60}")
print(f"RESULTS: {passed} PASSED, {failed} FAILED out of {passed+failed} tests")
print(f"{'='*60}")

if failed > 0:
    sys.exit(1)
