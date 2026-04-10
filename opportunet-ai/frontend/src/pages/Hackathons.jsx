import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import GlassHeader from "../components/GlassHeader";

const API_BASE = "http://127.0.0.1:8001";

function formatFutureDate(daysFromToday = 7) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().split("T")[0];
}

export default function Hackathons() {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");
  const email = localStorage.getItem("userEmail");

  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    axios
      .get(`${API_BASE}/api/hybrid/hackathons`)
      .then(async (res) => {
        const opportunities = res.data || [];
        if (!email) {
          setData(opportunities);
          return;
        }

        try {
          const scoreResponse = await axios.post(`${API_BASE}/agent/opportunity-score`, {
            user_email: email,
            category: "hackathons",
            opportunities,
          });
          setData(scoreResponse.data.scored_opportunities || opportunities);
        } catch (error) {
          setData(opportunities);
          setStatusMessage("Showing hackathons without personal scoring right now.");
        }
      })
      .catch(() => {
        setStatusMessage("Could not load hackathons.");
      })
      .finally(() => setLoading(false));
  }, [email]);

  const saveHackathon = async (title) => {
    const email = localStorage.getItem("userEmail");
    if (!email) {
      setStatusMessage("Please log in to save opportunities.");
      return;
    }

    const response = await axios.post(`${API_BASE}/api/hackathons/save`, null, {
      params: {
        user_email: email,
        title,
      },
    });
    setStatusMessage(response.data.message || "Saved to your interests.");
  };

  const createReminder = async (title, deadline) => {
    const email = localStorage.getItem("userEmail");
    if (!email) {
      setStatusMessage("Please log in to create reminders.");
      return;
    }

    const response = await axios.post(`${API_BASE}/api/reminders`, {
      user_email: email,
      title,
      deadline: deadline || formatFutureDate(7),
      notes: "Reminder created from the hackathons page.",
      email_enabled: true,
    });

    setStatusMessage(response.data.message || "Reminder created.");
  };

  const filtered = data.filter((hackathon) =>
    hackathon.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div
      style={{
        minHeight: "100vh",
        paddingTop: "140px",
        background:
          "radial-gradient(1200px circle at top, #2f35ff 0%, #0b0f2a 45%, #050814 100%)",
        color: "white",
      }}
    >
      <GlassHeader title="Hackathons" />

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 20px" }}>
        <h1 className="fade-up">Explore Hackathons</h1>
        <p className="fade-up" style={{ opacity: 0.7 }}>
          Discover and collaborate on real opportunities
        </p>

        <input
          placeholder="Search hackathons..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={searchStyle}
        />

        {statusMessage ? <p style={statusStyle}>{statusMessage}</p> : null}

        {loading && <p style={{ marginTop: "40px" }}>Loading hackathons...</p>}

        {!loading && filtered.length === 0 && (
          <p style={{ marginTop: "40px", opacity: 0.7 }}>
            No hackathons found.
          </p>
        )}

        <div style={gridStyle}>
          {filtered.map((hackathon, index) => (
            <div key={index} className="hover-lift fade-up" style={cardStyle}>
              <span style={badgeStyle}>
                {hackathon.score_label || "Opportunity Match"}
                {hackathon.fit_score ? ` • ${hackathon.fit_score}` : ""}
              </span>

              <h3>{hackathon.title}</h3>
              <p style={{ opacity: 0.7 }}>Source: {hackathon.source || "Online"}</p>
              {hackathon.score_reason ? (
                <p style={scoreReasonStyle}>{hackathon.score_reason}</p>
              ) : null}

              <div style={buttonRow}>
                <button
                  className="glow-btn"
                  style={btnOutline}
                  onClick={() => saveHackathon(hackathon.title).catch(() => {
                    setStatusMessage("Could not save this hackathon.");
                  })}
                >
                  Interested
                </button>

                <button
                  className="glow-btn"
                  style={btnOutline}
                  onClick={() => createReminder(hackathon.title, hackathon.deadline).catch(() => {
                    setStatusMessage("Could not create reminder.");
                  })}
                >
                  Set Reminder
                </button>

                <button
                  className="glow-btn"
                  style={btnOutline}
                  onClick={() => {
                    localStorage.setItem("selectedOpportunityTitle", hackathon.title);
                    localStorage.setItem(
                      "selectedInterest",
                      hackathon.matched_interest || hackathon.title
                    );
                    navigate("/peers");
                  }}
                >
                  Find Peers
                </button>

                <button
                  className="glow-btn"
                  style={btnFilled}
                  onClick={() => window.open(hackathon.link, "_blank")}
                >
                  Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const searchStyle = {
  marginTop: "30px",
  padding: "14px 20px",
  width: "100%",
  maxWidth: "420px",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.3)",
  background: "rgba(255,255,255,0.08)",
  color: "white",
  outline: "none",
};

const statusStyle = {
  marginTop: "16px",
  color: "#d7dbff",
  opacity: 0.9,
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
  gap: "24px",
  marginTop: "40px",
};

const cardStyle = {
  background: "rgba(255,255,255,0.08)",
  padding: "28px",
  borderRadius: "24px",
};

const badgeStyle = {
  display: "inline-block",
  marginBottom: "12px",
  padding: "6px 14px",
  borderRadius: "999px",
  fontSize: "12px",
  background: "rgba(79,91,255,0.25)",
  color: "#cfd2ff",
};

const scoreReasonStyle = {
  marginTop: "10px",
  opacity: 0.82,
  lineHeight: 1.5,
};

const buttonRow = {
  display: "flex",
  gap: "10px",
  marginTop: "20px",
  flexWrap: "wrap",
};

const btnOutline = {
  padding: "8px 14px",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.3)",
  background: "transparent",
  color: "white",
  cursor: "pointer",
};

const btnFilled = {
  padding: "8px 16px",
  borderRadius: "999px",
  border: "none",
  background: "#4f5bff",
  color: "white",
  cursor: "pointer",
};
