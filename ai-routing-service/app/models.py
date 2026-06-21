from typing import List, Optional
from pydantic import BaseModel, Field


# --- Technician assignment ---

class BookingLocation(BaseModel):
    lat: float
    lng: float
    cityId: str


class TechnicianCandidate(BaseModel):
    id: str
    lat: float
    lng: float
    performanceScore: float = Field(ge=0, le=5)


class AssignRequest(BaseModel):
    booking: BookingLocation
    candidates: List[TechnicianCandidate]


class AssignResponse(BaseModel):
    technicianId: str
    distanceKm: float
    score: float


# --- Route optimization ---

class Stop(BaseModel):
    id: str
    lat: float
    lng: float


class OptimizeRouteRequest(BaseModel):
    depot: Stop
    stops: List[Stop]


class OptimizeRouteResponse(BaseModel):
    orderedStopIds: List[str]
    totalDistanceKm: float
    legDistancesKm: List[float]


# --- Demand prediction ---

class HistoricalPoint(BaseModel):
    timestamp: str  # ISO 8601
    count: int


class PredictDemandRequest(BaseModel):
    cityId: str
    history: List[HistoricalPoint]
    horizonHours: int = Field(default=24, ge=1, le=168)


class DemandForecastPoint(BaseModel):
    timestamp: str
    predictedCount: float


class PredictDemandResponse(BaseModel):
    cityId: str
    forecast: List[DemandForecastPoint]
    trend: str  # "rising" | "falling" | "stable"
