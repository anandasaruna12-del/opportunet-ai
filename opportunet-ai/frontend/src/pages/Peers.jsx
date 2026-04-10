import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import GlassHeader from "../components/GlassHeader";

const API_BASE = "http://127.0.0.1:8001";

export default function Peers() {
  const navigate = useNavigate();

  const email = localStorage.getItem("userEmail");
  const selectedInterest = localStorage.getItem("selectedInterest");
  const selectedOpportunityTitle =
    localStorage.getItem("selectedOpportunityTitle") || selectedInterest;

  const [peers, setPeers] = useState([]);
  const [teamPlan, setTeamPlan] = useState(null);
  const [error, setError] = useState("");
  const [teamNotice, setTeamNotice] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!email || !selectedInterest) {
      setError("Missing context. Please select an opportunity again.");
      setLoading(false);
      return;
    }

    Promise.allSettled([
      axios.get(`${API_BASE}/agent/peers`, {
        params: {
          email,
          interest: selectedInterest,
        },
      }),
      axios.get(`${API_BASE}/agent/team-formation`, {
        params: {
          email,
          interest: selectedInterest,
          opportunity_title: selectedOpportunityTitle,
          team_size: 4,
        },
      }),
    ])
      .then(([peersResult, teamResult]) => {
        if (peersResult.status === "fulfilled") {
          setPeers(peersResult.value.data.recommended_peers || []);
        } else {
          setError("Failed to load peer matches.");
        }

        if (teamResult.status === "fulfilled") {
          setTeamPlan(teamResult.value.data.team_plan || null);
          setTeamNotice("");
        } else {
          setTeamPlan(null);
          setTeamNotice("Team formation agent is temporarily unavailable. Peer matching still works.");
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, [email, selectedInterest]);

  if (loading) {
    return (
      <div style={loadingStyle}>
        <h2>Finding peers and building your team...</h2>
      </div>
    );
  }

  if (error) {
    return (
      <div style={loadingStyle}>
        <h2>{error}</h2>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      <GlassHeader title="Peer Matchmaking" />

      <div style={contentStyle}>
        <h1>Recommended Peers</h1>
        <p style={{ opacity: 0.72 }}>
          Based on hackathon: <strong>{selectedOpportunityTitle}</strong>
        </p>

        {teamPlan ? (
          <div style={teamSection}>
            <div style={teamHeader}>
              <div>
                <p style={eyebrowStyle}>Peer Team Formation Agent</p>
                <h2 style={{ marginTop: "6px" }}>{teamPlan.team_name}</h2>
              </div>
              <span style={scoreBadge}>Team Score {teamPlan.team_score}</span>
            </div>

            <p style={summaryStyle}>{teamPlan.summary}</p>

            {teamPlan.captain ? (
              <div style={captainCard}>
                <p style={eyebrowStyle}>Captain Selection</p>
                <h3 style={{ marginTop: "8px" }}>{teamPlan.captain.name}</h3>
                <p style={{ opacity: 0.72 }}>{teamPlan.captain.email}</p>
                <p style={reasonText}>{teamPlan.captain.reason}</p>
              </div>
            ) : null}

            <div style={teamGrid}>
              {teamPlan.members.map((member) => (
                <div key={member.email} style={teamCard}>
                  <p style={roleBadge}>{member.assigned_role}</p>
                  <h3 style={{ marginTop: "12px" }}>{member.name}</h3>
                  <p style={{ opacity: 0.7 }}>{member.email}</p>
                  <p style={reasonText}>{member.reason}</p>
                  <p style={strengthText}>
                    Strengths: <strong>{member.strengths.join(", ")}</strong>
                  </p>
                </div>
              ))}
            </div>

            {teamPlan.collaboration_plan?.length ? (
              <div style={planSection}>
                <p style={eyebrowStyle}>Collaboration Plan</p>
                <div style={planGrid}>
                  {teamPlan.collaboration_plan.map((step, index) => (
                    <div key={`${step.owner}-${index}`} style={planCard}>
                      <p style={planOwner}>{step.owner}</p>
                      <p style={planRole}>{step.role}</p>
                      <p style={planTask}>{step.task}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {teamPlan.alternative_suggestions?.length ? (
              <div style={alternativesSection}>
                <p style={eyebrowStyle}>Alternative Team Suggestions</p>
                <div style={alternativeGrid}>
                  {teamPlan.alternative_suggestions.map((suggestion) => (
                    <div key={suggestion.label} style={alternativeCard}>
                      <h3>{suggestion.label}</h3>
                      <p style={summaryStyle}>{suggestion.description}</p>
                      <div style={{ marginTop: "12px" }}>
                        {suggestion.members.map((member) => (
                          <p key={`${suggestion.label}-${member.name}`} style={altMember}>
                            <strong>{member.name}</strong> - {member.assigned_role}
                          </p>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {!teamPlan && teamNotice ? (
          <div style={noticeCard}>
            <p>{teamNotice}</p>
          </div>
        ) : null}

        {peers.length === 0 && (
          <p style={{ marginTop: "24px", opacity: 0.6 }}>
            No peers found yet.
          </p>
        )}

        <div style={peerGrid}>
          {peers.map((peer) => (
            <div key={peer.email} className="hover-lift" style={peerCard}>
              <h3>{peer.name}</h3>
              <p style={{ opacity: 0.7 }}>{peer.email}</p>

              <p style={{ marginTop: "12px" }}>
                Match Score: <strong>{peer.match_score}</strong>
              </p>
              <p style={reasonText}>{peer.reason}</p>

              <button
                className="glow-btn"
                style={chatButton}
                onClick={() =>
                  navigate("/chat", {
                    state: {
                      peerEmail: peer.email,
                      interest: selectedInterest,
                    },
                  })
                }
              >
                Chat
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  paddingTop: "140px",
  color: "white",
  background:
    "radial-gradient(1200px circle at top, #2f35ff 0%, #0b0f2a 45%, #050814 100%)",
};

const loadingStyle = {
  padding: "80px",
  color: "white",
};

const contentStyle = {
  maxWidth: "1200px",
  margin: "0 auto",
  padding: "0 24px 80px",
};

const teamSection = {
  marginTop: "36px",
  background: "rgba(255,255,255,0.08)",
  borderRadius: "28px",
  padding: "28px",
  border: "1px solid rgba(255,255,255,0.1)",
};

const noticeCard = {
  marginTop: "36px",
  background: "rgba(255,255,255,0.08)",
  borderRadius: "20px",
  padding: "20px",
  border: "1px solid rgba(255,255,255,0.1)",
  opacity: 0.88,
};

const teamHeader = {
  display: "flex",
  justifyContent: "space-between",
  gap: "16px",
  alignItems: "flex-start",
  flexWrap: "wrap",
};

const eyebrowStyle = {
  fontSize: "11px",
  textTransform: "uppercase",
  letterSpacing: "0.14em",
  color: "#9aa6ff",
};

const scoreBadge = {
  borderRadius: "999px",
  padding: "10px 14px",
  background: "rgba(143, 150, 255, 0.22)",
  color: "#dbe0ff",
  fontSize: "13px",
};

const summaryStyle = {
  marginTop: "12px",
  opacity: 0.8,
  lineHeight: 1.6,
};

const teamGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "20px",
  marginTop: "24px",
};

const captainCard = {
  marginTop: "20px",
  background: "rgba(255,255,255,0.06)",
  borderRadius: "22px",
  padding: "20px",
};

const teamCard = {
  background: "rgba(255,255,255,0.06)",
  borderRadius: "22px",
  padding: "20px",
};

const roleBadge = {
  display: "inline-block",
  padding: "6px 12px",
  borderRadius: "999px",
  background: "rgba(79,91,255,0.25)",
  color: "#cfd2ff",
  fontSize: "12px",
};

const reasonText = {
  marginTop: "10px",
  opacity: 0.8,
  lineHeight: 1.5,
};

const strengthText = {
  marginTop: "12px",
  fontSize: "14px",
  opacity: 0.9,
};

const planSection = {
  marginTop: "28px",
};

const planGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "16px",
  marginTop: "14px",
};

const planCard = {
  background: "rgba(255,255,255,0.06)",
  borderRadius: "20px",
  padding: "18px",
};

const planOwner = {
  fontWeight: 700,
};

const planRole = {
  marginTop: "6px",
  fontSize: "13px",
  color: "#cfd2ff",
};

const planTask = {
  marginTop: "10px",
  lineHeight: 1.55,
  opacity: 0.84,
};

const alternativesSection = {
  marginTop: "28px",
};

const alternativeGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: "16px",
  marginTop: "14px",
};

const alternativeCard = {
  background: "rgba(255,255,255,0.06)",
  borderRadius: "20px",
  padding: "18px",
};

const altMember = {
  marginTop: "8px",
  opacity: 0.86,
};

const peerGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: "24px",
  marginTop: "40px",
};

const peerCard = {
  background: "rgba(255,255,255,0.08)",
  padding: "24px",
  borderRadius: "20px",
};

const chatButton = {
  marginTop: "16px",
  padding: "10px 16px",
  borderRadius: "999px",
  background: "#4f5bff",
  color: "white",
  border: "none",
  cursor: "pointer",
};
