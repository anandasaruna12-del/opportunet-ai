import os
import smtplib
import sqlite3
from email.message import EmailMessage
from pathlib import Path
from typing import Any

import numpy as np
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from serpapi import GoogleSearch
from sklearn.decomposition import TruncatedSVD
from sqlalchemy.orm import Session

from Backend.agents import (
    AutoApplyAgent,
    OpportunityScoringAgent,
    PeerMatchmakingAgent,
    PeerTeamFormationAgent,
    ReminderAgent,
)
from Backend.auth import hash_password, verify_password
from Backend.database import SessionLocal, engine
from Backend.models import Base, Event, Interaction, User
from Backend.rl import get_reward

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DB_PATH = PROJECT_ROOT / "opportunet.db"
SERPAPI_KEY = os.getenv(
    "SERPAPI_API_KEY",
    "3857e152a7ea34dec2493308601eb256c39b498348fa5fce9cda662dc731e76b",
)

Base.metadata.create_all(bind=engine)


def get_sqlite_connection():
    return sqlite3.connect(str(DB_PATH))


def init_saved_tables():
    conn = get_sqlite_connection()
    cursor = conn.cursor()

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS saved_hackathons (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT,
            title TEXT
        )
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS saved_internships (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT,
            title TEXT
        )
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS saved_workshops (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT,
            title TEXT
        )
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender TEXT,
            receiver TEXT,
            interest TEXT,
            message TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS evaluation_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT,
            item_id TEXT,
            predicted INTEGER,
            actual INTEGER
        )
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS reminders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT NOT NULL,
            title TEXT NOT NULL,
            deadline TEXT NOT NULL,
            notes TEXT DEFAULT '',
            email_enabled INTEGER DEFAULT 1,
            popup_shown INTEGER DEFAULT 0,
            email_sent INTEGER DEFAULT 0,
            status TEXT DEFAULT 'active',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS user_profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT UNIQUE NOT NULL,
            preferred_role TEXT DEFAULT '',
            experience_level TEXT DEFAULT '',
            skills TEXT DEFAULT '',
            team_style TEXT DEFAULT '',
            availability TEXT DEFAULT '',
            preferred_mode TEXT DEFAULT '',
            preferred_categories TEXT DEFAULT '',
            target_stipend TEXT DEFAULT '',
            preferred_duration TEXT DEFAULT '',
            deadline_preference TEXT DEFAULT '',
            about_me TEXT DEFAULT '',
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    conn.commit()
    conn.close()


app = FastAPI()

Base.metadata.create_all(bind=engine)
init_saved_tables()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

reminder_agent = ReminderAgent()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    interests: str


class ChatMessage(BaseModel):
    sender: str
    receiver: str
    interest: str
    message: str


class ReminderCreateRequest(BaseModel):
    user_email: str
    title: str
    deadline: str
    notes: str = ""
    email_enabled: bool = True


class UserProfileRequest(BaseModel):
    user_email: str
    preferred_role: str = ""
    experience_level: str = ""
    skills: str = ""
    team_style: str = ""
    availability: str = ""
    preferred_mode: str = ""
    preferred_categories: str = ""
    target_stipend: str = ""
    preferred_duration: str = ""
    deadline_preference: str = ""
    about_me: str = ""


class OpportunityScoreRequest(BaseModel):
    user_email: str
    category: str
    opportunities: list[dict[str, Any]]


hackathons_data = [
    {
        "title": "AI Innovation Hackathon",
        "organizer": "Google",
        "mode": "Online",
        "deadline": "2026-02-10",
    },
    {
        "title": "Smart India Hackathon",
        "organizer": "Govt of India",
        "mode": "Offline",
        "deadline": "2026-03-01",
    },
]

workshops_data = [
    {
        "title": "Full Stack Web Workshop",
        "platform": "Udemy",
        "mode": "Online",
        "date": "2026-02-15",
    },
    {
        "title": "AI and ML Bootcamp",
        "platform": "Coursera",
        "mode": "Online",
        "date": "2026-02-20",
    },
]

internships_data = [
    {
        "title": "Software Developer Intern",
        "company": "Microsoft",
        "duration": "3 Months",
        "stipend": "Rs 25,000",
    },
    {
        "title": "Data Science Intern",
        "company": "Startup",
        "duration": "6 Months",
        "stipend": "Rs 15,000",
    },
]


def run_hybrid_search(query_label: str, interest: str = "", user_email: str | None = None):
    params = {
        "engine": "google",
        "q": f"student {query_label} {interest}".strip(),
        "api_key": SERPAPI_KEY,
        "num": 20,
    }

    search = GoogleSearch(params)
    results = search.get_dict()
    filtered = []

    conn = None
    cursor = None

    if user_email:
        conn = get_sqlite_connection()
        cursor = conn.cursor()

    for result in results.get("organic_results", []):
        title = result.get("title", "")
        title_lower = title.lower()

        if not interest or interest.lower() in title_lower:
            filtered.append(
                {
                    "title": title,
                    "link": result.get("link"),
                    "source": "Google Search",
                    "matched_interest": interest,
                }
            )

            if cursor:
                cursor.execute(
                    """
                    INSERT INTO evaluation_logs (user_email, item_id, predicted, actual)
                    VALUES (?, ?, 1, 0)
                    """,
                    (user_email, title),
                )

        if len(filtered) == 20:
            break

    if conn:
        conn.commit()
        conn.close()

    return filtered


def load_user_reminders(user_email: str):
    conn = get_sqlite_connection()
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT id, user_email, title, deadline, notes, email_enabled, popup_shown, email_sent, status, created_at
        FROM reminders
        WHERE user_email = ? AND status = 'active'
        ORDER BY deadline ASC, created_at DESC
        """,
        (user_email,),
    )
    rows = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return rows


def load_user_profile(user_email: str):
    conn = get_sqlite_connection()
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT user_email, preferred_role, experience_level, skills, team_style, availability,
               preferred_mode, preferred_categories, target_stipend, preferred_duration,
               deadline_preference, about_me
        FROM user_profiles
        WHERE user_email = ?
        """,
        (user_email,),
    )
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def send_reminder_email(to_email: str, subject: str, body: str):
    host = os.getenv("SMTP_HOST")
    port = int(os.getenv("SMTP_PORT", "587"))
    username = os.getenv("SMTP_USER")
    password = os.getenv("SMTP_PASSWORD")
    from_email = os.getenv("SMTP_FROM", username or "")
    use_tls = os.getenv("SMTP_USE_TLS", "true").lower() == "true"

    if not host or not username or not password or not from_email:
        return False, "SMTP is not configured"

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = from_email
    message["To"] = to_email
    message.set_content(body)

    try:
        with smtplib.SMTP(host, port, timeout=15) as server:
            if use_tls:
                server.starttls()
            server.login(username, password)
            server.send_message(message)
        return True, "Email sent"
    except Exception as exc:
        return False, f"Email failed: {exc}"


def evaluate_reminders(user_email: str):
    reminders = load_user_reminders(user_email)
    notifications = []

    conn = get_sqlite_connection()
    cursor = conn.cursor()

    for reminder in reminders:
        analysis = reminder_agent.check_deadline(reminder["deadline"], reminder["title"])
        reminder["analysis"] = analysis

        should_notify = analysis.get("should_popup", False) and not reminder["popup_shown"]
        email_status = "not_requested"

        if should_notify:
            if reminder["email_enabled"] and analysis.get("should_email") and not reminder["email_sent"]:
                subject, body = reminder_agent.build_email_content(
                    reminder["title"],
                    analysis,
                    reminder.get("notes", ""),
                )
                sent, email_status = send_reminder_email(user_email, subject, body)
                if sent:
                    cursor.execute(
                        "UPDATE reminders SET email_sent = 1 WHERE id = ?",
                        (reminder["id"],),
                    )
            elif reminder["email_enabled"] and reminder["email_sent"]:
                email_status = "already_sent"

            cursor.execute(
                "UPDATE reminders SET popup_shown = 1 WHERE id = ?",
                (reminder["id"],),
            )
            notifications.append(
                {
                    "id": reminder["id"],
                    "title": reminder["title"],
                    "deadline": reminder["deadline"],
                    "notes": reminder["notes"],
                    "email_enabled": bool(reminder["email_enabled"]),
                    "analysis": analysis,
                    "popup": reminder_agent.build_popup_message(reminder["title"], analysis),
                    "email_status": email_status,
                }
            )

        if analysis.get("urgency") == "expired":
            cursor.execute(
                "UPDATE reminders SET status = 'expired' WHERE id = ?",
                (reminder["id"],),
            )

    conn.commit()
    conn.close()

    return reminders, notifications


@app.post("/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(User.email == data.email).first()
    if existing_user:
        return {"error": "User already exists"}

    user = User(
        name=data.name,
        email=data.email,
        password=hash_password(data.password),
        interests=data.interests,
    )

    db.add(user)
    db.commit()

    return {"message": "User registered successfully"}


@app.get("/login")
def login(email: str, password: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email).first()

    if not user:
        return {"error": "User not found"}

    if not verify_password(password, user.password):
        return {"error": "Invalid password"}

    return {
        "message": "Login successful",
        "user": user.name,
        "email": user.email,
        "has_profile": load_user_profile(user.email) is not None,
    }


@app.get("/")
def home():
    return {"message": "OpportuNet AI Backend is running"}


@app.get("/api/hackathons")
def get_hackathons():
    return hackathons_data


@app.get("/api/workshops")
def get_workshops():
    return workshops_data


@app.get("/api/internships")
def get_internships():
    return internships_data


@app.get("/api/hybrid/hackathons")
def hybrid_hackathons(interest: str = "", user_email: str | None = None):
    return run_hybrid_search("hackathons", interest, user_email)


@app.get("/api/hybrid/workshops")
def hybrid_workshops(interest: str = "", user_email: str | None = None):
    return run_hybrid_search("workshops", interest, user_email)


@app.get("/api/hybrid/internships")
def hybrid_internships(interest: str = "", user_email: str | None = None):
    return run_hybrid_search("internships", interest, user_email)


@app.get("/agent/peers")
def agent_peers(email: str, interest: str = "", db: Session = Depends(get_db)):
    peer_agent = PeerMatchmakingAgent(db)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        return {"error": "User not found"}

    matches = peer_agent.find_peers(user, interest)

    return {
        "user": user.name,
        "agent": "PeerMatchmakingAgent",
        "total_matches": len(matches),
        "recommended_peers": matches,
    }


@app.post("/agent/opportunity-score")
def agent_opportunity_score(data: OpportunityScoreRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.user_email).first()
    if not user:
        return {"error": "User not found"}

    profile = load_user_profile(data.user_email)
    scoring_agent = OpportunityScoringAgent(profile)

    return {
        "agent": "OpportunityScoringAgent",
        "category": data.category,
        "scored_opportunities": scoring_agent.rank_opportunities(
            user,
            data.category,
            data.opportunities,
        ),
    }


@app.get("/agent/team-formation")
def agent_team_formation(
    email: str,
    interest: str = "",
    opportunity_title: str = "",
    team_size: int = 4,
    db: Session = Depends(get_db),
):
    team_agent = PeerTeamFormationAgent(db)
    user = db.query(User).filter(User.email == email).first()

    if not user:
        return {"error": "User not found"}

    return {
        "user": user.name,
        "agent": "PeerTeamFormationAgent",
        "team_plan": team_agent.build_team(user, interest, team_size, opportunity_title),
    }


@app.get("/agent/reminder")
def agent_reminder(deadline: str, title: str = "Opportunity"):
    return {
        "agent": "ReminderAgent",
        "analysis": reminder_agent.check_deadline(deadline, title),
    }


@app.get("/api/profile")
def get_profile(user_email: str):
    profile = load_user_profile(user_email)
    return {
        "user_email": user_email,
        "profile": profile,
        "has_profile": profile is not None,
    }


@app.post("/api/profile")
def save_profile(data: UserProfileRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.user_email).first()
    if not user:
        return {"error": "User not found"}

    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO user_profiles (
            user_email, preferred_role, experience_level, skills, team_style, availability,
            preferred_mode, preferred_categories, target_stipend, preferred_duration,
            deadline_preference, about_me, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(user_email) DO UPDATE SET
            preferred_role=excluded.preferred_role,
            experience_level=excluded.experience_level,
            skills=excluded.skills,
            team_style=excluded.team_style,
            availability=excluded.availability,
            preferred_mode=excluded.preferred_mode,
            preferred_categories=excluded.preferred_categories,
            target_stipend=excluded.target_stipend,
            preferred_duration=excluded.preferred_duration,
            deadline_preference=excluded.deadline_preference,
            about_me=excluded.about_me,
            updated_at=CURRENT_TIMESTAMP
        """,
        (
            data.user_email,
            data.preferred_role,
            data.experience_level,
            data.skills,
            data.team_style,
            data.availability,
            data.preferred_mode,
            data.preferred_categories,
            data.target_stipend,
            data.preferred_duration,
            data.deadline_preference,
            data.about_me,
        ),
    )
    conn.commit()
    conn.close()

    return {"message": "Profile saved successfully"}


@app.post("/api/reminders")
def create_reminder(data: ReminderCreateRequest):
    analysis = reminder_agent.check_deadline(data.deadline, data.title)
    if analysis.get("error"):
        return {"error": analysis["error"]}

    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT id FROM reminders
        WHERE user_email = ? AND title = ? AND deadline = ? AND status = 'active'
        """,
        (data.user_email, data.title, data.deadline),
    )
    existing = cursor.fetchone()
    if existing:
        conn.close()
        return {
            "message": "Reminder already exists",
            "reminder_id": existing[0],
            "analysis": analysis,
        }

    cursor.execute(
        """
        INSERT INTO reminders (user_email, title, deadline, notes, email_enabled)
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            data.user_email,
            data.title,
            data.deadline,
            data.notes,
            int(data.email_enabled),
        ),
    )
    reminder_id = cursor.lastrowid
    conn.commit()
    conn.close()

    return {
        "message": "Reminder created",
        "reminder_id": reminder_id,
        "analysis": analysis,
    }


@app.get("/api/reminders")
def get_reminders(user_email: str):
    reminders = load_user_reminders(user_email)
    enriched = []

    for reminder in reminders:
        reminder["email_enabled"] = bool(reminder["email_enabled"])
        reminder["popup_shown"] = bool(reminder["popup_shown"])
        reminder["email_sent"] = bool(reminder["email_sent"])
        reminder["analysis"] = reminder_agent.check_deadline(reminder["deadline"], reminder["title"])
        enriched.append(reminder)

    return enriched


@app.get("/api/reminders/check")
def check_reminders(user_email: str):
    reminders, notifications = evaluate_reminders(user_email)
    return {
        "total_active": len(reminders),
        "notifications": notifications,
    }


@app.delete("/api/reminders/{reminder_id}")
def delete_reminder(reminder_id: int):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM reminders WHERE id = ?", (reminder_id,))
    conn.commit()
    conn.close()
    return {"message": "Reminder deleted"}


@app.get("/agent/auto-apply")
def agent_auto_apply(user_email: str, event_title: str, db: Session = Depends(get_db)):
    auto_apply_agent = AutoApplyAgent(db)
    return auto_apply_agent.apply(user_email, event_title)


@app.get("/agent/workflow/{email}")
def agent_workflow(
    email: str,
    event_title: str,
    deadline: str | None = None,
    interest: str = "",
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return {"error": "User not found"}

    peer_agent = PeerMatchmakingAgent(db)
    auto_apply_agent = AutoApplyAgent(db)

    reminder_analysis = None
    if deadline:
        reminder_analysis = reminder_agent.check_deadline(deadline, event_title)

    return {
        "user": user.name,
        "workflow": {
            "peer_agent": peer_agent.find_peers(user, interest),
            "auto_apply_agent": auto_apply_agent.apply(email, event_title),
            "reminder_agent": reminder_analysis,
        },
        "summary": "This endpoint shows how multiple agents collaborate for one opportunity.",
    }


@app.post("/api/hackathons/save")
def save_hackathon(user_email: str, title: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()

    cursor.execute(
        "SELECT 1 FROM saved_hackathons WHERE user_email = ? AND title = ?",
        (user_email, title),
    )

    if cursor.fetchone():
        conn.close()
        return {"message": "Already saved"}

    cursor.execute(
        "INSERT INTO saved_hackathons (user_email, title) VALUES (?, ?)",
        (user_email, title),
    )

    conn.commit()
    conn.close()
    return {"message": "Hackathon saved"}


@app.get("/api/hackathons/saved")
def get_saved_hackathons(user_email: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT title FROM saved_hackathons WHERE user_email = ?",
        (user_email,),
    )
    rows = cursor.fetchall()
    conn.close()
    return [{"title": row[0]} for row in rows]


@app.get("/api/hackathons/saved/count")
def saved_count(user_email: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT COUNT(*) FROM saved_hackathons WHERE user_email = ?",
        (user_email,),
    )
    count = cursor.fetchone()[0]
    conn.close()
    return {"count": count}


@app.delete("/api/hackathons/unsave")
def unsave_hackathon(user_email: str, title: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "DELETE FROM saved_hackathons WHERE user_email = ? AND title = ?",
        (user_email, title),
    )
    conn.commit()
    conn.close()
    return {"message": "Removed"}


@app.post("/api/internships/save")
def save_internship(user_email: str, title: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()

    cursor.execute(
        "SELECT 1 FROM saved_internships WHERE user_email = ? AND title = ?",
        (user_email, title),
    )

    if cursor.fetchone():
        conn.close()
        return {"message": "Already saved"}

    cursor.execute(
        "INSERT INTO saved_internships (user_email, title) VALUES (?, ?)",
        (user_email, title),
    )

    conn.commit()
    conn.close()
    return {"message": "Internship saved"}


@app.get("/api/internships/saved")
def get_saved_internships(user_email: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT title FROM saved_internships WHERE user_email = ?",
        (user_email,),
    )
    rows = cursor.fetchall()
    conn.close()
    return [{"title": row[0]} for row in rows]


@app.get("/api/internships/saved/count")
def internships_saved_count(user_email: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT COUNT(*) FROM saved_internships WHERE user_email = ?",
        (user_email,),
    )
    count = cursor.fetchone()[0]
    conn.close()
    return {"count": count}


@app.delete("/api/internships/unsave")
def unsave_internship(user_email: str, title: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "DELETE FROM saved_internships WHERE user_email = ? AND title = ?",
        (user_email, title),
    )
    conn.commit()
    conn.close()
    return {"message": "Removed"}


@app.post("/api/workshops/save")
def save_workshop(user_email: str, title: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()

    cursor.execute(
        "SELECT 1 FROM saved_workshops WHERE user_email = ? AND title = ?",
        (user_email, title),
    )

    if cursor.fetchone():
        conn.close()
        return {"message": "Already saved"}

    cursor.execute(
        "INSERT INTO saved_workshops (user_email, title) VALUES (?, ?)",
        (user_email, title),
    )

    conn.commit()
    conn.close()
    return {"message": "Workshop saved"}


@app.get("/api/workshops/saved")
def get_saved_workshops(user_email: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT title FROM saved_workshops WHERE user_email = ?",
        (user_email,),
    )
    rows = cursor.fetchall()
    conn.close()
    return [{"title": row[0]} for row in rows]


@app.get("/api/workshops/saved/count")
def workshops_saved_count(user_email: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT COUNT(*) FROM saved_workshops WHERE user_email = ?",
        (user_email,),
    )
    count = cursor.fetchone()[0]
    conn.close()
    return {"count": count}


@app.delete("/api/workshops/unsave")
def unsave_workshop(user_email: str, title: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "DELETE FROM saved_workshops WHERE user_email = ? AND title = ?",
        (user_email, title),
    )
    conn.commit()
    conn.close()
    return {"message": "Removed"}


@app.post("/api/chat/send")
def send_message(data: ChatMessage):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO messages (sender, receiver, interest, message) VALUES (?, ?, ?, ?)",
        (data.sender, data.receiver, data.interest, data.message),
    )
    conn.commit()
    conn.close()
    return {"status": "sent"}


@app.get("/api/chat/messages")
def get_messages(user1: str, user2: str, interest: str):
    conn = get_sqlite_connection()
    cursor = conn.cursor()
    cursor.execute(
        """
        SELECT sender, message, timestamp
        FROM messages
        WHERE interest = ?
        AND ((sender = ? AND receiver = ?) OR (sender = ? AND receiver = ?))
        ORDER BY timestamp ASC
        """,
        (interest, user1, user2, user2, user1),
    )
    rows = cursor.fetchall()
    conn.close()

    return [
        {"sender": row[0], "message": row[1], "timestamp": row[2]}
        for row in rows
    ]


@app.get("/add-event")
def add_event(title: str, tag: str, db: Session = Depends(get_db)):
    if not title or not tag:
        return {"error": "Title and tag are required"}

    existing_event = db.query(Event).filter(Event.title == title).first()
    if existing_event:
        return {"error": "Event already exists"}

    event = Event(title=title, tag=tag, category="general")
    db.add(event)
    db.commit()
    return {"message": "Event added"}


@app.get("/recommend/{email}")
def recommend(email: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return {"error": "User not found"}

    user_interests = [item.strip().lower() for item in user.interests.split(",")]
    events = db.query(Event).all()

    recommended = [event.title for event in events if event.tag in user_interests]

    return {"user": user.name, "recommended_events": recommended}


@app.post("/interact")
def interact(user_email: str, event_title: str, action: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == user_email).first()
    event = db.query(Event).filter(Event.title == event_title).first()

    if not user or not event:
        return {"error": "User or Event not found"}

    interaction = Interaction(
        user_id=user.id,
        event_id=event.id,
        action=action,
        reward=get_reward(action),
    )

    db.add(interaction)
    db.commit()
    return {"message": "Interaction recorded", "reward": interaction.reward}


@app.get("/ml-recommend/{email}")
def ml_recommend(email: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return {"error": "User not found"}

    users = db.query(User).all()
    events = db.query(Event).all()
    interactions = db.query(Interaction).all()

    if not interactions or len(users) < 2 or len(events) < 2:
        return {"message": "Not enough data yet"}

    user_ids = {current_user.id: idx for idx, current_user in enumerate(users)}
    event_ids = {event.id: idx for idx, event in enumerate(events)}

    matrix = np.zeros((len(users), len(events)))

    for record in interactions:
        matrix[user_ids[record.user_id]][event_ids[record.event_id]] += record.reward

    component_count = min(2, matrix.shape[0] - 1, matrix.shape[1] - 1)
    if component_count < 1:
        return {"message": "Not enough data yet"}

    svd = TruncatedSVD(n_components=component_count)
    latent = svd.fit_transform(matrix)
    scores = np.dot(latent, svd.components_)

    user_index = user_ids[user.id]
    ranked_events = np.argsort(scores[user_index])[::-1]

    seen = set()
    recommendations = []

    for index in ranked_events:
        title = events[index].title
        if title not in seen:
            recommendations.append(title)
            seen.add(title)
        if len(recommendations) == 3:
            break

    return {"user": user.name, "ml_recommendations": recommendations}


@app.post("/add-opportunity")
def add_opportunity(title: str, category: str, tag: str, db: Session = Depends(get_db)):
    event = Event(title=title, category=category.lower(), tag=tag.lower())
    db.add(event)
    db.commit()
    return {"message": "Opportunity added"}


@app.get("/recommend/opportunities")
def recommend_opportunities(email: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return {"error": "User not found"}

    user_interests = [item.strip().lower() for item in user.interests.split(",")]
    events = db.query(Event).all()

    recommendations = []
    for event in events:
        if event.tag in user_interests:
            recommendations.append(
                {
                    "title": event.title,
                    "category": event.category,
                    "tag": event.tag,
                }
            )

    return {
        "user": user.name,
        "recommended_opportunities": recommendations,
    }
