from fastapi import APIRouter, HTTPException

from app.models import AssignRequest, AssignResponse
from app.services.assignment_service import assign_best_technician

router = APIRouter()


@router.post("/assign", response_model=AssignResponse)
def assign_technician(request: AssignRequest):
    """
    Called by the Node.js backend's assignmentService whenever a new booking
    needs a technician. Returns the best candidate by distance + performance.
    """
    try:
        candidate, distance_km, score = assign_best_technician(request.booking, request.candidates)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    return AssignResponse(technicianId=candidate.id, distanceKm=distance_km, score=score)
