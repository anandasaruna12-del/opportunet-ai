import { useEffect, useState } from "react";
import axios from "axios";
import GlassHeader from "../components/GlassHeader";

const API_BASE = "http://127.0.0.1:8001";

function formatFutureDate(daysFromToday = 7) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return date.toISOString().split("T")[0];
}

export default function Internships() {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState("");
  const email = localStorage.getItem("userEmail");

  useEffect(() => {
    setLoading(true);
    axios
      .get(`${API_BASE}/api/hybrid/internships`)
      .then(async (res) => {
        const opportunities = res.data || [];
        if (!email) {
          setData(opportunities);
          return;
        }

        try {
          const scoreResponse = await axios.post(`${API_BASE}/agent/opportunity-score`, {
            user_email: email,
            category: "internships",
            opportunities,
          });
          setData(scoreResponse.data.scored_opportunities || opportunities);
        } catch (error) {
          setData(opportunities);
          setStatusMessage("Showing internships without personal scoring right now.");
        }
      })
      .catch(() => {
        setStatusMessage("Could not load internships.");
      })
      .finally(() => setLoading(false));
  }, [email]);

  const saveInternship = async (title) => {
    const email = localStorage.getItem("userEmail");
    if (!email) {
      setStatusMessage("Please log in to save opportunities.");
      return;
    }

    const response = await axios.post(`${API_BASE}/api/internships/save`, null, {
      params: {
        user_email: email,
        title,
      },
    });

    setStatusMessage(response.data.message || "Internship saved.");
  };

  const createReminder = async (internship) => {
    const email = localStorage.getItem("userEmail");
    if (!email) {
      setStatusMessage("Please log in to create reminders.");
      return;
    }

    const response = await axios.post(`${API_BASE}/api/reminders`, {
      user_email: email,
      title: internship.title,
      deadline: internship.deadline || formatFutureDate(7),
      notes: "Reminder created from the internships page.",
      email_enabled: true,
    });

    setStatusMessage(response.data.message || "Reminder created.");
  };

  const filtered = data.filter((internship) =>
    internship.title.toLowerCase().includes(search.toLowerCase())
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
      <GlassHeader title="Internships" />

      <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "40px 20px" }}>
        <h1 className="fade-up">Explore Internships</h1>
        <p className="fade-up" style={{ opacity: 0.7 }}>
          Start your professional journey
        </p>

        <input
          placeholder="Search internships..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          style={searchStyle}
        />

        {statusMessage ? <p style={statusStyle}>{statusMessage}</p> : null}

        {loading && <p style={{ marginTop: "40px" }}>Loading internships...</p>}

        {!loading && filtered.length === 0 && (
          <p style={{ marginTop: "40px", opacity: 0.7 }}>
            No internships found.
          </p>
        )}

        <div style={gridStyle}>
          {filtered.map((internship, index) => (
            <div key={index} className="hover-lift fade-up" style={cardStyle}>
              <span style={badgeStyle}>
                {internship.score_label || "Opportunity Match"}
                {internship.fit_score ? ` • ${internship.fit_score}` : ""}
              </span>

              <h3>{internship.title}</h3>
              <p style={{ opacity: 0.7 }}>Source: {internship.source || "Online"}</p>
              {internship.score_reason ? (
                <p style={scoreReasonStyle}>{internship.score_reason}</p>
              ) : null}

              <div style={buttonRow}>
                <button
                  className="glow-btn"
                  style={btnOutline}
                  onClick={() => saveInternship(internship.title).catch(() => {
                    setStatusMessage("Could not save this internship.");
                  })}
                >
                  Interested
                </button>

                <button
                  className="glow-btn"
                  style={btnOutline}
                  onClick={() => createReminder(internship).catch(() => {
                    setStatusMessage("Could not create reminder.");
                  })}
                >
                  Set Reminder
                </button>

                <button
                  className="glow-btn"
                  style={btnFilled}
                  onClick={() => window.open(internship.link, "_blank")}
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
