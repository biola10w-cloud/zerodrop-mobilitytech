from fastapi import APIRouter

from app.models import OptimizeRouteRequest, OptimizeRouteResponse
from app.services.route_optimizer import optimize_route

router = APIRouter()


@router.post("/optimize-route", response_model=OptimizeRouteResponse)
def optimize(request: OptimizeRouteRequest):
    """
    Solves the best visiting order for a technician's multiple jobs in a day,
    starting from their current location (depot). Uses OR-Tools' guided local
    search, which scales well up to dozens of stops within the 3-second time budget.
    """
    ordered_ids, total_km, legs = optimize_route(request.depot, request.stops)
    return OptimizeRouteResponse(
        orderedStopIds=ordered_ids, totalDistanceKm=total_km, legDistancesKm=legs
    )
