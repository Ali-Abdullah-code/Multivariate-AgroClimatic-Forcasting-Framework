"""
statistical.py - Core Statistical Module for MACFF
All statistical computations are performed here. Views only call these functions.
"""

import numpy as np
import pandas as pd
from scipy import stats
from scipy.stats import (
    norm, gamma, beta as beta_dist, weibull_min, gaussian_kde,
    shapiro, t as t_dist
)
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score
import statsmodels.api as sm
import warnings
warnings.filterwarnings('ignore')


# ---------------------------------------------------------------------------
# 1. DESCRIPTIVE STATISTICS
# ---------------------------------------------------------------------------

def compute_descriptive_stats(df, col_map):
    """
    Compute 13 descriptive statistics for all 5 variables.
    col_map: {'T': col_name, 'R': col_name, 'H': col_name, 'W': col_name, 'Y': col_name}
    Returns dict keyed by variable symbol.
    """
    variables = ['T', 'R', 'H', 'W', 'Y']
    labels = {
        'T': 'Temperature (°C)',
        'R': 'Rainfall (mm)',
        'H': 'Humidity (%)',
        'W': 'Wind Speed (km/h)',
        'Y': 'Crop Yield Index'
    }
    result = {}
    for var in variables:
        col = col_map.get(var)
        if not col or col not in df.columns:
            continue
        data = df[col].dropna().astype(float).values
        n = len(data)
        q1, median, q3 = np.percentile(data, [25, 50, 75])
        iqr = q3 - q1
        sk = stats.skew(data)
        ku = stats.kurtosis(data)
        result[var] = {
            'label': labels[var],
            'n': int(n),
            'mean': round(float(np.mean(data)), 4),
            'median': round(float(median), 4),
            'mode': round(float(stats.mode(data, keepdims=True).mode[0]), 4),
            'std': round(float(np.std(data, ddof=1)), 4),
            'variance': round(float(np.var(data, ddof=1)), 4),
            'min': round(float(np.min(data)), 4),
            'max': round(float(np.max(data)), 4),
            'q1': round(float(q1), 4),
            'q3': round(float(q3), 4),
            'iqr': round(float(iqr), 4),
            'skewness': round(float(sk), 4),
            'kurtosis': round(float(ku), 4),
            'range': round(float(np.max(data) - np.min(data)), 4),
            'cv': round(float(np.std(data, ddof=1) / np.mean(data) * 100), 4) if np.mean(data) != 0 else 0,
            'raw_data': data.tolist()
        }
    return result


# ---------------------------------------------------------------------------
# 2. DISTRIBUTION FITTING
# ---------------------------------------------------------------------------

def _linspace(data, points=200):
    lo = float(np.min(data))
    hi = float(np.max(data))
    return np.linspace(lo, hi, points)


def fit_normal(data):
    """Fit Normal distribution to Temperature data."""
    mu, sigma = norm.fit(data)
    x = _linspace(data)
    pdf_vals = norm.pdf(x, mu, sigma).tolist()
    cdf_vals = norm.cdf(x, mu, sigma).tolist()
    stat, p_value = shapiro(data)
    return {
        'distribution': 'Normal',
        'params': {'mu': round(mu, 4), 'sigma': round(sigma, 4)},
        'x': x.tolist(),
        'pdf': pdf_vals,
        'cdf': cdf_vals,
        'shapiro_stat': round(float(stat), 4),
        'shapiro_p': round(float(p_value), 4),
        'is_normal': bool(p_value > 0.05)
    }


def fit_gamma(data):
    """Fit Gamma distribution to Rainfall data."""
    data_pos = data[data > 0]
    alpha, loc, beta = gamma.fit(data_pos, floc=0)
    x = np.linspace(0.01, float(np.max(data_pos)), 200)
    pdf_vals = gamma.pdf(x, alpha, loc=0, scale=beta).tolist()
    cdf_vals = gamma.cdf(x, alpha, loc=0, scale=beta).tolist()
    p_drought = float(gamma.cdf(20, alpha, loc=0, scale=beta))
    p_excess = float(gamma.sf(200, alpha, loc=0, scale=beta))
    dry_month_prob = float(np.sum(data == 0) / len(data))
    return {
        'distribution': 'Gamma',
        'params': {'alpha': round(alpha, 4), 'beta': round(beta, 4), 'loc': round(loc, 4)},
        'x': x.tolist(),
        'pdf': pdf_vals,
        'cdf': cdf_vals,
        'p_drought': round(p_drought, 4),
        'p_excess_rain': round(p_excess, 4),
        'dry_month_prob': round(dry_month_prob, 4),
        'expected_rainfall': round(alpha * beta, 4)
    }


def fit_beta(data):
    """Fit Beta distribution to Humidity data (scaled to [0,1])."""
    data_scaled = np.clip(data / 100.0, 1e-6, 1 - 1e-6)
    a, b, loc, scale = beta_dist.fit(data_scaled, floc=0, fscale=1)
    x_scaled = np.linspace(0.001, 0.999, 200)
    x_original = x_scaled * 100
    pdf_vals = (beta_dist.pdf(x_scaled, a, b) / 100).tolist()
    cdf_vals = beta_dist.cdf(x_scaled, a, b).tolist()
    p_high_humidity = float(beta_dist.sf(0.80, a, b))
    p_low_humidity = float(beta_dist.cdf(0.40, a, b))
    mean_h = (a / (a + b)) * 100
    var_h = (a * b / ((a + b) ** 2 * (a + b + 1))) * 10000
    return {
        'distribution': 'Beta',
        'params': {'alpha': round(a, 4), 'beta': round(b, 4)},
        'x': x_original.tolist(),
        'pdf': pdf_vals,
        'cdf': cdf_vals,
        'p_high_humidity': round(p_high_humidity, 4),
        'p_low_humidity': round(p_low_humidity, 4),
        'mean': round(mean_h, 4),
        'variance': round(var_h, 4)
    }


def fit_weibull(data):
    """Fit Weibull distribution to Wind Speed data."""
    data_pos = np.clip(data, 1e-6, None)
    k, loc, lam = weibull_min.fit(data_pos, floc=0)
    x = np.linspace(0.01, float(np.max(data_pos)) * 1.2, 200)
    pdf_vals = weibull_min.pdf(x, k, loc=0, scale=lam).tolist()
    cdf_vals = weibull_min.cdf(x, k, loc=0, scale=lam).tolist()
    p_extreme = float(weibull_min.sf(50, k, loc=0, scale=lam))
    from scipy.special import gamma as gamma_func
    mean_w = lam * gamma_func(1 + 1 / k)
    return {
        'distribution': 'Weibull',
        'params': {'k': round(k, 4), 'lambda': round(lam, 4)},
        'x': x.tolist(),
        'pdf': pdf_vals,
        'cdf': cdf_vals,
        'p_extreme_wind': round(p_extreme, 4),
        'mean_wind': round(mean_w, 4)
    }


def fit_empirical(data):
    """Fit empirical (KDE) distribution to Crop Yield Index."""
    kde = gaussian_kde(data)
    x = _linspace(data)
    pdf_vals = kde(x).tolist()
    # Also fit Normal for comparison
    mu, sigma = norm.fit(data)
    norm_pdf = norm.pdf(x, mu, sigma).tolist()
    # CDF via integration
    from scipy.integrate import cumulative_trapezoid
    cdf_raw = cumulative_trapezoid(kde(x), x, initial=0)
    cdf_norm = cdf_raw / cdf_raw[-1] if cdf_raw[-1] > 0 else cdf_raw
    return {
        'distribution': 'Empirical (KDE)',
        'params': {'bandwidth': round(float(kde.factor), 4), 'mu_normal': round(mu, 4), 'sigma_normal': round(sigma, 4)},
        'x': x.tolist(),
        'pdf': pdf_vals,
        'pdf_normal': norm_pdf,
        'cdf': cdf_norm.tolist()
    }


def fit_all_distributions(df, col_map):
    """Fit distributions for all 5 variables."""
    result = {}
    var_map = {
        'T': fit_normal,
        'R': fit_gamma,
        'H': fit_beta,
        'W': fit_weibull,
        'Y': fit_empirical
    }
    for var, fitter in var_map.items():
        col = col_map.get(var)
        if not col or col not in df.columns:
            continue
        data = df[col].dropna().astype(float).values
        try:
            result[var] = fitter(data)
            result[var]['raw_data'] = data.tolist()
            result[var]['hist'] = compute_histogram(data)
        except Exception as e:
            result[var] = {'error': str(e)}
    return result


def compute_histogram(data, bins=20):
    """Return histogram data as list of {x, count} dicts."""
    counts, bin_edges = np.histogram(data, bins=bins)
    return [
        {'x': round(float((bin_edges[i] + bin_edges[i + 1]) / 2), 4), 'count': int(counts[i])}
        for i in range(len(counts))
    ]


def compute_probability(var, params, calc_type, a=None, b=None):
    """
    Calculate probability for a given variable and distribution.
    calc_type: 'less', 'greater', 'between'
    """
    dist_map = {
        'T': ('normal', norm),
        'R': ('gamma', gamma),
        'H': ('beta', beta_dist),
        'W': ('weibull', weibull_min),
        'Y': ('normal', norm)  # fallback
    }
    dist_name, dist_obj = dist_map.get(var, ('normal', norm))
    try:
        if dist_name == 'normal':
            mu, sigma = params.get('mu', 0), params.get('sigma', 1)
            args = (mu, sigma)
            if calc_type == 'less':
                return float(dist_obj.cdf(a, *args))
            elif calc_type == 'greater':
                return float(dist_obj.sf(a, *args))
            else:
                return float(dist_obj.cdf(b, *args) - dist_obj.cdf(a, *args))
        elif dist_name == 'gamma':
            alpha, beta_p = params.get('alpha', 1), params.get('beta', 1)
            if calc_type == 'less':
                return float(gamma.cdf(a, alpha, scale=beta_p))
            elif calc_type == 'greater':
                return float(gamma.sf(a, alpha, scale=beta_p))
            else:
                return float(gamma.cdf(b, alpha, scale=beta_p) - gamma.cdf(a, alpha, scale=beta_p))
        elif dist_name == 'beta':
            al, be = params.get('alpha', 1), params.get('beta', 1)
            a_s = np.clip(a / 100.0, 0, 1) if a is not None else None
            b_s = np.clip(b / 100.0, 0, 1) if b is not None else None
            if calc_type == 'less':
                return float(beta_dist.cdf(a_s, al, be))
            elif calc_type == 'greater':
                return float(beta_dist.sf(a_s, al, be))
            else:
                return float(beta_dist.cdf(b_s, al, be) - beta_dist.cdf(a_s, al, be))
        elif dist_name == 'weibull':
            k, lam = params.get('k', 1), params.get('lambda', 1)
            if calc_type == 'less':
                return float(weibull_min.cdf(a, k, scale=lam))
            elif calc_type == 'greater':
                return float(weibull_min.sf(a, k, scale=lam))
            else:
                return float(weibull_min.cdf(b, k, scale=lam) - weibull_min.cdf(a, k, scale=lam))
    except Exception as e:
        return 0.0


# ---------------------------------------------------------------------------
# 3. CONFIDENCE INTERVALS
# ---------------------------------------------------------------------------

def compute_confidence_intervals(df, col_map, confidence=0.95):
    """Compute CI for all 5 variables at the given confidence level."""
    variables = ['T', 'R', 'H', 'W', 'Y']
    labels = {'T': 'Temperature', 'R': 'Rainfall', 'H': 'Humidity', 'W': 'Wind Speed', 'Y': 'Crop Yield Index'}
    alpha = 1 - confidence
    result = {}
    for var in variables:
        col = col_map.get(var)
        if not col or col not in df.columns:
            continue
        data = df[col].dropna().astype(float).values
        n = len(data)
        x_bar = np.mean(data)
        s = np.std(data, ddof=1)
        t_crit = t_dist.ppf(1 - alpha / 2, df=n - 1)
        margin = t_crit * (s / np.sqrt(n))
        result[var] = {
            'label': labels[var],
            'mean': round(float(x_bar), 4),
            'std': round(float(s), 4),
            'n': int(n),
            'lower': round(float(x_bar - margin), 4),
            'upper': round(float(x_bar + margin), 4),
            'margin_of_error': round(float(margin), 4),
            't_critical': round(float(t_crit), 4),
            'confidence_level': confidence
        }
    return result


# ---------------------------------------------------------------------------
# 4. REGRESSION ANALYSIS
# ---------------------------------------------------------------------------

def simple_linear_regression(df, col_map, predictor='T'):
    """
    Simple Linear Regression: Y = b0 + b1*X
    predictor: one of 'T', 'R', 'H', 'W'
    """
    x_col = col_map.get(predictor)
    y_col = col_map.get('Y')
    if not x_col or not y_col:
        return {'error': 'Invalid column mapping'}

    df_clean = df[[x_col, y_col]].dropna().astype(float)
    X = df_clean[x_col].values
    Y = df_clean[y_col].values

    X_sm = sm.add_constant(X)
    model = sm.OLS(Y, X_sm).fit()

    b0, b1 = model.params
    y_pred = model.fittedvalues
    residuals = model.resid

    x_range = np.linspace(X.min(), X.max(), 100)
    y_line = b0 + b1 * x_range

    scatter = [{'x': round(float(xi), 4), 'y': round(float(yi), 4)} for xi, yi in zip(X, Y)]
    regression_line = [{'x': round(float(xi), 4), 'y': round(float(yi), 4)} for xi, yi in zip(x_range, y_line)]
    residual_plot = [{'x': round(float(xi), 4), 'residual': round(float(ri), 4)} for xi, ri in zip(y_pred, residuals)]

    labels = {'T': 'Temperature (°C)', 'R': 'Rainfall (mm)', 'H': 'Humidity (%)', 'W': 'Wind Speed (km/h)'}

    return {
        'predictor': predictor,
        'predictor_label': labels.get(predictor, predictor),
        'b0': round(float(b0), 6),
        'b1': round(float(b1), 6),
        'r_squared': round(float(model.rsquared), 4),
        'adj_r_squared': round(float(model.rsquared_adj), 4),
        'p_value_b1': round(float(model.pvalues[1]), 6),
        'f_statistic': round(float(model.fvalue), 4),
        'f_pvalue': round(float(model.f_pvalue), 6),
        'std_error': round(float(model.bse[1]), 6),
        'n': int(len(Y)),
        'scatter': scatter,
        'regression_line': regression_line,
        'residual_plot': residual_plot,
        'equation': f'Y = {round(b0, 3)} + {round(b1, 3)} * {predictor}'
    }


def multiple_linear_regression(df, col_map):
    """
    Multiple Linear Regression: Y = b0 + b1*T + b2*R + b3*H + b4*W
    """
    predictors = ['T', 'R', 'H', 'W']
    y_col = col_map.get('Y')
    cols = {var: col_map.get(var) for var in predictors if col_map.get(var)}

    if not y_col or len(cols) < 4:
        return {'error': 'Insufficient columns'}

    df_clean = df[[y_col] + list(cols.values())].dropna().astype(float)
    Y = df_clean[y_col].values
    X_df = df_clean[list(cols.values())]
    X_sm = sm.add_constant(X_df)
    model = sm.OLS(Y, X_sm).fit()

    coefficients = {}
    param_names = ['intercept'] + list(cols.keys())
    params_arr = model.params.values
    bse_arr = model.bse.values
    tvalues_arr = model.tvalues.values
    pvalues_arr = model.pvalues.values
    for i, name in enumerate(param_names):
        coefficients[name] = {
            'coef': round(float(params_arr[i]), 6),
            'std_err': round(float(bse_arr[i]), 6),
            't_stat': round(float(tvalues_arr[i]), 4),
            'p_value': round(float(pvalues_arr[i]), 6)
        }

    residuals = model.resid.values.tolist()
    fitted = model.fittedvalues.values.tolist()
    actual_vs_pred = [
        {'actual': round(float(a), 4), 'predicted': round(float(p), 4)}
        for a, p in zip(Y, fitted)
    ]

    return {
        'coefficients': coefficients,
        'r_squared': round(float(model.rsquared), 4),
        'adj_r_squared': round(float(model.rsquared_adj), 4),
        'f_statistic': round(float(model.fvalue), 4),
        'f_pvalue': round(float(model.f_pvalue), 6),
        'aic': round(float(model.aic), 4),
        'bic': round(float(model.bic), 4),
        'n': int(len(Y)),
        'residuals': [round(r, 4) for r in residuals],
        'fitted_values': [round(f, 4) for f in fitted],
        'actual_vs_predicted': actual_vs_pred,
        'equation': (
            f"Y = {round(float(params_arr[0]), 3)} "
            f"+ {round(float(params_arr[1]), 3)}*T "
            f"+ {round(float(params_arr[2]), 3)}*R "
            f"+ {round(float(params_arr[3]), 3)}*H "
            f"+ {round(float(params_arr[4]), 3)}*W"
        )
    }


def predict_yield(df, col_map, T_val, R_val, H_val, W_val):
    """
    Predict Crop Yield Index using Multiple Linear Regression.
    Returns predicted value and 95% prediction interval.
    """
    predictors = ['T', 'R', 'H', 'W']
    y_col = col_map.get('Y')
    x_cols = [col_map.get(v) for v in predictors]

    df_clean = df[[y_col] + x_cols].dropna().astype(float)
    Y = df_clean[y_col].values
    X = df_clean[x_cols].values

    X_sm = sm.add_constant(X)
    model = sm.OLS(Y, X_sm).fit()

    x_new = np.array([[1, T_val, R_val, H_val, W_val]])
    pred = model.get_prediction(x_new)
    summary = pred.summary_frame(alpha=0.05)

    predicted = float(summary['mean'].iloc[0])
    pi_lower = float(summary['obs_ci_lower'].iloc[0])
    pi_upper = float(summary['obs_ci_upper'].iloc[0])
    ci_lower = float(summary['mean_ci_lower'].iloc[0])
    ci_upper = float(summary['mean_ci_upper'].iloc[0])

    return {
        'predicted': round(predicted, 4),
        'prediction_interval': {
            'lower': round(pi_lower, 4),
            'upper': round(pi_upper, 4)
        },
        'confidence_interval': {
            'lower': round(ci_lower, 4),
            'upper': round(ci_upper, 4)
        },
        'inputs': {'T': T_val, 'R': R_val, 'H': H_val, 'W': W_val}
    }


# ---------------------------------------------------------------------------
# 5. CHARTS DATA (time-series, correlation matrix, box plots)
# ---------------------------------------------------------------------------

def compute_charts_data(df, col_map):
    """
    Return data for the graphical analysis view:
    - time_series: list of {label, T, R, H, W, Y} per row
    - correlation: 5x5 Pearson correlation matrix
    - box_plots:   Tukey 5-number summary + mean + outliers per variable
    """
    variables = ['T', 'R', 'H', 'W', 'Y']
    avail = {var: col_map[var] for var in variables
             if col_map.get(var) and col_map[var] in df.columns}

    # Identify a date/label column (first column not in mapped variable columns)
    mapped_cols = set(avail.values())
    label_col = next((c for c in df.columns if c not in mapped_cols), None)

    # ── Time Series ─────────────────────────────────────────────────────────
    time_series = []
    for i, (_, row) in enumerate(df.iterrows()):
        point = {
            'index': i,
            'label': str(row[label_col]) if label_col else str(i + 1)
        }
        for var, col in avail.items():
            v = row[col]
            if pd.notna(v):
                point[var] = round(float(v), 4)
        time_series.append(point)

    # ── Correlation Matrix ───────────────────────────────────────────────────
    var_list = [v for v in variables if v in avail]
    col_list = [avail[v] for v in var_list]
    df_num = df[col_list].dropna().astype(float)
    corr_np = df_num.corr().values
    correlation = {
        'variables': var_list,
        'matrix': [[round(float(val), 4) for val in row] for row in corr_np]
    }

    # ── Box Plots (Tukey) ───────────────────────────────────────────────────
    box_plots = {}
    for var in variables:
        col = avail.get(var)
        if not col:
            continue
        data = df[col].dropna().astype(float).values
        q1, median, q3 = np.percentile(data, [25, 50, 75])
        iqr = q3 - q1
        lo_fence = q1 - 1.5 * iqr
        hi_fence = q3 + 1.5 * iqr
        whisker_low = float(np.min(data[data >= lo_fence]))
        whisker_high = float(np.max(data[data <= hi_fence]))
        outliers = [round(float(o), 4)
                    for o in data[(data < lo_fence) | (data > hi_fence)]]
        box_plots[var] = {
            'whisker_low':  round(whisker_low, 4),
            'q1':           round(float(q1), 4),
            'median':       round(float(median), 4),
            'mean':         round(float(np.mean(data)), 4),
            'q3':           round(float(q3), 4),
            'whisker_high': round(whisker_high, 4),
            'outliers':     outliers
        }

    return {
        'time_series': time_series,
        'correlation': correlation,
        'box_plots': box_plots
    }
