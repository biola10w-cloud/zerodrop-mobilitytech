from datetime import datetime, timedelta
from typing import List, Tuple
import numpy as np

from app.models import HistoricalPoint, DemandForecastPoint


def predict_demand(
    history: List[HistoricalPoint], horizon_hours: int
) -> Tuple[List[DemandForecastPoint], str]:
    """
    Lightweight demand forecast suitable for scheduling suggestions:
    1. Fits a linear trend over the full history (numpy polyfit, degree 1).
    2. Computes an hour-of-day seasonality multiplier from historical averages.
    3. Projects forward `horizon_hours`, combining trend + seasonality.

    This intentionally avoids heavyweight time-series libraries — it's accurate
    enough to drive "expect a surge Friday evening" style scheduling suggestions
    without needing months of training data or a model-serving pipeline.
    """
    if len(history) < 2:
        # Not enough data for a trend — just repeat the last known value flat
        last_count = history[0].count if history else 0
        last_ts = datetime.fromisoformat(history[0].timestamp) if history else datetime.utcnow()
        forecast = [
            DemandForecastPoint(
                timestamp=(last_ts + timedelta(hours=h)).isoformat(),
                predictedCount=float(last_count),
            )
            for h in range(1, horizon_hours + 1)
        ]
        return forecast, "stable"

    sorted_history = sorted(history, key=lambda p: p.timestamp)
    timestamps = [datetime.fromisoformat(p.timestamp) for p in sorted_history]
    counts = np.array([p.count for p in sorted_history], dtype=float)

    # Convert timestamps to hours-since-first-point for the regression x-axis
    t0 = timestamps[0]
    x = np.array([(t - t0).total_seconds() / 3600 for t in timestamps])

    # Linear trend: count ≈ slope * hour + intercept
    slope, intercept = np.polyfit(x, counts, 1)

    # Hour-of-day seasonality: average ratio of actual to trend-predicted value, grouped by hour
    seasonality = {}
    for t, x_val, actual in zip(timestamps, x, counts):
        trend_value = max(slope * x_val + intercept, 0.01)
        ratio = actual / trend_value
        seasonality.setdefault(t.hour, []).append(ratio)
    seasonality_factor = {hour: float(np.mean(ratios)) for hour, ratios in seasonality.items()}

    last_x = x[-1]
    last_ts = timestamps[-1]

    forecast = []
    for h in range(1, horizon_hours + 1):
        future_ts = last_ts + timedelta(hours=h)
        future_x = last_x + h
        trend_value = slope * future_x + intercept
        factor = seasonality_factor.get(future_ts.hour, 1.0)
        predicted = max(trend_value * factor, 0.0)
        forecast.append(
            DemandForecastPoint(timestamp=future_ts.isoformat(), predictedCount=round(predicted, 2))
        )

    if slope > 0.05:
        trend = "rising"
    elif slope < -0.05:
        trend = "falling"
    else:
        trend = "stable"

    return forecast, trend
