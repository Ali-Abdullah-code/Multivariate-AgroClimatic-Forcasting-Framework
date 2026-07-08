<div align="center">

# Multivariate Agro-Climatic Forecasting Framework

### Statistical Analysis and Predictive Modeling for Agricultural Climate Data

<br/>

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Django](https://img.shields.io/badge/Django-4.2.7-092E20?style=for-the-badge&logo=django&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

<br/>

A full-stack web application that performs end-to-end multivariate statistical analysis on agro-climatic datasets — from CSV upload and column mapping to distribution fitting, confidence intervals, regression modeling, and real-time crop yield prediction.

</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Architecture](#project-architecture)
- [API Reference](#api-reference)
- [Statistical Methods](#statistical-methods)
- [Dataset](#dataset)
- [Getting Started](#getting-started)
- [File Upload Guide](#file-upload-guide)
- [What to Upload to GitHub](#what-to-upload-to-github)
- [Academic Context](#academic-context)
- [License](#license)

---

## Overview

MACFF is a full-stack statistical analysis platform designed for agro-climatic research. It accepts any CSV file containing climate and crop data, allows the user to map columns to five canonical variables, and runs a complete suite of statistical analyses — all computed server-side in Python with no statistical logic in the frontend.

**The five core variables:**

| Symbol | Variable       | Unit   | Distribution Fitted |
|--------|----------------|--------|---------------------|
| T      | Temperature    | °C     | Normal              |
| R      | Rainfall       | mm     | Gamma               |
| H      | Humidity       | %      | Beta                |
| W      | Wind Speed     | km/h   | Weibull             |
| Y      | Crop Yield Index | 0–100 | Empirical KDE      |

**Core design principle:** All mathematical computation is isolated in a single Python module (`statistical.py`). The React frontend is a pure visualization layer — it renders JSON responses and never performs statistical calculations.

---

## Features

### Descriptive Statistics

- Fifteen measures computed for each of the five variables simultaneously: Count, Mean, Median, Mode, Standard Deviation, Variance, Minimum, Maximum, Range, Q1, Q3, IQR, Skewness, Kurtosis, and Coefficient of Variation.
- Color-coded skewness indicators: symmetric, moderately skewed, or highly skewed.
- Per-variable interactive histograms rendered via Recharts BarChart with 15 bins.

### Probability Distribution Fitting

- Maximum Likelihood Estimation (MLE) via SciPy for all five variables.
- Fitted distributions: Normal, Gamma, Beta, Weibull, and Empirical KDE.
- Interactive PDF and CDF overlay charts (histogram bars + fitted curve).
- Domain-specific agronomic probabilities:
  - P(Drought) = P(Rainfall < 20 mm)
  - P(Excess Rain) = P(Rainfall > 200 mm)
  - P(High Humidity) = P(H > 80%)
  - P(Extreme Wind) = P(W > 50 km/h)
- Probability Calculator: compute P(X < a), P(X > a), or P(a < X < b) for any variable.
- Shapiro-Wilk normality test result for Temperature.

### Confidence Intervals

- Uses the t-distribution formula appropriate for unknown population variance: `CI = x̄ ± t(α/2, n-1) × (s / √n)`
- Supports 90%, 95%, and 99% confidence levels, recomputed on selection.
- Summary table with: Mean, Lower Bound, Upper Bound, Margin of Error, t-critical value, and sample size.
- Horizontal error bar chart rendered via Recharts BarChart with ErrorBar.

### Regression Analysis

**Simple Linear Regression** (`Y = β₀ + β₁·X`):
- User selects any of T, R, H, W as the single predictor.
- Scatter plot with overlaid regression line.
- Residual vs. Fitted values diagnostic plot.
- Full OLS output: R², Adjusted R², F-statistic, p-values, β₀, β₁, and standard error.

**Multiple Linear Regression** (`Y = β₀ + β₁T + β₂R + β₃H + β₄W`):
- Coefficients table with t-statistics, p-values, and significance stars.
- Model summary: R², Adjusted R², F-statistic, AIC, and BIC.
- Actual vs. Predicted line chart.

**Real-time Yield Prediction:**
- User inputs T, R, H, and W values.
- Returns a point estimate with 95% Prediction Interval and 95% Confidence Interval.

### Graphical Analysis

- **Time-Series Line Chart:** Monthly observations for all five variables with per-variable toggle controls.
- **Tukey Box Plots:** Custom SVG renderer showing whiskers, IQR box, median line, mean diamond, and outliers — rendered without a charting library.
- **Pearson Correlation Heatmap:** 5×5 color-coded matrix with pairwise correlation interpretation beneath.

### User Interface

- Cinematic dark theme with animated canvas rain-drop background.
- Animated page transitions using Framer Motion spring physics.
- Fully responsive layout with glassmorphism card components.
- Variable pill labels (T / R / H / W / Y) with consistent color coding throughout all views.

---

## Tech Stack

### Backend

| Technology              | Version   | Role                                                          |
|-------------------------|-----------|---------------------------------------------------------------|
| Python                  | 3.11+     | Runtime                                                       |
| Django                  | 4.2.7     | Web framework, ORM, migrations                                |
| Django REST Framework   | 3.14.0    | APIView, Response, parsers                                    |
| django-cors-headers     | 4.3.1     | Allow React (port 5173) to call Django (port 8000)            |
| NumPy                   | >= 2.0.0  | Array operations, percentiles, histograms                     |
| SciPy                   | >= 1.14.0 | Distribution fitting, CDF/PDF, Shapiro-Wilk, t-distribution   |
| Pandas                  | >= 2.2.0  | CSV loading, DataFrame operations, correlation matrix         |
| scikit-learn            | >= 1.5.0  | Supplementary LinearRegression and r2_score                   |
| statsmodels             | >= 0.14.2 | Full OLS regression with prediction intervals                 |
| SQLite                  | built-in  | Dataset metadata storage                                      |

### Frontend

| Technology    | Version  | Role                                                                      |
|---------------|----------|---------------------------------------------------------------------------|
| React         | 19.2.5   | UI component framework                                                    |
| Vite          | 8.0.10   | Build tool and development server                                         |
| Axios         | 1.16.0   | HTTP requests to the Django REST API                                      |
| Recharts      | 3.8.1    | Charts: LineChart, BarChart, ScatterChart, ComposedChart, ErrorBar        |
| Framer Motion | 12.x     | Page transition and entry animations                                      |
| Lucide React  | 1.x      | Icon library                                                              |

---

## Project Architecture

```
Browser (React SPA)            Django REST API               SQLite DB
      |                               |                           |
  Upload CSV ──── POST /api/upload/ ──> Save file to disk         |
      |                               |  > Create Dataset row ────>|
  Map Columns ── POST /api/mapping/ ──> Store col_map JSON ───────>|
      |                               |                           |
  View Stats ─── GET /api/descriptive/ ──> load_dataset() ──> statistical.py ──> JSON
  View Dists ─── GET /api/distributions/ ─> load_dataset() ──> statistical.py ──> JSON
  View Charts ── GET /api/charts/ ─────── load_dataset() ──> statistical.py ──> JSON
  View CIs ────── GET /api/confidence/ ── load_dataset() ──> statistical.py ──> JSON
  Regression ─── GET /api/regression/* ── load_dataset() ──> statistical.py ──> JSON
  Predict ──────── POST /api/predict/ ─── load_dataset() ──> statistical.py ──> JSON
```

### Folder Structure

```
Multivariate-AgroClimatic-Forcasting-Framework/
|
|-- punjab_agroclimatic_2015_2024.csv   <- Sample dataset (121 rows, 2015-2025)
|-- generate_dataset.py                 <- Script that generated the CSV
|-- .gitignore
|-- README.md
|
|-- macff-backend/                      <- Django REST API
|   |-- manage.py
|   |-- requirements.txt
|   |-- macff_backend/                  <- Django project configuration
|   |   |-- settings.py
|   |   |-- urls.py
|   |   `-- wsgi.py
|   `-- analysis/                       <- Core Django application
|       |-- models.py                   <- Dataset model
|       |-- serializers.py
|       |-- statistical.py              <- All statistical computation (536 lines, pure Python)
|       |-- views.py                    <- API endpoint handlers
|       `-- urls.py                     <- Route definitions
|
`-- macff-frontend/                     <- React + Vite SPA
    |-- package.json
    |-- vite.config.js
    |-- index.html
    `-- src/
        |-- main.jsx
        |-- App.jsx                     <- Route switching and global state management
        |-- api.js                      <- Axios instance (baseURL: localhost:8000/api)
        |-- index.css                   <- Full dark design system with CSS custom properties
        `-- components/
            |-- Navbar.jsx
            |-- Dashboard.jsx
            |-- UploadData.jsx
            |-- DescriptiveStats.jsx
            |-- DistributionPanel.jsx
            |-- Charts.jsx
            |-- ConfidencePanel.jsx
            `-- RegressionPanel.jsx
```

---

## API Reference

All endpoints are served at `http://localhost:8000/api/`.

| Method | Endpoint                                     | Description                                                    |
|--------|----------------------------------------------|----------------------------------------------------------------|
| POST   | `/api/upload/`                               | Upload a CSV file; returns column list and 10-row preview      |
| POST   | `/api/mapping/`                              | Save variable-to-column mapping to the database                |
| GET    | `/api/datasets/`                             | List the last 10 uploaded datasets                             |
| GET    | `/api/descriptive/?dataset_id=X`             | Fifteen descriptive statistics for all five variables          |
| GET    | `/api/distributions/?dataset_id=X`          | Fitted PDF/CDF curves and agronomic probabilities              |
| POST   | `/api/probability/`                          | Compute P(X < a), P(X > a), or P(a < X < b)                   |
| GET    | `/api/confidence/?dataset_id=X&level=0.95`  | t-distribution confidence intervals at the specified level     |
| GET    | `/api/charts/?dataset_id=X`                 | Time series, correlation matrix, and box plot data             |
| GET    | `/api/regression/simple/?dataset_id=X&predictor=T` | Simple OLS regression for a selected predictor         |
| GET    | `/api/regression/multiple/?dataset_id=X`    | Multiple OLS regression with all four predictors               |
| POST   | `/api/predict/`                              | Predict crop yield from T, R, H, W input values                |

### Example Request — Predict Crop Yield

```bash
curl -X POST http://localhost:8000/api/predict/ \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": 1, "T": 26.5, "R": 85.0, "H": 72.0, "W": 14.0}'
```

```json
{
  "predicted": 72.4821,
  "prediction_interval": {
    "lower": 58.1234,
    "upper": 86.8408
  },
  "confidence_interval": {
    "lower": 70.1923,
    "upper": 74.7719
  },
  "inputs": { "T": 26.5, "R": 85.0, "H": 72.0, "W": 14.0 }
}
```

---

## Statistical Methods

### 1. Descriptive Statistics

Fifteen measures per variable using NumPy and SciPy:

| # | Measure | Implementation |
|---|---------|---------------|
| 1 | Count | `len(data)` |
| 2 | Mean | `np.mean(data)` |
| 3 | Median | `np.percentile(data, 50)` |
| 4 | Mode | `scipy.stats.mode(data)` |
| 5 | Standard Deviation | `np.std(data, ddof=1)` |
| 6 | Variance | `np.var(data, ddof=1)` |
| 7 | Minimum | `np.min(data)` |
| 8 | Maximum | `np.max(data)` |
| 9 | Range | `max - min` |
| 10 | Q1 | `np.percentile(data, 25)` |
| 11 | Q3 | `np.percentile(data, 75)` |
| 12 | IQR | `Q3 - Q1` |
| 13 | Skewness | `scipy.stats.skew(data)` |
| 14 | Kurtosis | `scipy.stats.kurtosis(data)` |
| 15 | Coefficient of Variation | `(std / mean) × 100` |

### 2. Probability Distribution Fitting (MLE)

| Variable | Distribution | SciPy Function | Key Outputs |
|----------|-------------|----------------|-------------|
| Temperature (T) | Normal | `norm.fit()` | mu, sigma; Shapiro-Wilk result |
| Rainfall (R) | Gamma | `gamma.fit(floc=0)` | alpha, beta; P(drought), P(flood) |
| Humidity (H) | Beta | `beta.fit(floc=0, fscale=1)` | alpha, beta; P(H > 80%), P(H < 40%) |
| Wind Speed (W) | Weibull | `weibull_min.fit(floc=0)` | k, lambda; P(W > 50 km/h) |
| Crop Yield (Y) | Empirical KDE | `gaussian_kde()` | Bandwidth; CDF via `cumulative_trapezoid` |

### 3. Confidence Intervals

Uses the t-distribution for unknown population variance:

```
CI = x̄ ± t(α/2, n-1) × (s / √n)
```

Where `t_crit = scipy.stats.t.ppf(1 - α/2, df=n-1)`.

Supports 90%, 95%, and 99% confidence levels.

### 4. Ordinary Least Squares Regression (statsmodels)

- **Simple:** `Y = β₀ + β₁·X` — one predictor selected by the user.
- **Multiple:** `Y = β₀ + β₁T + β₂R + β₃H + β₄W` — all four predictors simultaneously.

Both models report: coefficients, standard errors, t-statistics, p-values, R², Adjusted R², F-statistic, AIC, and BIC.

### 5. Prediction and Confidence Intervals

The multiple regression model is re-fitted per request and uses `statsmodels.get_prediction()` to return:

- **Point estimate** — predicted Ŷ for the given inputs.
- **95% Prediction Interval** — bounds for a single new observation.
- **95% Confidence Interval** — bounds for the mean response at given inputs.

### 6. Graphical Analysis

- **Pearson Correlation Matrix:** computed via `pandas.DataFrame.corr()`.
- **Tukey Box Plots:** whiskers at ±1.5 × IQR; points beyond the fence are classified as outliers.
- **Time Series:** raw monthly data, subsampled to a maximum of 80 points for rendering performance.

---

## Dataset

The included sample dataset `punjab_agroclimatic_2015_2024.csv` simulates ten years of monthly agro-climatic observations for Punjab, Pakistan.

| Column | Statistical Model | Approximate Range |
|--------|-------------------|-------------------|
| Month | Date index (YYYY-MM) | 2015-01 to 2025-01 |
| Temperature_C | Seasonal sine wave + Normal noise | 5°C – 45°C |
| Rainfall_mm | Gamma-distributed with monsoon peak | 0 – 400 mm |
| Humidity_pct | Beta-scaled, seasonal shift | 20% – 98% |
| WindSpeed_kmh | Weibull × 15 + 5 | 2 – 60 km/h |
| CropYieldIndex | Weighted function of all four variables + noise | 10 – 100 |

**Rows:** 121 monthly observations (January 2015 – January 2025)

> You may substitute any CSV file containing real-world agro-climatic data. The column mapping interface allows assigning your actual column names to the T, R, H, W, and Y variables.

---

## Getting Started

### Prerequisites

- Python 3.11 or higher
- Node.js 18 or higher and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/Multivariate-AgroClimatic-Forecasting-Framework.git
cd Multivariate-AgroClimatic-Forecasting-Framework
```

### 2. Set Up the Backend

```bash
cd macff-backend

# Create and activate a virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

# Install all dependencies
pip install -r requirements.txt

# Apply database migrations
python manage.py migrate

# Start the development server
python manage.py runserver
```

The backend will be available at `http://localhost:8000`.

### 3. Set Up the Frontend

Open a second terminal:

```bash
cd macff-frontend

# Install Node dependencies
npm install

# Start the Vite development server
npm run dev
```

The frontend will be available at `http://localhost:5173`.

### 4. Open the Application

Navigate to `http://localhost:5173` in your browser, upload the sample CSV from the project root, and follow the column mapping step to begin analysis.

---

## File Upload Guide

### Using the Included Sample Dataset

1. Open `http://localhost:5173` in your browser.
2. Click **Upload Data** in the navigation sidebar.
3. Upload `punjab_agroclimatic_2015_2024.csv` from the project root.
4. Click **Auto-Detect** — the application will automatically map all five columns.
5. Click **Save Mapping and Continue**.
6. All analysis modules are now unlocked.

### Column Mapping for Custom Datasets

Your CSV must contain at least five numeric columns representing:

- A temperature measurement (°C or equivalent)
- A rainfall or precipitation measurement (mm or equivalent)
- A relative humidity measurement (%)
- A wind speed measurement (km/h or equivalent)
- A crop yield or productivity index (any numeric scale)

After uploading, use the mapping dropdowns to assign your column names to T, R, H, W, and Y.

---

## What to Upload to GitHub

### Files to Include

```
Multivariate-AgroClimatic-Forcasting-Framework/
|-- README.md
|-- .gitignore
|-- punjab_agroclimatic_2015_2024.csv
|-- generate_dataset.py
|
|-- macff-backend/
|   |-- manage.py
|   |-- requirements.txt
|   |-- macff_backend/
|   |   |-- settings.py
|   |   |-- urls.py
|   |   `-- wsgi.py
|   `-- analysis/
|       |-- __init__.py
|       |-- apps.py
|       |-- models.py
|       |-- serializers.py
|       |-- statistical.py
|       |-- views.py
|       |-- urls.py
|       `-- migrations/
|           |-- __init__.py
|           `-- 0001_initial.py
|
`-- macff-frontend/
    |-- package.json
    |-- package-lock.json
    |-- vite.config.js
    |-- eslint.config.js
    |-- index.html
    `-- src/
        |-- main.jsx
        |-- App.jsx
        |-- api.js
        |-- index.css
        `-- components/
            |-- Navbar.jsx
            |-- Dashboard.jsx
            |-- UploadData.jsx
            |-- DescriptiveStats.jsx
            |-- DistributionPanel.jsx
            |-- Charts.jsx
            |-- ConfidencePanel.jsx
            `-- RegressionPanel.jsx
```

### Files to Exclude

| Path | Reason |
|------|--------|
| `macff-backend/venv/` | Virtual environment — OS-specific, large |
| `macff-backend/db.sqlite3` | Local database — auto-created by `migrate` |
| `macff-backend/media/` | Uploaded CSV files — user-generated data |
| `macff-frontend/node_modules/` | NPM packages — reinstalled via `npm install` |
| `macff-frontend/dist/` | Production build output |
| `**/__pycache__/` | Python bytecode — auto-generated |
| `**/*.pyc` | Compiled Python files |
| `.env` | Environment variables and secrets |
| `walkthrough.md`, `temp.md` | Internal development notes |
| `capture_tests.py`, `run_tests.py` | Development test scripts |
| `doc_content.txt` | Raw documentation draft |
| `MACFF_Project_Document.docx` | Academic submission file |

All paths in the Exclude column are already covered by the existing `.gitignore`. To verify before pushing:

```bash
# Confirm what Git will track
git status

# Confirm what Git is ignoring
git status --ignored
```

---

## Academic Context

This project was developed for **Probability and Statistics (Spring 2026)**. It provides a practical implementation of the following topics:

- **Descriptive Statistics:** Measures of central tendency, dispersion, and distributional shape.
- **Probability Distributions:** MLE fitting of Normal, Gamma, Beta, Weibull, and Kernel Density Estimation.
- **Inferential Statistics:** t-distribution confidence intervals for population means.
- **Hypothesis Testing:** Shapiro-Wilk normality test; F-test for regression significance.
- **Regression Analysis:** Simple and multiple OLS with full diagnostic output from statsmodels.
- **Statistical Prediction:** Point estimates with prediction and confidence intervals for new observations.
- **Data Visualization:** Time-series trends, Tukey box plots, correlation heatmaps, and PDF/CDF overlays.

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

<div align="center">

Built with Django and React

**[Back to Top](#multivariate-agro-climatic-forecasting-framework)**

</div>
