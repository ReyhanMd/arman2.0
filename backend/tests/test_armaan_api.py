"""ARMAAN Backend API Tests - Goals, Journal, AI, Wellness, Profile"""
import pytest
import requests
import os

BASE_URL = os.environ.get('EXPO_PUBLIC_BACKEND_URL', '').rstrip('/')
TEST_USER = "TEST_user_armaan_001"
HEADERS = {"x-user-id": TEST_USER}

created_goal_id = None
created_journal_id = None


@pytest.fixture(scope="module")
def api():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json", "x-user-id": TEST_USER})
    return session


# ─── User ────────────────────────────────────────────────────────────────────

class TestUsers:
    """User init and update endpoints"""

    def test_init_user(self, api):
        r = api.post(f"{BASE_URL}/api/users/init", json={"user_id": TEST_USER})
        assert r.status_code == 200
        data = r.json()
        assert data["user_id"] == TEST_USER
        print("PASS: init user")

    def test_get_me(self, api):
        r = api.get(f"{BASE_URL}/api/users/me")
        assert r.status_code == 200
        data = r.json()
        assert "agency_score" in data
        print("PASS: get me")

    def test_update_user(self, api):
        r = api.put(f"{BASE_URL}/api/users/me", json={"belief_system": "Stoicism"})
        assert r.status_code == 200
        print("PASS: update user")


# ─── Goals ───────────────────────────────────────────────────────────────────

class TestGoals:
    """Goal CRUD"""

    def test_create_goal(self, api):
        global created_goal_id
        r = api.post(f"{BASE_URL}/api/goals", json={
            "title": "TEST_ Launch MVP in 30 days",
            "deadline": "2026-03-01",
            "deadline_score": 7,
            "deadline_reason": "Achievable with daily effort"
        })
        assert r.status_code == 200, f"Failed: {r.text}"
        data = r.json()
        assert "goal_id" in data
        assert data["title"] == "TEST_ Launch MVP in 30 days"
        created_goal_id = data["goal_id"]
        print(f"PASS: create goal - {created_goal_id}")

    def test_get_goals(self, api):
        r = api.get(f"{BASE_URL}/api/goals")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        print("PASS: get goals")

    def test_get_goal_by_id(self, api):
        assert created_goal_id, "No goal created yet"
        r = api.get(f"{BASE_URL}/api/goals/{created_goal_id}")
        assert r.status_code == 200
        data = r.json()
        assert data["goal_id"] == created_goal_id
        print("PASS: get goal by id")

    def test_save_plan(self, api):
        assert created_goal_id
        r = api.post(f"{BASE_URL}/api/goals/{created_goal_id}/plan", json={
            "tasks": [
                {"title": "TEST_ Task 1", "duration_minutes": 30, "task_type": "digital", "deadline_offset_days": 1, "order": 1},
                {"title": "TEST_ Task 2", "duration_minutes": 60, "task_type": "self-reported", "deadline_offset_days": 3, "order": 2}
            ],
            "anomalies": [
                {"threat": "Distraction", "counter_move": "Phone away"}
            ],
            "accountability_message": "TEST_ accountability message"
        })
        assert r.status_code == 200
        data = r.json()
        assert len(data["tasks"]) == 2
        print("PASS: save plan")


# ─── AI Endpoints ─────────────────────────────────────────────────────────────

class TestAI:
    """AI endpoint tests"""

    def test_audit_deadline(self, api):
        r = api.post(f"{BASE_URL}/api/ai/audit-deadline", json={
            "goal": "Build a mobile app",
            "deadline": "2026-06-01"
        })
        assert r.status_code == 200
        data = r.json()
        assert "score" in data
        assert 1 <= data["score"] <= 10
        assert "reason" in data
        print(f"PASS: audit deadline - score {data['score']}")

    def test_mission_plan(self, api):
        r = api.post(f"{BASE_URL}/api/ai/mission-plan", json={
            "goal": "Launch mobile app",
            "deadline": "2026-06-01",
            "confidence": 7,
            "weekly_load": "moderate",
            "hours_per_day": 2.0,
            "blockers": "Procrastination"
        })
        assert r.status_code == 200
        data = r.json()
        assert "tasks" in data
        assert "anomalies" in data
        assert len(data["tasks"]) >= 1
        print(f"PASS: mission plan - {len(data['tasks'])} tasks")

    def test_journal_summary(self, api):
        r = api.post(f"{BASE_URL}/api/ai/journal-summary", json={
            "content": "Today I worked on my goal for 2 hours. I felt focused but tired."
        })
        assert r.status_code == 200
        data = r.json()
        assert "summary" in data
        assert "mood_tags" in data
        assert "image_prompt" in data
        print("PASS: journal summary")


# ─── Journal ─────────────────────────────────────────────────────────────────

class TestJournal:
    """Journal CRUD"""

    def test_create_journal(self, api):
        global created_journal_id
        r = api.post(f"{BASE_URL}/api/journal", json={
            "content": "TEST_ Today was a productive day. I completed my tasks."
        })
        assert r.status_code == 200
        data = r.json()
        assert "entry_id" in data
        created_journal_id = data["entry_id"]
        print(f"PASS: create journal - {created_journal_id}")

    def test_get_journals(self, api):
        r = api.get(f"{BASE_URL}/api/journal")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        print("PASS: get journals")

    def test_update_journal(self, api):
        assert created_journal_id
        r = api.put(f"{BASE_URL}/api/journal/{created_journal_id}", json={
            "ai_summary": "TEST_ A reflective day with progress.",
            "mood_tags": ["focused", "tired"]
        })
        assert r.status_code == 200
        data = r.json()
        assert data["ai_summary"] == "TEST_ A reflective day with progress."
        print("PASS: update journal")


# ─── Wellness ─────────────────────────────────────────────────────────────────

class TestWellness:
    """Wellness endpoints"""

    def test_get_exercises(self, api):
        r = api.get(f"{BASE_URL}/api/wellness/exercises")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) > 0
        assert "is_unlocked" in data[0]
        print(f"PASS: get exercises - {len(data)} exercises")

    def test_record_session(self, api):
        r = api.post(f"{BASE_URL}/api/wellness/session", json={
            "exercise_id": "box-breathing",
            "exercise_type": "breathing"
        })
        assert r.status_code == 200
        data = r.json()
        assert data["success"] is True
        print("PASS: record wellness session")


# ─── Agency Score ─────────────────────────────────────────────────────────────

class TestAgencyScore:
    """Agency score endpoints"""

    def test_get_agency_score(self, api):
        r = api.get(f"{BASE_URL}/api/agency-score")
        assert r.status_code == 200
        data = r.json()
        assert "score" in data
        assert 0 <= data["score"] <= 100
        print(f"PASS: agency score - {data['score']}")

    def test_update_agency_score(self, api):
        r = api.post(f"{BASE_URL}/api/agency-score/update", json={"delta": 5, "reason": "test"})
        assert r.status_code == 200
        data = r.json()
        assert "score" in data
        print("PASS: update agency score")


# ─── Profile ─────────────────────────────────────────────────────────────────

class TestProfile:
    """Profile endpoint"""

    def test_get_profile(self, api):
        r = api.get(f"{BASE_URL}/api/profile")
        assert r.status_code == 200
        data = r.json()
        assert "user" in data
        assert "goals" in data
        assert "agency_score" in data
        print("PASS: profile endpoint")
