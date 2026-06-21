import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.models import BookingLocation, TechnicianCandidate, Stop, HistoricalPoint
from app.services.assignment_service import assign_best_technician
from app.services.route_optimizer import optimize_route
from app.services.demand_predictor import predict_demand
from app.services.geo import haversine_km


def test_haversine_known_distance():
    # Lagos Island to Lekki, roughly ~10-12km apart
    d = haversine_km(6.4541, 3.3947, 6.4698, 3.5852)
    assert 15 < d < 22


def test_assign_prefers_closer_technician_when_performance_equal():
    booking = BookingLocation(lat=6.45, lng=3.39, cityId="lagos")
    near = TechnicianCandidate(id="near", lat=6.451, lng=3.391, performanceScore=4.0)
    far = TechnicianCandidate(id="far", lat=6.60, lng=3.60, performanceScore=4.0)

    candidate, distance_km, score = assign_best_technician(booking, [near, far])
    assert candidate.id == "near"
    assert distance_km < 1


def test_assign_can_favor_high_performance_among_similarly_distant_options():
    # Distance scoring normalizes against the farthest candidate in the pool,
    # so include a clearly-farthest "anchor" candidate — that leaves the two
    # closer candidates with comparable distance scores, letting performance decide.
    booking = BookingLocation(lat=6.45, lng=3.39, cityId="lagos")
    anchor_far = TechnicianCandidate(id="anchor_far", lat=7.00, lng=4.00, performanceScore=3.0)
    decent_close = TechnicianCandidate(id="close_low_perf", lat=6.4515, lng=3.3915, performanceScore=1.0)
    similar_close_high_perf = TechnicianCandidate(id="close_high_perf", lat=6.4520, lng=3.3920, performanceScore=5.0)

    candidate, _, _ = assign_best_technician(
        booking, [anchor_far, decent_close, similar_close_high_perf]
    )
    assert candidate.id == "close_high_perf"


def test_assign_raises_on_empty_candidates():
    booking = BookingLocation(lat=6.45, lng=3.39, cityId="lagos")
    try:
        assign_best_technician(booking, [])
        assert False, "expected ValueError"
    except ValueError:
        pass


def test_optimize_route_visits_all_stops_exactly_once():
    depot = Stop(id="depot", lat=6.45, lng=3.39)
    stops = [
        Stop(id="a", lat=6.46, lng=3.40),
        Stop(id="b", lat=6.50, lng=3.45),
        Stop(id="c", lat=6.40, lng=3.35),
    ]
    ordered_ids, total_km, legs = optimize_route(depot, stops)

    assert sorted(ordered_ids) == sorted(s.id for s in stops)
    assert total_km > 0
    assert len(legs) == len(stops) + 1  # depot -> ... -> depot


def test_optimize_route_empty_stops_returns_zero():
    depot = Stop(id="depot", lat=6.45, lng=3.39)
    ordered_ids, total_km, legs = optimize_route(depot, [])
    assert ordered_ids == []
    assert total_km == 0.0


def test_predict_demand_rising_trend():
    history = [
        HistoricalPoint(timestamp=f"2026-06-{10+i:02d}T12:00:00", count=10 + i * 5)
        for i in range(6)
    ]
    forecast, trend = predict_demand(history, horizon_hours=12)
    assert trend == "rising"
    assert len(forecast) == 12
    assert forecast[-1].predictedCount > forecast[0].predictedCount


def test_predict_demand_insufficient_history_returns_flat_stable():
    history = [HistoricalPoint(timestamp="2026-06-19T12:00:00", count=7)]
    forecast, trend = predict_demand(history, horizon_hours=5)
    assert trend == "stable"
    assert all(p.predictedCount == 7.0 for p in forecast)


if __name__ == "__main__":
    import pytest
    sys.exit(pytest.main([__file__, "-v"]))
