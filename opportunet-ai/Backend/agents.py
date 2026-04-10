from datetime import datetime
import re

import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

from Backend.models import Event, Interaction, User
from Backend.rl import get_reward

INTEREST_KEYWORDS = {
    "ai": ["ai", "artificial intelligence", "genai"],
    "web": ["web", "frontend", "backend", "full stack", "fullstack"],
    "data": ["data", "analytics", "analysis"],
    "blockchain": ["blockchain", "web3"],
    "cloud": ["cloud", "aws", "azure", "gcp", "devops"],
    "cyber": ["cyber", "cybersecurity", "security"],
    "ml": ["ml", "machine learning", "deep learning"],
}

ALL_INTERESTS = list(INTEREST_KEYWORDS.keys())


def normalize_interest_tokens(*values):
    tokens = set()

    for value in values:
        if not value:
            continue

        lowered = value.lower().replace("/", " ").replace("&", " and ")
        parts = [part.strip() for part in lowered.replace(";", ",").split(",")]

        for part in parts:
            if not part:
                continue

            tokens.add(part)

            for canonical, keywords in INTEREST_KEYWORDS.items():
                if any(keyword in part for keyword in keywords):
                    tokens.add(canonical)

    return tokens


class PeerMatchmakingAgent:
    def __init__(self, db):
        self.db = db

    def _vectorize(self, interests):
        normalized = normalize_interest_tokens(interests)
        vector = [1 if interest in normalized else 0 for interest in ALL_INTERESTS]
        return np.array(vector, dtype=float).reshape(1, -1)

    def _build_reason(self, shared_interests, context_interest):
        if shared_interests:
            focus = ", ".join(shared_interests)
            return f"Strong overlap in {focus}, which makes collaboration easier."

        if context_interest:
            return f"Recommended because of the current focus on {context_interest.lower()}."

        return "Recommended based on similar opportunity interests."

    def find_peers(self, user, context_interest="", limit=5):
        users = self.db.query(User).all()
        user_tokens = normalize_interest_tokens(user.interests, context_interest)
        user_vec = self._vectorize(",".join(user_tokens))
        user_focus = {token for token in user_tokens if token in ALL_INTERESTS}

        matches = []

        for peer in users:
            if peer.email == user.email:
                continue

            peer_tokens = normalize_interest_tokens(peer.interests)
            peer_vec = self._vectorize(",".join(peer_tokens))
            peer_focus = {token for token in peer_tokens if token in ALL_INTERESTS}
            shared_interests = sorted(user_focus & peer_focus)

            cosine_score = 0.0
            if user_vec.any() and peer_vec.any():
                cosine_score = float(cosine_similarity(user_vec, peer_vec)[0][0])

            overlap_score = len(shared_interests) / max(len(user_focus), 1)
            final_score = int(round(((cosine_score * 0.6) + (overlap_score * 0.4)) * 100))

            if final_score < 25:
                continue

            focus_list = shared_interests if shared_interests else ["general"]
            intro_message = (
                f"Hi {peer.name}, I noticed we both care about {', '.join(focus_list)}. "
                f"Would you like to connect and explore opportunities together?"
            )

            matches.append(
                {
                    "name": peer.name,
                    "email": peer.email,
                    "match_score": final_score,
                    "shared_interests": shared_interests,
                    "reason": self._build_reason(shared_interests, context_interest),
                    "suggested_message": intro_message,
                }
            )

        matches.sort(key=lambda item: item["match_score"], reverse=True)
        return matches[:limit]


TEAM_ROLE_BLUEPRINTS = [
    {
        "role": "Team Lead",
        "focus": ["ai", "ml", "data", "web", "cloud", "blockchain", "cyber"],
        "description": "Keeps the team aligned with the problem statement and final direction.",
    },
    {
        "role": "Research and AI Specialist",
        "focus": ["ai", "ml", "data"],
        "description": "Handles idea research, model thinking, and technical problem solving.",
    },
    {
        "role": "Full Stack Builder",
        "focus": ["web", "cloud"],
        "description": "Builds the application flow, UI, backend, and deployment pieces.",
    },
    {
        "role": "Security and Platform Engineer",
        "focus": ["cyber", "cloud", "blockchain"],
        "description": "Strengthens architecture, reliability, and security thinking.",
    },
    {
        "role": "Presentation and Strategy Lead",
        "focus": ["data", "web", "ai", "blockchain"],
        "description": "Shapes the pitch, explains the impact, and organizes delivery.",
    },
]


class PeerTeamFormationAgent:
    def __init__(self, db):
        self.db = db

    def _user_focus(self, user, context_interest=""):
        tokens = normalize_interest_tokens(user.interests, context_interest)
        return {token for token in tokens if token in ALL_INTERESTS}

    def _pick_primary_strength(self, focus_set):
        for interest in ALL_INTERESTS:
            if interest in focus_set:
                return interest
        return "general"

    def _score_candidate_for_role(self, candidate_focus, user_focus, role_focus, context_focus):
        role_overlap = len(candidate_focus & set(role_focus))
        context_overlap = len(candidate_focus & context_focus)
        complement_score = len(candidate_focus - user_focus)
        shared_score = len(candidate_focus & user_focus)
        return (role_overlap * 5) + (context_overlap * 4) + (complement_score * 3) + shared_score

    def _context_focus(self, context_interest="", opportunity_title=""):
        tokens = normalize_interest_tokens(context_interest, opportunity_title)
        focus = {token for token in tokens if token in ALL_INTERESTS}
        if not focus and context_interest:
            fallback = normalize_interest_tokens(context_interest)
            focus = {token for token in fallback if token in ALL_INTERESTS}
        return focus

    def _assemble_team(self, user, candidate_pool, context_focus, role_sequence):
        user_focus = self._user_focus(user)
        team_members = [
            {
                "name": user.name,
                "email": user.email,
                "assigned_role": "Team Lead",
                "strengths": sorted(user_focus) or ["general"],
                "reason": "Chosen as the anchor member because this team is being built around this user.",
            }
        ]
        used_emails = {user.email}
        covered_strengths = set(user_focus)

        for role_blueprint in role_sequence:
            best_candidate = None
            best_score = -1

            for candidate in candidate_pool:
                if candidate.email in used_emails:
                    continue

                candidate_focus = self._user_focus(candidate)
                if not candidate_focus:
                    continue

                score = self._score_candidate_for_role(
                    candidate_focus,
                    covered_strengths,
                    role_blueprint["focus"],
                    context_focus,
                )

                if score > best_score:
                    best_score = score
                    best_candidate = candidate

            if best_candidate is None:
                continue

            best_focus = self._user_focus(best_candidate)
            role_strengths = sorted(best_focus & set(role_blueprint["focus"])) or sorted(best_focus)
            team_members.append(
                {
                    "name": best_candidate.name,
                    "email": best_candidate.email,
                    "assigned_role": role_blueprint["role"],
                    "strengths": sorted(best_focus),
                    "reason": (
                        f"Selected for {role_blueprint['role']} because of strength in "
                        f"{', '.join(role_strengths)}."
                    ),
                }
            )
            used_emails.add(best_candidate.email)
            covered_strengths.update(best_focus)

        return team_members, covered_strengths

    def _choose_captain(self, team_members, context_focus):
        best_member = None
        best_score = -1

        team_strength_sets = {
            member["email"]: set(member.get("strengths", [])) & set(ALL_INTERESTS)
            for member in team_members
        }

        for member in team_members:
            member_focus = team_strength_sets[member["email"]]
            breadth_score = len(member_focus) * 4
            context_score = len(member_focus & context_focus) * 5
            collaboration_score = 0

            for peer in team_members:
                if peer["email"] == member["email"]:
                    continue
                collaboration_score += len(member_focus & team_strength_sets[peer["email"]])

            final_score = breadth_score + context_score + collaboration_score
            if final_score > best_score:
                best_score = final_score
                best_member = member

        if not best_member:
            return {
                "name": team_members[0]["name"],
                "email": team_members[0]["email"],
                "reason": "Chosen as default captain because this user initiated the team formation.",
            }

        return {
            "name": best_member["name"],
            "email": best_member["email"],
            "reason": (
                f"Chosen as captain because {best_member['name']} has the strongest balance of "
                "hackathon-relevant skills and team-wide compatibility."
            ),
        }

    def _build_collaboration_plan(self, team_members, opportunity_title=""):
        kickoff_title = opportunity_title or "the hackathon"
        plan = []

        for member in team_members:
            role = member["assigned_role"]
            if role == "Team Lead":
                task = f"Break down {kickoff_title} into milestones and keep the team aligned."
            elif role == "Research and AI Specialist":
                task = "Research the problem, validate ideas, and own the core intelligent feature."
            elif role == "Full Stack Builder":
                task = "Build the interface, backend flow, and working demo integration."
            elif role == "Security and Platform Engineer":
                task = "Handle architecture reliability, deployment, and security checks."
            else:
                task = "Own the pitch, demo story, slides, and final presentation polish."

            plan.append(
                {
                    "owner": member["name"],
                    "role": role,
                    "task": task,
                }
            )

        return plan

    def _build_alternative_suggestions(self, user, candidate_pool, context_focus, opportunity_title=""):
        suggestion_modes = [
            {
                "label": "Balanced Team",
                "role_sequence": TEAM_ROLE_BLUEPRINTS[1:4],
                "description": "A well-rounded mix for building, research, and presentation.",
            },
            {
                "label": "Technical Team",
                "role_sequence": [
                    TEAM_ROLE_BLUEPRINTS[1],
                    TEAM_ROLE_BLUEPRINTS[2],
                    TEAM_ROLE_BLUEPRINTS[3],
                ],
                "description": "Best when the hackathon demands strong implementation depth.",
            },
            {
                "label": "Pitch-Ready Team",
                "role_sequence": [
                    TEAM_ROLE_BLUEPRINTS[4],
                    TEAM_ROLE_BLUEPRINTS[2],
                    TEAM_ROLE_BLUEPRINTS[1],
                ],
                "description": "Best when presentation quality and storytelling matter most.",
            },
        ]

        suggestions = []
        for mode in suggestion_modes:
            members, strengths = self._assemble_team(user, candidate_pool, context_focus, mode["role_sequence"])
            suggestions.append(
                {
                    "label": mode["label"],
                    "description": mode["description"],
                    "team_name": f"{opportunity_title or 'Opportunity'} {mode['label']}",
                    "members": [
                        {
                            "name": member["name"],
                            "assigned_role": member["assigned_role"],
                        }
                        for member in members
                    ],
                    "strengths": sorted(strengths) or ["general"],
                }
            )

        return suggestions

    def build_team(self, user, context_interest="", team_size=4, opportunity_title=""):
        users = self.db.query(User).all()
        user_focus = self._user_focus(user, context_interest)
        candidate_pool = [candidate for candidate in users if candidate.email != user.email]
        context_focus = self._context_focus(context_interest, opportunity_title)

        if team_size < 2:
            team_size = 2
        if team_size > 5:
            team_size = 5

        desired_roles = TEAM_ROLE_BLUEPRINTS[1:team_size]
        selected_team, covered_strengths = self._assemble_team(
            user,
            candidate_pool,
            context_focus,
            desired_roles,
        )

        missing_strengths = [
            interest for interest in ALL_INTERESTS if interest not in covered_strengths
        ]
        team_score = min(100, 40 + (len(covered_strengths) * 8) + (len(selected_team) * 6))
        captain = self._choose_captain(selected_team, context_focus)
        collaboration_plan = self._build_collaboration_plan(selected_team, opportunity_title)
        alternatives = self._build_alternative_suggestions(
            user,
            candidate_pool,
            context_focus,
            opportunity_title,
        )

        team_label = opportunity_title or (context_interest.title() if context_interest else "Opportunity")

        return {
            "team_name": f"{team_label} Squad",
            "team_size": len(selected_team),
            "team_score": team_score,
            "context_interest": context_interest,
            "opportunity_title": opportunity_title,
            "members": selected_team,
            "captain": captain,
            "collaboration_plan": collaboration_plan,
            "alternative_suggestions": alternatives,
            "covered_strengths": sorted(covered_strengths),
            "missing_strengths": missing_strengths[:3],
            "summary": (
                f"This team is optimized for {opportunity_title or 'the selected hackathon'} by balancing shared "
                "interest with complementary roles so the group can research, build, secure, and present effectively."
            ),
        }


class OpportunityScoringAgent:
    def __init__(self, profile):
        self.profile = profile or {}

    def _profile_tokens(self):
        return normalize_interest_tokens(
            self.profile.get("skills", ""),
            self.profile.get("preferred_categories", ""),
            self.profile.get("preferred_role", ""),
            self.profile.get("about_me", ""),
        )

    def _preferred_categories(self):
        return normalize_interest_tokens(self.profile.get("preferred_categories", ""))

    def _extract_amount(self, value):
        if not value:
            return 0

        digits = re.sub(r"[^\d]", "", str(value))
        return int(digits) if digits else 0

    def _deadline_bonus(self, deadline_value):
        if not deadline_value:
            return 0

        try:
            deadline = datetime.strptime(deadline_value, "%Y-%m-%d").date()
        except ValueError:
            return 0

        days_left = (deadline - datetime.today().date()).days
        preference = (self.profile.get("deadline_preference") or "balanced").lower()

        if days_left < 0:
            return -10

        if preference == "urgent":
            return 12 if days_left <= 10 else 3
        if preference == "long_term":
            return 10 if days_left >= 10 else 2
        return 8 if 3 <= days_left <= 14 else 4

    def score_opportunity(self, user, category, opportunity):
        user_tokens = normalize_interest_tokens(user.interests)
        profile_tokens = self._profile_tokens()
        preferred_categories = self._preferred_categories()
        opportunity_tokens = normalize_interest_tokens(
            opportunity.get("title", ""),
            opportunity.get("category", category),
            opportunity.get("matched_interest", ""),
            opportunity.get("company", ""),
            opportunity.get("platform", ""),
        )
        opportunity_focus = {token for token in opportunity_tokens if token in ALL_INTERESTS}

        interest_overlap = len(opportunity_focus & user_tokens) * 20
        profile_overlap = len(opportunity_focus & profile_tokens) * 12
        category_bonus = 16 if opportunity_focus & preferred_categories else 0

        preferred_mode = (self.profile.get("preferred_mode") or "").lower()
        mode_value = (opportunity.get("mode") or "").lower()
        mode_bonus = 10 if preferred_mode and preferred_mode in mode_value else 0

        stipend_bonus = 0
        preferred_stipend = self._extract_amount(self.profile.get("target_stipend", ""))
        opportunity_stipend = self._extract_amount(opportunity.get("stipend", ""))
        if category == "internships" and preferred_stipend:
            if opportunity_stipend >= preferred_stipend:
                stipend_bonus = 12
            elif opportunity_stipend >= preferred_stipend * 0.7:
                stipend_bonus = 6

        duration_bonus = 0
        preferred_duration = (self.profile.get("preferred_duration") or "").lower()
        duration_value = (opportunity.get("duration") or "").lower()
        if preferred_duration and duration_value and preferred_duration in duration_value:
            duration_bonus = 8

        deadline_bonus = self._deadline_bonus(opportunity.get("deadline") or opportunity.get("date"))
        base_score = 35 + interest_overlap + profile_overlap + category_bonus + mode_bonus + stipend_bonus + duration_bonus + deadline_bonus
        final_score = max(35, min(98, base_score))

        reasons = []
        if opportunity_focus & user_tokens:
            reasons.append(
                f"Matches your interests in {', '.join(sorted(opportunity_focus & user_tokens))}."
            )
        if opportunity_focus & profile_tokens:
            reasons.append(
                f"Also aligns with your profile strengths in {', '.join(sorted(opportunity_focus & profile_tokens))}."
            )
        if mode_bonus:
            reasons.append(f"Fits your preferred mode: {opportunity.get('mode')}.")
        if stipend_bonus:
            reasons.append("Stipend is close to your preferred target.")
        if duration_bonus:
            reasons.append(f"Duration matches your preference for {self.profile.get('preferred_duration')}.")
        if deadline_bonus > 0:
            reasons.append("Timing matches your deadline preference.")
        if not reasons:
            reasons.append("Recommended as a general fit based on your current profile.")

        return {
            **opportunity,
            "fit_score": final_score,
            "score_label": (
                "Excellent Fit" if final_score >= 85 else
                "Strong Match" if final_score >= 70 else
                "Good Option"
            ),
            "score_reason": " ".join(reasons[:3]),
        }

    def rank_opportunities(self, user, category, opportunities):
        scored = [
            self.score_opportunity(user, category, opportunity)
            for opportunity in opportunities
        ]
        scored.sort(key=lambda item: item["fit_score"], reverse=True)
        return scored


class ReminderAgent:
    def check_deadline(self, deadline_str, title="Opportunity"):
        try:
            deadline = datetime.strptime(deadline_str, "%Y-%m-%d").date()
        except ValueError:
            return {
                "title": title,
                "deadline": deadline_str,
                "error": "Use deadline format YYYY-MM-DD",
                "should_popup": False,
                "should_email": False,
            }

        today = datetime.today().date()
        days_left = (deadline - today).days

        if days_left < 0:
            return {
                "title": title,
                "deadline": str(deadline),
                "days_left": days_left,
                "urgency": "expired",
                "decision": "close",
                "status": "Deadline has already passed.",
                "recommended_action": "Archive this opportunity and move to the next best option.",
                "should_popup": True,
                "should_email": False,
            }

        if days_left == 0:
            return {
                "title": title,
                "deadline": str(deadline),
                "days_left": days_left,
                "urgency": "critical",
                "decision": "notify_now",
                "status": "Deadline is today.",
                "recommended_action": "Submit the application immediately and double-check required documents.",
                "should_popup": True,
                "should_email": True,
            }

        if days_left <= 2:
            return {
                "title": title,
                "deadline": str(deadline),
                "days_left": days_left,
                "urgency": "high",
                "decision": "notify_now",
                "status": f"Deadline is very close: {days_left} day(s) left.",
                "recommended_action": "Prioritize this opportunity and complete the application today.",
                "should_popup": True,
                "should_email": True,
            }

        if days_left <= 7:
            return {
                "title": title,
                "deadline": str(deadline),
                "days_left": days_left,
                "urgency": "medium",
                "decision": "notify_soon",
                "status": f"Deadline is within a week: {days_left} day(s) left.",
                "recommended_action": "Prepare resume, portfolio, and answers before the final rush.",
                "should_popup": True,
                "should_email": True,
            }

        return {
            "title": title,
            "deadline": str(deadline),
            "days_left": days_left,
            "urgency": "low",
            "decision": "monitor",
            "status": f"There is still enough time: {days_left} day(s) left.",
            "recommended_action": "Keep this in your shortlist and review it again later.",
            "should_popup": False,
            "should_email": False,
        }

    def build_popup_message(self, title, analysis):
        return {
            "title": title,
            "headline": analysis.get("status", "Reminder update available."),
            "action": analysis.get("recommended_action", "Review this opportunity."),
            "urgency": analysis.get("urgency", "low"),
        }

    def build_email_content(self, title, analysis, notes=""):
        subject = f"OpportuNet Reminder: {title}"
        body_lines = [
            f"Reminder for: {title}",
            f"Deadline: {analysis.get('deadline', 'N/A')}",
            f"Status: {analysis.get('status', '')}",
            f"Recommended action: {analysis.get('recommended_action', '')}",
        ]

        if notes:
            body_lines.append(f"Notes: {notes}")

        return subject, "\n".join(body_lines)


class AutoApplyAgent:
    def __init__(self, db):
        self.db = db

    def _event_tokens(self, event):
        return normalize_interest_tokens(event.title, event.tag, event.category)

    def _score_fit(self, user_tokens, event_tokens):
        user_focus = {token for token in user_tokens if token in ALL_INTERESTS}
        event_focus = {token for token in event_tokens if token in ALL_INTERESTS}
        shared = sorted(user_focus & event_focus)

        if not event_focus:
            return 0, shared

        fit_score = int(round((len(shared) / len(event_focus)) * 100))
        return min(fit_score, 100), shared

    def apply(self, user_email, event_title):
        user = self.db.query(User).filter(User.email == user_email).first()
        event = self.db.query(Event).filter(Event.title == event_title).first()

        if not user:
            return {"error": "User not found"}

        if not event:
            return {"error": "Event not found"}

        user_tokens = normalize_interest_tokens(user.interests)
        event_tokens = self._event_tokens(event)
        fit_score, shared_interests = self._score_fit(user_tokens, event_tokens)

        existing_application = (
            self.db.query(Interaction)
            .filter(
                Interaction.user_id == user.id,
                Interaction.event_id == event.id,
                Interaction.action == "register",
            )
            .first()
        )

        if existing_application:
            return {
                "agent": "AutoApplyAgent",
                "decision": "already_applied",
                "status": "Application already exists for this user and event.",
                "fit_score": fit_score,
                "shared_interests": shared_interests,
                "next_steps": [
                    "Track the application outcome.",
                    "Prepare for interview or shortlist follow-up.",
                ],
            }

        if fit_score >= 50:
            interaction = Interaction(
                user_id=user.id,
                event_id=event.id,
                action="register",
                reward=get_reward("register"),
            )
            self.db.add(interaction)
            self.db.commit()

            return {
                "agent": "AutoApplyAgent",
                "decision": "submitted",
                "status": "Application was auto-submitted because the match score is strong.",
                "fit_score": fit_score,
                "shared_interests": shared_interests,
                "next_steps": [
                    "Send a confirmation to the user dashboard.",
                    "Set a reminder for the next important deadline.",
                ],
            }

        review_reason = (
            "The opportunity does not strongly match the user's interests yet."
            if fit_score < 30
            else "The opportunity is moderately relevant and needs manual review."
        )

        return {
            "agent": "AutoApplyAgent",
            "decision": "needs_review",
            "status": review_reason,
            "fit_score": fit_score,
            "shared_interests": shared_interests,
            "next_steps": [
                "Show the event to the user for approval.",
                "Ask the user to confirm whether they still want to apply.",
            ],
        }
