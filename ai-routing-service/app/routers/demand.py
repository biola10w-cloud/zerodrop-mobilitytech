from fastapi import APIRouter

from app.models import PredictDemandRequest, PredictDemandResponse
from app.services.demand_predictor import predict_demand

router = APIRouter()


@router.post("/predict-demand", response_model=PredictDemandResponse)
def predict(request: PredictDemandRequest):
    """
    Forecasts booking demand for a city so the admin dashboard can suggest
    technician scheduling ahead of predicted surges (e.g. Friday evenings).
    Expects history as hourly (timestamp, count) points for that city.
    """
    forecast, trend = predict_demand(request.history, request.horizonHours)
    return PredictDemandResponse(cityId=request.cityId, forecast=forecast, trend=trend)
