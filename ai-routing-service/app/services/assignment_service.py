from typing import List, Tuple
from app.models import TechnicianCandidate, BookingLocation
from app.services.geo import haversine_km

# Weights mirror the Node.js local fallback so behavior stays consistent
# whether or not this service is reachable.
DISTANCE_WEIGHT = 0.6
PERFORMANCE_WEIGHT = 0.4


def assign_best_technician(
    booking: BookingLocation, candidates: List[TechnicianCandidate]
) -> Tuple[TechnicianCandidate, float, float]:
    """
    Picks the technician with the best weighted score of proximity and
    historical performance. Returns (candidate, distance_km, score).
    """
    if not candidates:
        raise ValueError("No candidates provided")

    distances = [
        haversine_km(booking.lat, booking.lng, c.lat, c.lng) for c in candidates
    ]
    max_dist = max(distances) or 1.0

    best_candidate = None
    best_score = float("-inf")
    best_distance = 0.0

    for candidate, distance in zip(candidates, distances):
        distance_score = 1 - (distance / max_dist)  # 0 (far) .. 1 (near)
        performance_score = candidate.performanceScore / 5.0  # normalize to 0..1
        score = distance_score * DISTANCE_WEIGHT + performance_score * PERFORMANCE_WEIGHT

        if score > best_score:
            best_score = score
            best_candidate = candidate
            best_distance = distance

    return best_candidate, round(best_distance, 3), round(best_score, 4)
