from typing import List, Tuple
from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp

from app.models import Stop
from app.services.geo import haversine_km


def _build_distance_matrix(points: List[Stop]) -> List[List[int]]:
    """
    OR-Tools works with integer costs, so distances are scaled to meters
    and rounded. This keeps sub-100m precision without floating point issues.
    """
    size = len(points)
    matrix = [[0] * size for _ in range(size)]
    for i in range(size):
        for j in range(size):
            if i != j:
                km = haversine_km(points[i].lat, points[i].lng, points[j].lat, points[j].lng)
                matrix[i][j] = int(round(km * 1000))
    return matrix


def optimize_route(depot: Stop, stops: List[Stop]) -> Tuple[List[str], float, List[float]]:
    """
    Solves a single-vehicle TSP starting and ending at the depot (the technician's
    current location), visiting every stop exactly once in the lowest-distance order.
    Returns (ordered_stop_ids, total_distance_km, leg_distances_km).
    """
    if not stops:
        return [], 0.0, []

    points = [depot] + stops
    distance_matrix = _build_distance_matrix(points)

    manager = pywrapcp.RoutingIndexManager(len(points), 1, 0)  # 1 vehicle, depot index 0
    routing = pywrapcp.RoutingModel(manager)

    def distance_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return distance_matrix[from_node][to_node]

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    search_parameters = pywrapcp.DefaultRoutingSearchParameters()
    search_parameters.first_solution_strategy = (
        routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    )
    search_parameters.local_search_metaheuristic = (
        routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    )
    search_parameters.time_limit.FromSeconds(3)

    solution = routing.SolveWithParameters(search_parameters)

    if not solution:
        # Fall back to input order rather than failing the request outright
        ordered_ids = [s.id for s in stops]
        total_km = sum(
            haversine_km(points[i].lat, points[i].lng, points[i + 1].lat, points[i + 1].lng)
            for i in range(len(points) - 1)
        )
        legs = [
            round(haversine_km(points[i].lat, points[i].lng, points[i + 1].lat, points[i + 1].lng), 3)
            for i in range(len(points) - 1)
        ]
        return ordered_ids, round(total_km, 3), legs

    index = routing.Start(0)
    ordered_node_indices = []
    while not routing.IsEnd(index):
        ordered_node_indices.append(manager.IndexToNode(index))
        index = solution.Value(routing.NextVar(index))
    ordered_node_indices.append(manager.IndexToNode(index))  # return to depot

    # Drop the leading/trailing depot entries, keep only the visited stop order
    visited_node_order = ordered_node_indices[1:-1]
    ordered_ids = [points[node_idx].id for node_idx in visited_node_order]

    leg_distances = []
    for i in range(len(ordered_node_indices) - 1):
        a, b = ordered_node_indices[i], ordered_node_indices[i + 1]
        leg_distances.append(round(distance_matrix[a][b] / 1000, 3))

    total_distance = round(sum(leg_distances), 3)

    return ordered_ids, total_distance, leg_distances
