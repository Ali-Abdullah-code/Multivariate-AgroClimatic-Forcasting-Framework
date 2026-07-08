# import numpy as np
# import pandas as pd

# np.random.seed(42)
# n = 120  # 10 years monthly data (2015-2024)

# months = pd.date_range(start='2015-01', periods=n, freq='ME')

# # Temperature: Normal distribution, seasonal pattern
# t_seasonal = 20 + 12 * np.sin(2 * np.pi * np.arange(n) / 12 - np.pi / 2)
# temperature = t_seasonal + np.random.normal(0, 2, n)
# temperature = np.clip(temperature, 5, 45)

# # Rainfall: Gamma distribution, seasonal monsoon pattern
# r_base = np.where(
#     (np.arange(n) % 12).reshape(-1) >= 5,
#     np.where((np.arange(n) % 12).reshape(-1) <= 8, 80, 20),
#     15
# )
# rainfall = np.random.gamma(shape=1.5, scale=r_base * 0.7 + 5) 
# rainfall = np.clip(rainfall, 0, 400)

# # Humidity: Beta distribution (scaled to %)
# humidity_raw = np.random.beta(a=3, b=2, size=n)
# humidity_seasonal = humidity_raw * 60 + 25 + 10 * np.sin(2 * np.pi * np.arange(n) / 12)
# humidity = np.clip(humidity_seasonal, 20, 98)

# # Wind Speed: Weibull distribution
# wind_speed = np.random.weibull(a=2, size=n) * 15 + 5
# wind_speed = np.clip(wind_speed, 2, 60)

# # Crop Yield Index: function of the four variables + noise
# # Optimal T ~25°C, optimal R ~80mm, optimal H ~65%, optimal W ~12 km/h
# t_score = np.exp(-0.01 * (temperature - 25) ** 2)
# r_score = np.where(rainfall < 10, 0.3, np.exp(-0.0003 * (rainfall - 80) ** 2))
# h_score = np.exp(-0.005 * (humidity - 65) ** 2)
# w_score = np.exp(-0.002 * (wind_speed - 12) ** 2)

# yield_raw = 100 * (0.35 * t_score + 0.30 * r_score + 0.20 * h_score + 0.15 * w_score)
# yield_index = yield_raw + np.random.normal(0, 3, n)
# yield_index = np.clip(yield_index, 10, 100)

# df = pd.DataFrame({
#     'Month': months.strftime('%Y-%m'),
#     'Temperature_C': np.round(temperature, 2),
#     'Rainfall_mm': np.round(rainfall, 2),
#     'Humidity_pct': np.round(humidity, 2),
#     'WindSpeed_kmh': np.round(wind_speed, 2),
#     'CropYieldIndex': np.round(yield_index, 2)
# })

# df.to_csv('punjab_agroclimatic_2015_2024.csv', index=False)
# print(f"Generated dataset with {len(df)} rows")
# print(df.head())
# print("\nStatistics:")
# print(df.describe())
