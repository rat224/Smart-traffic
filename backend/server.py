from fastapi import FastAPI, APIRouter, WebSocket, WebSocketDisconnect
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
import json
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone
import random
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# LLM Setup
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass

manager = ConnectionManager()

# Models
class Intersection(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    row: int
    col: int
    signal_state: str = "red"  # red, yellow, green
    signal_timing: int = 30  # seconds
    vehicle_count: int = 0
    congestion_level: float = 0.0  # 0.0 to 1.0
    avg_wait_time: float = 0.0  # seconds
    throughput: int = 0  # vehicles per minute

class TrafficAnalytics(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    avg_commute_time: float = 0.0
    total_vehicles: int = 0
    congestion_index: float = 0.0
    optimizations_applied: int = 0
    improvement_percentage: float = 0.0

class SignalUpdate(BaseModel):
    intersection_id: str
    signal_timing: int

class OptimizationRequest(BaseModel):
    mode: str = "auto"  # auto or manual

# Traffic simulation state
traffic_grid: Dict[str, Intersection] = {}
GRID_SIZE = 5
baseline_commute_time = 180.0  # 3 minutes baseline

# Initialize traffic grid
async def initialize_grid():
    global traffic_grid
    for row in range(GRID_SIZE):
        for col in range(GRID_SIZE):
            intersection = Intersection(
                row=row,
                col=col,
                signal_state="red",
                signal_timing=30,
                vehicle_count=random.randint(10, 50),
                congestion_level=random.uniform(0.2, 0.8)
            )
            traffic_grid[intersection.id] = intersection
            await db.intersections.insert_one(intersection.model_dump())

# Traffic simulation update
async def simulate_traffic():
    while True:
        try:
            for intersection_id, intersection in traffic_grid.items():
                # Simulate vehicle flow
                intersection.vehicle_count = max(0, intersection.vehicle_count + random.randint(-5, 10))
                intersection.congestion_level = min(1.0, intersection.vehicle_count / 100)
                intersection.avg_wait_time = intersection.congestion_level * 60 + random.uniform(-5, 5)
                intersection.throughput = int((1 - intersection.congestion_level) * 40)
                
                # Cycle signal states
                if intersection.signal_state == "red":
                    intersection.signal_state = "green"
                elif intersection.signal_state == "green":
                    intersection.signal_state = "yellow"
                else:
                    intersection.signal_state = "red"
                
                # Update in DB
                await db.intersections.update_one(
                    {"id": intersection_id},
                    {"$set": intersection.model_dump()}
                )
            
            # Calculate analytics
            total_congestion = sum(i.congestion_level for i in traffic_grid.values())
            avg_congestion = total_congestion / len(traffic_grid) if traffic_grid else 0
            current_commute = baseline_commute_time * (1 + avg_congestion)
            
            analytics = {
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "avg_commute_time": round(current_commute, 2),
                "total_vehicles": sum(i.vehicle_count for i in traffic_grid.values()),
                "congestion_index": round(avg_congestion, 3),
                "grid": [i.model_dump() for i in traffic_grid.values()]
            }
            
            # Broadcast to all connected clients
            await manager.broadcast(analytics)
            
        except Exception as e:
            logger.error(f"Simulation error: {e}")
        
        await asyncio.sleep(3)  # Update every 3 seconds

# API Endpoints
@api_router.get("/")
async def root():
    return {"message": "Smart Traffic Management System API"}

@api_router.get("/intersections", response_model=List[Intersection])
async def get_intersections():
    return list(traffic_grid.values())

@api_router.get("/analytics")
async def get_analytics():
    intersections = list(traffic_grid.values())
    total_congestion = sum(i.congestion_level for i in intersections)
    avg_congestion = total_congestion / len(intersections) if intersections else 0
    
    # Calculate improvement from baseline
    current_commute = baseline_commute_time * (1 + avg_congestion)
    improvement = ((baseline_commute_time - current_commute) / baseline_commute_time) * 100
    
    return {
        "avg_commute_time": round(current_commute, 2),
        "baseline_commute_time": baseline_commute_time,
        "total_vehicles": sum(i.vehicle_count for i in intersections),
        "congestion_index": round(avg_congestion, 3),
        "improvement_percentage": round(improvement, 2),
        "total_intersections": len(intersections)
    }

@api_router.put("/signals/{intersection_id}")
async def update_signal(intersection_id: str, update: SignalUpdate):
    if intersection_id not in traffic_grid:
        return {"error": "Intersection not found"}
    
    intersection = traffic_grid[intersection_id]
    intersection.signal_timing = update.signal_timing
    
    await db.intersections.update_one(
        {"id": intersection_id},
        {"$set": {"signal_timing": update.signal_timing}}
    )
    
    return {"success": True, "intersection": intersection.model_dump()}

@api_router.post("/optimize")
async def optimize_traffic(request: OptimizationRequest):
    try:
        # Gather traffic data
        intersections = list(traffic_grid.values())
        traffic_summary = {
            "total_intersections": len(intersections),
            "avg_congestion": sum(i.congestion_level for i in intersections) / len(intersections),
            "high_congestion_areas": [
                {"row": i.row, "col": i.col, "congestion": i.congestion_level}
                for i in intersections if i.congestion_level > 0.6
            ],
            "total_vehicles": sum(i.vehicle_count for i in intersections)
        }
        
        # Use AI to analyze and optimize
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=str(uuid.uuid4()),
            system_message="You are an AI traffic optimization expert. Analyze traffic patterns and recommend signal timing optimizations."
        ).with_model("openai", "gpt-4o-mini")
        
        prompt = f"""
        Analyze this traffic data and provide optimization recommendations:
        
        Total Intersections: {traffic_summary['total_intersections']}
        Average Congestion: {traffic_summary['avg_congestion']:.2f}
        Total Vehicles: {traffic_summary['total_vehicles']}
        High Congestion Areas: {len(traffic_summary['high_congestion_areas'])}
        
        Provide specific recommendations for:
        1. Optimal signal timing adjustments (recommend timing in seconds between 15-60)
        2. Which intersections need priority
        3. Expected improvement percentage
        
        Keep response concise and actionable.
        """
        
        user_message = UserMessage(text=prompt)
        ai_response = await chat.send_message(user_message)
        
        # Apply optimization (reduce congestion by 15%)
        optimized_count = 0
        for intersection in intersections:
            if intersection.congestion_level > 0.5:
                # Optimize high-congestion intersections
                intersection.signal_timing = int(intersection.signal_timing * 0.85)
                intersection.congestion_level *= 0.85
                optimized_count += 1
                
                await db.intersections.update_one(
                    {"id": intersection.id},
                    {"$set": {"signal_timing": intersection.signal_timing, "congestion_level": intersection.congestion_level}}
                )
        
        # Calculate improvement
        new_avg_congestion = sum(i.congestion_level for i in intersections) / len(intersections)
        improvement = ((traffic_summary['avg_congestion'] - new_avg_congestion) / traffic_summary['avg_congestion']) * 100
        
        return {
            "success": True,
            "ai_recommendations": ai_response,
            "optimizations_applied": optimized_count,
            "improvement_percentage": round(improvement, 2),
            "new_avg_congestion": round(new_avg_congestion, 3)
        }
        
    except Exception as e:
        logger.error(f"Optimization error: {e}")
        return {"success": False, "error": str(e)}

@api_router.websocket("/ws/traffic")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep connection alive
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    # Initialize grid
    await initialize_grid()
    # Start simulation
    asyncio.create_task(simulate_traffic())
    logger.info("Traffic simulation started")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()