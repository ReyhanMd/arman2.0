from fastapi import FastAPI, APIRouter, HTTPException, Header, Depends
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
import uuid
from datetime import datetime, timezone, timedelta
import json
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ─── Wellness Exercises Data ────────────────────────────────────────────────

WELLNESS_EXERCISES = [
    {"id": "box-breathing", "category": "breathing", "name": "The Box", "description": "Box Breathing 4-4-4-4", "duration_seconds": 96, "clarity_point": "Calm CP", "unlocked_by_default": True, "unlock_condition": None, "color_start": "#EDE9FE", "color_end": "#DBEAFE"},
    {"id": "lullaby-breath", "category": "breathing", "name": "The Lullaby Breath", "description": "4-7-8 breathing", "duration_seconds": 76, "clarity_point": "Calm CP", "unlocked_by_default": False, "unlock_condition": "Complete 7 breathing sessions", "color_start": "#EDE9FE", "color_end": "#DBEAFE"},
    {"id": "ocean-wave", "category": "breathing", "name": "The Ocean Wave", "description": "Physiological Sigh", "duration_seconds": 60, "clarity_point": "Calm CP", "unlocked_by_default": False, "unlock_condition": "Complete 14 breathing sessions", "color_start": "#EDE9FE", "color_end": "#DBEAFE"},
    {"id": "spy-scan", "category": "grounding", "name": "The Spy Scan", "description": "5-4-3-2-1 Sensory", "duration_seconds": 60, "clarity_point": "Anchor CP", "unlocked_by_default": True, "unlock_condition": None, "color_start": "#D1FAE5", "color_end": "#ECFDF5"},
    {"id": "gravity-lock", "category": "grounding", "name": "The Gravity Lock", "description": "Body Scan", "duration_seconds": 120, "clarity_point": "Anchor CP", "unlocked_by_default": False, "unlock_condition": "Complete 10 grounding sessions", "color_start": "#D1FAE5", "color_end": "#ECFDF5"},
    {"id": "ice-stare", "category": "focus", "name": "The Ice Stare", "description": "Trataka single-point focus", "duration_seconds": 120, "clarity_point": "Sharp CP", "unlocked_by_default": True, "unlock_condition": None, "color_start": "#FEF3C7", "color_end": "#FEF9C3"},
    {"id": "brain-dump", "category": "focus", "name": "The Brain Dump", "description": "Cognitive offload", "duration_seconds": 120, "clarity_point": "Sharp CP", "unlocked_by_default": False, "unlock_condition": "Complete 5 focus sessions", "color_start": "#FEF3C7", "color_end": "#FEF9C3"},
    {"id": "lightning-round", "category": "focus", "name": "The Lightning Round", "description": "2-min deep work primer", "duration_seconds": 120, "clarity_point": "Sharp CP", "unlocked_by_default": False, "unlock_condition": "Complete 10 focus sessions", "color_start": "#FEF3C7", "color_end": "#FEF9C3"},
    {"id": "gratitude-seed", "category": "mindfulness", "name": "The Gratitude Seed", "description": "Specific gratitude practice", "duration_seconds": 60, "clarity_point": "Clear CP", "unlocked_by_default": True, "unlock_condition": None, "color_start": "#FCE7F3", "color_end": "#EDE9FE"},
    {"id": "weather-report", "category": "mindfulness", "name": "The Weather Report", "description": "RAIN emotional labeling", "duration_seconds": 90, "clarity_point": "Clear CP", "unlocked_by_default": False, "unlock_condition": "Complete 5 mindfulness sessions", "color_start": "#FCE7F3", "color_end": "#EDE9FE"},
    {"id": "cloud-watcher", "category": "mindfulness", "name": "The Cloud Watcher", "description": "ACT thought defusion", "duration_seconds": 120, "clarity_point": "Clear CP", "unlocked_by_default": False, "unlock_condition": "Complete 10 grounding sessions", "color_start": "#FCE7F3", "color_end": "#EDE9FE"},
    {"id": "robot-reset", "category": "movement", "name": "The Robot Reset", "description": "2-min desk sequence", "duration_seconds": 120, "clarity_point": "Energy CP", "unlocked_by_default": True, "unlock_condition": None, "color_start": "#FEE2E2", "color_end": "#FEF3C7"},
    {"id": "power-pose", "category": "movement", "name": "The Power Pose Charge", "description": "Expansive posture reset", "duration_seconds": 60, "clarity_point": "Energy CP", "unlocked_by_default": False, "unlock_condition": "Complete 5 movement sessions", "color_start": "#FEE2E2", "color_end": "#FEF3C7"},
    {"id": "wind-down", "category": "recovery", "name": "The Wind-Down Ritual", "description": "Pre-sleep cognitive offload", "duration_seconds": 300, "clarity_point": "Restored CP", "unlocked_by_default": True, "unlock_condition": None, "color_start": "#E0F2FE", "color_end": "#EDE9FE"},
    {"id": "micro-nuke", "category": "recovery", "name": "The Micro Nuke", "description": "NSDR/Yoga Nidra 10-min", "duration_seconds": 600, "clarity_point": "Restored CP", "unlocked_by_default": False, "unlock_condition": "Complete 5 journal entries", "color_start": "#E0F2FE", "color_end": "#EDE9FE"},
]

# ─── Pydantic Models ─────────────────────────────────────────────────────────

class UserInit(BaseModel):
    user_id: str

class UserUpdate(BaseModel):
    belief_system: Optional[str] = None
    accountability_contact_name: Optional[str] = None
    accountability_contact_phone: Optional[str] = None
    journal_notification_time: Optional[str] = None
    name: Optional[str] = None

class GoalCreate(BaseModel):
    title: str
    deadline: str
    deadline_score: int = 5
    deadline_reason: str = ""

class PlanSave(BaseModel):
    tasks: List[Dict[str, Any]]
    anomalies: List[Dict[str, Any]]
    accountability_message: str
    accountability_contact: Optional[str] = None

class TaskUpdate(BaseModel):
    status: Optional[str] = None
    duration_minutes: Optional[int] = None
    task_type: Optional[str] = None

class DeadlineAuditRequest(BaseModel):
    goal: str
    deadline: str

class MissionPlanRequest(BaseModel):
    goal: str
    deadline: str
    confidence: int
    weekly_load: str
    hours_per_day: float
    blockers: str
    belief_system: Optional[str] = None

class JournalSummaryRequest(BaseModel):
    content: str
    belief_system: Optional[str] = None

class FutureSimRequest(BaseModel):
    goal: str
    missed_tasks: int
    days_remaining: int
    what_it_means: Optional[str] = None

class JournalCreate(BaseModel):
    content: str

class JournalUpdate(BaseModel):
    image_url: Optional[str] = None
    ai_summary: Optional[str] = None
    mood_tags: Optional[List[str]] = None
    image_prompt: Optional[str] = None

class WellnessSessionCreate(BaseModel):
    exercise_id: str
    exercise_type: str

class DebriefCreate(BaseModel):
    task_id: str
    goal_id: str
    completed_text: str
    difficulty_text: str
    proof: str
    learning: str

class AgencyScoreUpdate(BaseModel):
    delta: int
    reason: str

# ─── Auth Helper ─────────────────────────────────────────────────────────────

async def get_user_id(x_user_id: str = Header(None)) -> str:
    if not x_user_id:
        raise HTTPException(status_code=401, detail="x-user-id header required")
    return x_user_id

async def ensure_user_exists(user_id: str):
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user:
        await db.users.insert_one({
            "user_id": user_id,
            "agency_score": 50,
            "created_at": datetime.now(timezone.utc),
            "belief_system": None,
            "accountability_contact_name": None,
            "accountability_contact_phone": None,
            "journal_notification_time": "21:00",
        })
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return user

# ─── User Endpoints ───────────────────────────────────────────────────────────

@api_router.post("/users/init")
async def init_user(body: UserInit):
    user = await ensure_user_exists(body.user_id)
    return user

@api_router.get("/users/me")
async def get_me(user_id: str = Depends(get_user_id)):
    user = await ensure_user_exists(user_id)
    return user

@api_router.put("/users/me")
async def update_me(body: UserUpdate, user_id: str = Depends(get_user_id)):
    user = await ensure_user_exists(user_id)
    update_data = {k: v for k, v in body.dict().items() if v is not None}
    if update_data:
        await db.users.update_one({"user_id": user_id}, {"$set": update_data})
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return user or {"user_id": user_id, "agency_score": 50}

# ─── AI Endpoints ─────────────────────────────────────────────────────────────

@api_router.post("/ai/audit-deadline")
async def audit_deadline(body: DeadlineAuditRequest, user_id: str = Depends(get_user_id)):
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"audit_{uuid.uuid4().hex}",
            system_message="You are ARMAAN, a behavioral accountability system. Be honest, direct, and precise. Never cheerful or sugarcoating. Rate deadline realism objectively based on scope, typical human execution patterns, and real-world friction."
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")

        msg = UserMessage(text=f"""Goal: {body.goal}
Deadline: {body.deadline}
Today: {datetime.now().strftime('%Y-%m-%d')}

Rate this deadline's realism from 1-10. Consider the scope and time available. Return valid JSON only, no other text:
{{"score": <number 1-10>, "reason": "<one honest sentence under 20 words>"}}""")

        response = await chat.send_message(msg)
        text = response.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        result = json.loads(text.strip())
        return {"score": result.get("score", 5), "reason": result.get("reason", "Deadline looks achievable with focused effort.")}
    except Exception as e:
        logger.error(f"Deadline audit error: {e}")
        return {"score": 6, "reason": "This looks achievable with consistent daily effort."}


@api_router.post("/ai/mission-plan")
async def generate_mission_plan(body: MissionPlanRequest, user_id: str = Depends(get_user_id)):
    belief_context = ""
    if body.belief_system and body.belief_system not in ["None", "Skip"]:
        belief_contexts = {
            "Islam": "Draw inspiration from Islamic principles of discipline and purpose.",
            "Hinduism": "Frame through the lens of dharma and purposeful action.",
            "Christianity": "Frame with the perspective of stewardship and purposeful creation.",
            "Sikhism": "Frame through the lens of seva and disciplined action.",
            "Buddhism": "Frame through mindful action and impermanence.",
            "Stoicism": "Frame through Stoic principles — focus on what you control.",
            "Science": "Frame through evidence-based behavior change and systems thinking.",
            "My Own": "Frame through the user's personal philosophy of growth.",
        }
        belief_context = belief_contexts.get(body.belief_system, "")

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"plan_{uuid.uuid4().hex}",
            system_message=f"You are ARMAAN, a behavioral accountability system creating precise mission plans. Be specific, honest, and direct. Identify real threats based on what the user shared. {belief_context}"
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")

        today = datetime.now().strftime('%Y-%m-%d')
        msg = UserMessage(text=f"""Create a mission plan for this goal:

Goal: {body.goal}
Deadline: {body.deadline}
Confidence: {body.confidence}/10
Weekly commitments: {body.weekly_load}
Hours available daily: {body.hours_per_day}
What has stopped them before: {body.blockers}
Today: {today}

Generate 3 specific anomalies (real threats based on what they shared) with counter-moves, and 4-7 concrete tasks with realistic durations.

Return valid JSON only, no markdown, no other text:
{{
  "anomalies": [
    {{"threat": "<specific threat text>", "counter_move": "<specific action>"}},
    {{"threat": "<specific threat text>", "counter_move": "<specific action>"}},
    {{"threat": "<specific threat text>", "counter_move": "<specific action>"}}
  ],
  "tasks": [
    {{"title": "<concrete task>", "duration_minutes": <number>, "task_type": "digital|physical|self-reported", "deadline_offset_days": <days from today>, "order": 1}},
    ...
  ],
  "accountability_message": "<a message to accountability contact about the goal and deadline>"
}}""")

        response = await chat.send_message(msg)
        text = response.strip()
        if "```" in text:
            parts = text.split("```")
            for part in parts:
                part = part.strip()
                if part.startswith("json"):
                    part = part[4:].strip()
                if part.startswith("{"):
                    text = part
                    break
        result = json.loads(text.strip())
        return result
    except Exception as e:
        logger.error(f"Mission plan error: {e}")
        return {
            "anomalies": [
                {"threat": "Distraction from social media and low-priority tasks", "counter_move": "Phone on airplane mode during work blocks"},
                {"threat": "Procrastination disguised as preparation", "counter_move": "Start with the smallest possible action, not the ideal action"},
                {"threat": "Energy depletion from poor sleep and no recovery", "counter_move": "Protect your first 2 hours of the day for this goal only"},
            ],
            "tasks": [
                {"title": "Define the exact outcome and first deliverable", "duration_minutes": 30, "task_type": "self-reported", "deadline_offset_days": 1, "order": 1},
                {"title": "Complete the first concrete work block", "duration_minutes": 90, "task_type": "digital", "deadline_offset_days": 2, "order": 2},
                {"title": "Review progress and adjust approach", "duration_minutes": 30, "task_type": "self-reported", "deadline_offset_days": 4, "order": 3},
                {"title": "Final push and completion verification", "duration_minutes": 120, "task_type": "self-reported", "deadline_offset_days": 7, "order": 4},
            ],
            "accountability_message": f"Hey, I set a goal: {body.goal}. Deadline: {body.deadline}. If I miss it, I asked you to hold me accountable."
        }


@api_router.post("/ai/journal-summary")
async def summarize_journal(body: JournalSummaryRequest, user_id: str = Depends(get_user_id)):
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"journal_{uuid.uuid4().hex}",
            system_message="You are ARMAAN, summarizing a user's day with insight and honesty. Never use cheerful platitudes. Be specific to what they actually wrote."
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")

        msg = UserMessage(text=f"""Journal entry from today:
---
{body.content}
---

Generate a summary, mood tags, and image prompt. Return valid JSON only:
{{
  "summary": "<3 sentences that honestly capture the emotional texture and key insight of this day>",
  "mood_tags": ["<word>", "<word>", "<word>"],
  "image_prompt": "<an abstract Midjourney/DALL-E style prompt capturing the emotional texture of this day — describe mood, energy, and imagery in one evocative sentence>"
}}""")

        response = await chat.send_message(msg)
        text = response.strip()
        if "```" in text:
            parts = text.split("```")
            for part in parts:
                part = part.strip()
                if part.startswith("json"):
                    part = part[4:].strip()
                if part.startswith("{"):
                    text = part
                    break
        result = json.loads(text.strip())
        return result
    except Exception as e:
        logger.error(f"Journal summary error: {e}")
        return {
            "summary": "Today carried its own weight. There was intention, even where execution was imperfect. Something moved forward.",
            "mood_tags": ["reflective", "steady", "building"],
            "image_prompt": "Abstract soft gradient of muted violet and warm white, scattered light particles suggesting quiet determination"
        }


@api_router.post("/ai/future-simulation")
async def future_simulation(body: FutureSimRequest, user_id: str = Depends(get_user_id)):
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"futuresim_{uuid.uuid4().hex}",
            system_message="You are ARMAAN's future simulation engine. Write in calm, grounded second person. Honest but never punishing. Specific based on the goal. Not dramatic — just clear."
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")

        what_it_means = body.what_it_means or "something important to them"
        msg = UserMessage(text=f"""Goal: {body.goal}
Days remaining: {body.days_remaining}
Consecutive misses: {body.missed_tasks}
What this goal means to them: {what_it_means}

Generate a future simulation showing 18 months from now. Return valid JSON only:
{{
  "failure_path": "<3-4 sentences in calm second person: what 18 months from now looks like if the current pattern of avoidance continues — specific to this goal>",
  "success_path": "<3-4 sentences in calm second person: what's still possible with different daily choices — hopeful but grounded, not dramatic>"
}}""")

        response = await chat.send_message(msg)
        text = response.strip()
        if "```" in text:
            parts = text.split("```")
            for part in parts:
                part = part.strip()
                if part.startswith("json"):
                    part = part[4:].strip()
                if part.startswith("{"):
                    text = part
                    break
        result = json.loads(text.strip())
        return {**result, "days_remaining": body.days_remaining}
    except Exception as e:
        logger.error(f"Future sim error: {e}")
        return {
            "failure_path": "Eighteen months from now, this goal is still on your list. Not abandoned — just deferred. You tell yourself you'll start when things settle down, but things never settle down. The version of you that finished it never got built.",
            "success_path": "Eighteen months from now, this goal is behind you. Not perfectly — there were rough weeks. But you built the habit of responding to failure with re-engagement, not silence. That habit is now the foundation of every hard thing you attempt.",
            "days_remaining": body.days_remaining
        }

# ─── Goals Endpoints ──────────────────────────────────────────────────────────

@api_router.post("/goals")
async def create_goal(body: GoalCreate, user_id: str = Depends(get_user_id)):
    await ensure_user_exists(user_id)
    # Free tier: max 2 active goals
    active_count = await db.goals.count_documents({"user_id": user_id, "status": "active"})
    if active_count >= 2:
        raise HTTPException(status_code=400, detail="Free tier limit: 2 active goals maximum")

    goal_id = f"goal_{uuid.uuid4().hex[:12]}"
    goal = {
        "goal_id": goal_id,
        "user_id": user_id,
        "title": body.title,
        "deadline": body.deadline,
        "deadline_score": body.deadline_score,
        "deadline_reason": body.deadline_reason,
        "status": "active",
        "consecutive_misses": 0,
        "progress_percent": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.goals.insert_one({**goal, "_id": goal_id})
    return goal


@api_router.get("/goals")
async def get_goals(user_id: str = Depends(get_user_id)):
    await ensure_user_exists(user_id)
    goals = await db.goals.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return goals


@api_router.get("/goals/{goal_id}")
async def get_goal(goal_id: str, user_id: str = Depends(get_user_id)):
    goal = await db.goals.find_one({"goal_id": goal_id, "user_id": user_id}, {"_id": 0})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    tasks = await db.tasks.find({"goal_id": goal_id}, {"_id": 0}).sort("order", 1).to_list(20)
    anomalies = await db.anomalies.find({"goal_id": goal_id}, {"_id": 0}).to_list(10)
    return {**goal, "tasks": tasks, "anomalies": anomalies}


@api_router.put("/goals/{goal_id}")
async def update_goal(goal_id: str, body: dict, user_id: str = Depends(get_user_id)):
    update_data = {k: v for k, v in body.items() if k not in ["goal_id", "user_id", "_id"]}
    await db.goals.update_one({"goal_id": goal_id, "user_id": user_id}, {"$set": update_data})
    goal = await db.goals.find_one({"goal_id": goal_id}, {"_id": 0})
    return goal


@api_router.post("/goals/{goal_id}/plan")
async def save_plan(goal_id: str, body: PlanSave, user_id: str = Depends(get_user_id)):
    goal = await db.goals.find_one({"goal_id": goal_id, "user_id": user_id}, {"_id": 0})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    # Clear existing tasks/anomalies
    await db.tasks.delete_many({"goal_id": goal_id})
    await db.anomalies.delete_many({"goal_id": goal_id})

    # Save tasks
    today = datetime.now(timezone.utc)
    task_docs = []
    for t in body.tasks:
        offset = t.get("deadline_offset_days", 1)
        task_deadline = (today + timedelta(days=offset)).strftime('%Y-%m-%d')
        task_id = f"task_{uuid.uuid4().hex[:12]}"
        task_docs.append({
            "_id": task_id,
            "task_id": task_id,
            "goal_id": goal_id,
            "user_id": user_id,
            "title": t.get("title", "Task"),
            "duration_minutes": t.get("duration_minutes", 30),
            "task_type": t.get("task_type", "self-reported"),
            "deadline": task_deadline,
            "status": "pending",
            "order": t.get("order", 1),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    if task_docs:
        await db.tasks.insert_many(task_docs)

    # Save anomalies
    anomaly_docs = []
    for a in body.anomalies:
        anomaly_id = f"anomaly_{uuid.uuid4().hex[:12]}"
        anomaly_docs.append({
            "_id": anomaly_id,
            "anomaly_id": anomaly_id,
            "goal_id": goal_id,
            "user_id": user_id,
            "threat": a.get("threat", ""),
            "counter_move": a.get("counter_move", ""),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
    if anomaly_docs:
        await db.anomalies.insert_many(anomaly_docs)

    # Update goal with accountability info
    update_data: dict = {"accountability_message": body.accountability_message}
    if body.accountability_contact:
        update_data["accountability_contact"] = body.accountability_contact
    await db.goals.update_one({"goal_id": goal_id}, {"$set": update_data})

    tasks = await db.tasks.find({"goal_id": goal_id}, {"_id": 0}).sort("order", 1).to_list(20)
    anomalies = await db.anomalies.find({"goal_id": goal_id}, {"_id": 0}).to_list(10)
    return {"tasks": tasks, "anomalies": anomalies}


@api_router.get("/goals/{goal_id}/tasks")
async def get_tasks(goal_id: str, user_id: str = Depends(get_user_id)):
    tasks = await db.tasks.find({"goal_id": goal_id, "user_id": user_id}, {"_id": 0}).sort("order", 1).to_list(20)
    return tasks


@api_router.put("/tasks/{task_id}")
async def update_task(task_id: str, body: TaskUpdate, user_id: str = Depends(get_user_id)):
    update_data = {k: v for k, v in body.dict().items() if v is not None}
    if "status" in update_data and update_data["status"] == "completed":
        update_data["completed_at"] = datetime.now(timezone.utc).isoformat()
        # Update agency score
        await db.users.update_one(
            {"user_id": user_id},
            {"$inc": {"agency_score": 5}}
        )
        # Get goal and update progress
        task = await db.tasks.find_one({"task_id": task_id}, {"_id": 0})
        if task:
            total = await db.tasks.count_documents({"goal_id": task["goal_id"]})
            completed = await db.tasks.count_documents({"goal_id": task["goal_id"], "status": "completed"}) + 1
            progress = int((completed / total) * 100) if total > 0 else 0
            await db.goals.update_one({"goal_id": task["goal_id"]}, {"$set": {"progress_percent": progress}})
            if task.get("status") == "missed":
                await db.goals.update_one({"goal_id": task["goal_id"]}, {"$set": {"consecutive_misses": 0}})
    await db.tasks.update_one({"task_id": task_id, "user_id": user_id}, {"$set": update_data})
    task = await db.tasks.find_one({"task_id": task_id}, {"_id": 0})
    return task

# ─── Journal Endpoints ────────────────────────────────────────────────────────

@api_router.post("/journal")
async def create_journal(body: JournalCreate, user_id: str = Depends(get_user_id)):
    await ensure_user_exists(user_id)
    # Free tier: 8 per month
    start_of_month = datetime.now(timezone.utc).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    count_this_month = await db.journal_entries.count_documents({
        "user_id": user_id,
        "created_at": {"$gte": start_of_month.isoformat()}
    })
    if count_this_month >= 8:
        raise HTTPException(status_code=400, detail="Free tier limit: 8 journal entries per month")

    entry_id = f"journal_{uuid.uuid4().hex[:12]}"
    entry = {
        "_id": entry_id,
        "entry_id": entry_id,
        "user_id": user_id,
        "content": body.content,
        "ai_summary": None,
        "mood_tags": [],
        "image_prompt": None,
        "image_url": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.journal_entries.insert_one(entry)
    return {k: v for k, v in entry.items() if k != "_id"}


@api_router.get("/journal")
async def get_journal(user_id: str = Depends(get_user_id)):
    entries = await db.journal_entries.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return entries


@api_router.put("/journal/{entry_id}")
async def update_journal(entry_id: str, body: JournalUpdate, user_id: str = Depends(get_user_id)):
    update_data = {k: v for k, v in body.dict().items() if v is not None}
    if update_data:
        await db.journal_entries.update_one({"entry_id": entry_id, "user_id": user_id}, {"$set": update_data})
    entry = await db.journal_entries.find_one({"entry_id": entry_id}, {"_id": 0})
    return entry

# ─── Debrief Endpoints ────────────────────────────────────────────────────────

@api_router.post("/debrief")
async def submit_debrief(body: DebriefCreate, user_id: str = Depends(get_user_id)):
    debrief_id = f"debrief_{uuid.uuid4().hex[:12]}"
    debrief = {
        "_id": debrief_id,
        "debrief_id": debrief_id,
        "task_id": body.task_id,
        "goal_id": body.goal_id,
        "user_id": user_id,
        "completed_text": body.completed_text,
        "difficulty_text": body.difficulty_text,
        "proof": body.proof,
        "learning": body.learning,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.debriefs.insert_one(debrief)
    # Bonus agency score for detailed debrief
    total_words = len((body.completed_text + body.difficulty_text + body.proof + body.learning).split())
    if total_words >= 20:
        await db.users.update_one({"user_id": user_id}, {"$inc": {"agency_score": 2}})
    return {k: v for k, v in debrief.items() if k != "_id"}

# ─── Agency Score Endpoints ───────────────────────────────────────────────────

@api_router.get("/agency-score")
async def get_agency_score(user_id: str = Depends(get_user_id)):
    user = await ensure_user_exists(user_id)
    score = min(100, max(0, user.get("agency_score", 50)))
    return {"score": score}


@api_router.post("/agency-score/update")
async def update_agency_score(body: AgencyScoreUpdate, user_id: str = Depends(get_user_id)):
    await ensure_user_exists(user_id)
    await db.users.update_one({"user_id": user_id}, {"$inc": {"agency_score": body.delta}})
    # Clamp to 0-100
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    score = user.get("agency_score", 50)
    if score > 100:
        await db.users.update_one({"user_id": user_id}, {"$set": {"agency_score": 100}})
        score = 100
    if score < 0:
        await db.users.update_one({"user_id": user_id}, {"$set": {"agency_score": 0}})
        score = 0
    return {"score": score}

# ─── Wellness Endpoints ───────────────────────────────────────────────────────

@api_router.get("/wellness/exercises")
async def get_exercises(user_id: str = Depends(get_user_id)):
    # Get session counts per category
    sessions = await db.wellness_sessions.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    category_counts: Dict[str, int] = {}
    for s in sessions:
        cat = s.get("exercise_type", "breathing")
        category_counts[cat] = category_counts.get(cat, 0) + 1

    total_breathing = category_counts.get("breathing", 0)
    total_grounding = category_counts.get("grounding", 0)
    total_focus = category_counts.get("focus", 0)
    total_mindfulness = category_counts.get("mindfulness", 0)
    total_movement = category_counts.get("movement", 0)
    journal_count = await db.journal_entries.count_documents({"user_id": user_id})

    unlock_map = {
        "lullaby-breath": total_breathing >= 7,
        "ocean-wave": total_breathing >= 14,
        "gravity-lock": total_grounding >= 10,
        "brain-dump": total_focus >= 5,
        "lightning-round": total_focus >= 10,
        "weather-report": total_mindfulness >= 5,
        "cloud-watcher": total_grounding >= 10,
        "power-pose": total_movement >= 5,
        "micro-nuke": journal_count >= 5,
    }

    result = []
    for ex in WELLNESS_EXERCISES:
        is_unlocked = ex["unlocked_by_default"] or unlock_map.get(ex["id"], False)
        result.append({**ex, "is_unlocked": is_unlocked})
    return result


@api_router.post("/wellness/session")
async def record_wellness_session(body: WellnessSessionCreate, user_id: str = Depends(get_user_id)):
    await ensure_user_exists(user_id)
    session_id = f"wsession_{uuid.uuid4().hex[:12]}"
    session = {
        "_id": session_id,
        "session_id": session_id,
        "user_id": user_id,
        "exercise_id": body.exercise_id,
        "exercise_type": body.exercise_type,
        "completed_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.wellness_sessions.insert_one(session)
    return {"success": True}

# ─── Admin Analysis Endpoint ─────────────────────────────────────────────────

@api_router.get("/admin/analysis")
async def get_admin_analysis(user_id: str = Depends(get_user_id)):
    user = await ensure_user_exists(user_id)
    goals = await db.goals.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(20)

    for goal in goals:
        tasks = await db.tasks.find({"goal_id": goal["goal_id"]}, {"_id": 0}).sort("order", 1).to_list(20)
        anomalies = await db.anomalies.find({"goal_id": goal["goal_id"]}, {"_id": 0}).to_list(10)
        goal["tasks"] = tasks
        goal["anomalies"] = anomalies

    journals = await db.journal_entries.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(10)
    debriefs = await db.debriefs.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(20)
    wellness_sessions = await db.wellness_sessions.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    score = min(100, max(0, user.get("agency_score", 50)))

    # Build context summary for Claude
    completed_tasks = sum(1 for g in goals for t in g.get("tasks", []) if t.get("status") == "completed")
    skipped_tasks = sum(1 for g in goals for t in g.get("tasks", []) if t.get("status") == "skipped")
    pending_tasks = sum(1 for g in goals for t in g.get("tasks", []) if t.get("status") == "pending")
    total_tasks = completed_tasks + skipped_tasks + pending_tasks

    mood_tags_all: List[str] = []
    for j in journals:
        mood_tags_all.extend(j.get("mood_tags") or [])

    journal_summaries = [j.get("ai_summary", "") for j in journals if j.get("ai_summary")]
    all_anomalies = [a for g in goals for a in g.get("anomalies", [])]

    context_str = f"""
User profile:
- Agency Score: {score}/100
- Belief system: {user.get('belief_system') or 'Not set'}
- Goals created: {len(goals)} (active: {sum(1 for g in goals if g.get('status') == 'active')})
- Task completion: {completed_tasks} done, {skipped_tasks} skipped, {pending_tasks} pending out of {total_tasks} total
- Completion rate: {round(completed_tasks / total_tasks * 100) if total_tasks else 0}%
- Journal entries: {len(journals)}
- Mood tags (recent): {', '.join(mood_tags_all[:20]) if mood_tags_all else 'none'}
- Wellness sessions: {len(wellness_sessions)}

Goals and stated blockers:
{chr(10).join(f"- Goal: {g['title']} | Status: {g['status']} | Progress: {g.get('progress_percent', 0)}% | Anomalies: {'; '.join(a['threat'] for a in g.get('anomalies', []))}" for g in goals[:5])}

Recent journal themes:
{chr(10).join(f"- {s[:100]}" for s in journal_summaries[:5])}

Recent debrief notes:
{chr(10).join(f"- Completed: {d.get('completed_text','')[:60]} | Difficulty: {d.get('difficulty_text','')[:60]}" for d in debriefs[:5])}
"""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"admin_{uuid.uuid4().hex}",
            system_message="You are ARMAAN's behavioral intelligence engine. Analyze user data with brutal honesty and precision. Identify real patterns, not generic advice. Be specific to what this person's data actually shows."
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")

        msg = UserMessage(text=f"""Analyze this user's behavioral data and generate an admin intelligence report.

{context_str}

Return valid JSON only, no markdown:
{{
  "behavioral_summary": "<2-3 sentences: honest assessment of who this user is behaviorally based on the data>",
  "completion_pattern": "<what the task completion data reveals about their follow-through>",
  "anomaly_analysis": [
    {{"pattern": "<specific behavioral anomaly observed>", "evidence": "<what data supports this>", "intervention": "<concrete thing to try>"}},
    {{"pattern": "<specific behavioral anomaly observed>", "evidence": "<what data supports this>", "intervention": "<concrete thing to try>"}},
    {{"pattern": "<specific behavioral anomaly observed>", "evidence": "<what data supports this>", "intervention": "<concrete thing to try>"}}
  ],
  "whats_working": "<what the data shows IS working for this person>",
  "blind_spot": "<the one thing this person is not seeing about their own behavior>",
  "next_action": "<the single most important thing this person should do right now>"
}}""")

        response = await chat.send_message(msg)
        text = response.strip()
        if "```" in text:
            parts = text.split("```")
            for part in parts:
                part = part.strip()
                if part.startswith("json"): part = part[4:].strip()
                if part.startswith("{"): text = part; break
        ai_insights = json.loads(text.strip())
    except Exception as e:
        logger.error(f"Admin analysis error: {e}")
        ai_insights = {
            "behavioral_summary": "Not enough data yet to generate a full behavioral profile. Keep completing tasks and journaling — the patterns will emerge.",
            "completion_pattern": f"You have completed {completed_tasks} of {total_tasks} tasks so far.",
            "anomaly_analysis": [
                {"pattern": "Insufficient data", "evidence": "Need at least 5 completed tasks for pattern detection", "intervention": "Complete your next 3 tasks to unlock behavioral insights"},
            ],
            "whats_working": "You showed up. That matters.",
            "blind_spot": "Complete more tasks before patterns can be identified.",
            "next_action": "Focus on completing the next pending task rather than planning."
        }

    return {
        "user": user,
        "goals": goals,
        "journals": journals,
        "stats": {
            "agency_score": score,
            "total_goals": len(goals),
            "active_goals": sum(1 for g in goals if g.get("status") == "active"),
            "completed_tasks": completed_tasks,
            "skipped_tasks": skipped_tasks,
            "pending_tasks": pending_tasks,
            "total_tasks": total_tasks,
            "completion_rate": round(completed_tasks / total_tasks * 100) if total_tasks else 0,
            "journal_count": len(journals),
            "wellness_sessions": len(wellness_sessions),
            "mood_tags": mood_tags_all[:20],
        },
        "ai_insights": ai_insights,
        "all_anomalies": all_anomalies,
    }


# ─── Profile Endpoint ─────────────────────────────────────────────────────────

@api_router.get("/profile")
async def get_profile(user_id: str = Depends(get_user_id)):
    user = await ensure_user_exists(user_id)
    goals = await db.goals.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(50)
    for goal in goals:
        tasks = await db.tasks.find({"goal_id": goal["goal_id"]}, {"_id": 0}).sort("order", 1).to_list(20)
        anomalies = await db.anomalies.find({"goal_id": goal["goal_id"]}, {"_id": 0}).to_list(10)
        goal["tasks"] = tasks
        goal["anomalies"] = anomalies

    journal_count = await db.journal_entries.count_documents({"user_id": user_id})
    wellness_count = await db.wellness_sessions.count_documents({"user_id": user_id})
    score = min(100, max(0, user.get("agency_score", 50)))

    return {
        "user": user,
        "goals": goals,
        "agency_score": score,
        "journal_count": journal_count,
        "wellness_sessions": wellness_count,
    }

# ─── App setup ────────────────────────────────────────────────────────────────

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
