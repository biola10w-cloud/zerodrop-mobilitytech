import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import assignment, routing, demand

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("zerodrop-ai-routing")

app = FastAPI(
    title="ZeroDrop AI Routing Service",
    description="Technician assignment, route optimization, and demand prediction for ZeroDrop MobilityTech.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(assignment.router, tags=["assignment"])
app.include_router(routing.router, tags=["routing"])
app.include_router(demand.router, tags=["demand"])


@app.get("/health")
def health():
    return {"status": "ok"}
