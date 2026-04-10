import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE = "http://127.0.0.1:8001";

function normalizeReminderList(data) {
  return Array.isArray(data) ? data : [];
}

function normalizeDateInput(value) {
  if (!value) {
    return "";
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [first, second, year] = value.split("/");
    return `${year}-${second}-${first}`;
  }

  return value;
}

function extractRequestError(error, fallbackMessage) {
  const responseData = error?.response?.data;

  if (typeof responseData === "string" && responseData.trim()) {
    return responseData;
  }

  if (responseData?.error) {
    return responseData.error;
  }

  if (responseData?.detail) {
    return typeof responseData.detail === "string"
      ? responseData.detail
      : fallbackMessage;
  }

  if (error?.message) {
    return `${fallbackMessage} ${error.message}`;
  }

  return fallbackMessage;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const name = localStorage.getItem("userName");
  const email = localStorage.getItem("userEmail");

  const [savedHackathons, setSavedHackathons] = useState(0);
  const [savedInternships, setSavedInternships] = useState(0);
  const [savedWorkshops, setSavedWorkshops] = useState(0);
  const [reminders, setReminders] = useState([]);
  const [toastReminder, setToastReminder] = useState(null);
  const [isReminderMinimized, setIsReminderMinimized] = useState(true);
  const [formState, setFormState] = useState({
    title: "",
    deadline: "",
    notes: "",
    email_enabled: true,
  });
  const [reminderStatus, setReminderStatus] = useState("");
  const [isSavingReminder, setIsSavingReminder] = useState(false);

  const loadCounts = async () => {
    if (!email) {
      return;
    }

    const [hackathonsRes, internshipsRes, workshopsRes] = await Promise.all([
      axios.get(`${API_BASE}/api/hackathons/saved/count`, {
        params: { user_email: email },
      }),
      axios.get(`${API_BASE}/api/internships/saved/count`, {
        params: { user_email: email },
      }),
      axios.get(`${API_BASE}/api/workshops/saved/count`, {
        params: { user_email: email },
      }),
    ]);

    setSavedHackathons(hackathonsRes.data.count);
    setSavedInternships(internshipsRes.data.count);
    setSavedWorkshops(workshopsRes.data.count);
  };

  const loadReminders = async () => {
    if (!email) {
      setReminders([]);
      return;
    }

    const response = await axios.get(`${API_BASE}/api/reminders`, {
      params: { user_email: email },
    });

    setReminders(normalizeReminderList(response.data));
  };

  const checkReminderNotifications = async () => {
    if (!email) {
      return;
    }

    const response = await axios.get(`${API_BASE}/api/reminders/check`, {
      params: { user_email: email },
    });

    if (response.data.notifications?.length > 0) {
      setToastReminder(response.data.notifications[0]);
      setIsReminderMinimized(false);
      await loadReminders();
    }
  };

  useEffect(() => {
    if (!email) {
      setReminderStatus("Please log in again to use reminders.");
      return undefined;
    }

    const initializeDashboard = async () => {
      try {
        await loadCounts();
        await loadReminders();
        await checkReminderNotifications();
      } catch (error) {
        setReminders([]);
        setReminderStatus(
          extractRequestError(
            error,
            "Could not load reminders. Make sure the backend is running on port 8001."
          )
        );
      }
    };

    initializeDashboard();

    const intervalId = setInterval(() => {
      checkReminderNotifications().catch((error) => {
        setReminderStatus(
          extractRequestError(error, "Reminder check failed.")
        );
      });
    }, 60000);

    return () => clearInterval(intervalId);
  }, [email]);

  const logout = () => {
    localStorage.clear();
    navigate("/login");
  };

  const handleReminderChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormState((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const createReminder = async (event) => {
    event.preventDefault();

    const normalizedDeadline = normalizeDateInput(formState.deadline);

    if (!formState.title || !normalizedDeadline || !email) {
      setReminderStatus("Add a title and deadline first.");
      return;
    }

    setIsSavingReminder(true);
    setReminderStatus("");

    try {
      const response = await axios.post(`${API_BASE}/api/reminders`, {
        user_email: email,
        title: formState.title,
        deadline: normalizedDeadline,
        notes: formState.notes,
        email_enabled: formState.email_enabled,
      });

      if (response.data.error) {
        setReminderStatus(response.data.error);
      } else {
        setReminderStatus(response.data.message || "Reminder created successfully.");
        setFormState({
          title: "",
          deadline: "",
          notes: "",
          email_enabled: true,
        });
        await loadReminders();
        await checkReminderNotifications();
      }
    } catch (error) {
      setReminderStatus(
        extractRequestError(error, "Could not create reminder.")
      );
    } finally {
      setIsSavingReminder(false);
    }
  };

  const deleteReminder = async (reminderId) => {
    try {
      await axios.delete(`${API_BASE}/api/reminders/${reminderId}`);
      await loadReminders();
      setReminderStatus("Reminder removed.");
    } catch (error) {
      setReminderStatus(
        extractRequestError(error, "Could not delete reminder.")
      );
    }
  };

  return (
    <div style={pageStyle}>
      <div className="fade-up" style={topBarWrapper}>
        <div style={topBar}>
          <h2>OpportuNet AI</h2>
          <button onClick={logout} className="glow-btn" style={logoutBtn}>
            Logout
          </button>
        </div>
      </div>

      <div style={contentStyle}>
        <h1 className="fade-up">Welcome, {name || "User"}</h1>
        <p className="fade-up" style={{ opacity: 0.78 }}>
          Your AI-powered opportunity dashboard
        </p>

        <div style={savedGrid}>
          <SavedCard
            count={savedHackathons}
            title="Saved Hackathons"
            onClick={() => navigate("/saved/hackathons")}
          />
          <SavedCard
            count={savedInternships}
            title="Saved Internships"
            onClick={() => navigate("/saved/internships")}
          />
          <SavedCard
            count={savedWorkshops}
            title="Saved Workshops"
            onClick={() => navigate("/saved/workshops")}
          />
        </div>

        <div style={mainGrid}>
          <DashboardCard
            title="Hackathons"
            desc="Build, compete, and collaborate"
            tag="AI matched"
            onClick={() => navigate("/hackathons")}
          />
          <DashboardCard
            title="Workshops"
            desc="Upskill with guided learning"
            tag="Skill growth"
            onClick={() => navigate("/workshops")}
          />
          <DashboardCard
            title="Internships"
            desc="Start your professional journey"
            tag="Career ready"
            onClick={() => navigate("/internships")}
          />
        </div>
      </div>

      <div style={reminderDock}>
        {isReminderMinimized ? (
          <button
            type="button"
            style={bellButton}
            onClick={() => setIsReminderMinimized(false)}
            aria-label="Open reminders"
          >
            <span style={bellIcon}>🔔</span>
            <span style={bellBadge}>{reminders.length}</span>
          </button>
        ) : (
          <div style={reminderPanel}>
            <div style={reminderHeader}>
              <div>
                <p style={eyebrowStyle}>Reminder Agent</p>
                <h3 style={{ marginTop: 6 }}>Stay ahead of deadlines</h3>
              </div>

              <div style={headerActions}>
                <span style={badgeStyle}>{reminders.length} active</span>
                <button
                  type="button"
                  style={toggleButton}
                  onClick={() => setIsReminderMinimized(true)}
                >
                  Minimize
                </button>
              </div>
            </div>

            <form onSubmit={createReminder} style={formStyle}>
              <input
                name="title"
                value={formState.title}
                onChange={handleReminderChange}
                placeholder="Opportunity title"
                style={inputStyle}
              />
              <input
                name="deadline"
                type="date"
                value={formState.deadline}
                onChange={handleReminderChange}
                style={inputStyle}
              />
              <textarea
                name="notes"
                value={formState.notes}
                onChange={handleReminderChange}
                placeholder="Short note or checklist"
                style={textareaStyle}
              />
              <label style={checkboxRow}>
                <input
                  name="email_enabled"
                  type="checkbox"
                  checked={formState.email_enabled}
                  onChange={handleReminderChange}
                />
                Send me reminder emails
              </label>
              <button
                type="submit"
                className="glow-btn"
                style={reminderButton}
                disabled={isSavingReminder}
              >
                {isSavingReminder ? "Saving..." : "Create Reminder"}
              </button>
            </form>

            {reminderStatus ? <p style={statusStyle}>{reminderStatus}</p> : null}

            <div style={reminderList}>
              {reminders.length === 0 ? (
                <p style={emptyStateStyle}>No active reminders yet.</p>
              ) : (
                reminders.slice(0, 4).map((reminder) => (
                  <div key={reminder.id} style={reminderItem}>
                    <div>
                      <p style={reminderItemTitle}>{reminder.title}</p>
                      <p style={reminderMeta}>
                        {reminder.deadline} • {reminder.analysis?.urgency || "low"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteReminder(reminder.id)}
                      style={deleteButton}
                    >
                      Remove
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {toastReminder ? (
        <div style={toastWrapper}>
          <div style={toastCard}>
            <div style={toastHeader}>
              <div>
                <p style={eyebrowStyle}>Reminder Alert</p>
                <h3 style={{ marginTop: 6 }}>{toastReminder.title}</h3>
              </div>
              <button style={toastClose} onClick={() => setToastReminder(null)}>
                x
              </button>
            </div>
            <p style={toastHeadline}>{toastReminder.popup?.headline}</p>
            <p style={toastAction}>{toastReminder.popup?.action}</p>
            <p style={toastMeta}>
              Email status: {toastReminder.email_status || "not requested"}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SavedCard({ count, title, onClick }) {
  return (
    <div onClick={onClick} className="hover-lift fade-up" style={savedCard}>
      <h2 style={{ fontSize: "36px", color: "#8f96ff" }}>{count}</h2>
      <p>{title}</p>
    </div>
  );
}

function DashboardCard({ title, desc, tag, onClick }) {
  return (
    <div onClick={onClick} className="hover-lift fade-up" style={card}>
      <span style={tagStyle}>{tag}</span>
      <h2>{title}</h2>
      <p style={{ opacity: 0.75 }}>{desc}</p>
      <p style={{ marginTop: "20px", color: "#8f96ff" }}>Explore →</p>
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  paddingTop: "120px",
  paddingBottom: "220px",
  background:
    "radial-gradient(1200px circle at top, #2f35ff 0%, #0b0f2a 45%, #050814 100%)",
  color: "white",
};

const topBarWrapper = {
  position: "fixed",
  top: "20px",
  left: 0,
  right: 0,
  display: "flex",
  justifyContent: "center",
  zIndex: 1000,
};

const topBar = {
  width: "100%",
  maxWidth: "1200px",
  padding: "14px 28px",
  borderRadius: "999px",
  background: "rgba(255,255,255,0.08)",
  backdropFilter: "blur(18px)",
  display: "flex",
  justifyContent: "space-between",
};

const logoutBtn = {
  padding: "8px 18px",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.3)",
  background: "transparent",
  color: "white",
};

const contentStyle = {
  maxWidth: "1200px",
  margin: "0 auto",
  padding: "40px 20px",
};

const savedGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: "24px",
  marginTop: "40px",
};

const savedCard = {
  background: "rgba(255,255,255,0.08)",
  padding: "28px",
  borderRadius: "20px",
  cursor: "pointer",
  textAlign: "center",
};

const mainGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: "28px",
  marginTop: "60px",
};

const card = {
  background: "rgba(255,255,255,0.08)",
  padding: "32px",
  borderRadius: "24px",
  cursor: "pointer",
};

const tagStyle = {
  display: "inline-block",
  marginBottom: "12px",
  padding: "6px 14px",
  borderRadius: "999px",
  background: "rgba(255,255,255,0.15)",
  fontSize: "12px",
};

const reminderDock = {
  position: "fixed",
  right: "24px",
  bottom: "24px",
  zIndex: 1100,
};

const reminderPanel = {
  width: "360px",
  maxWidth: "calc(100vw - 32px)",
  background: "rgba(5, 10, 32, 0.92)",
  border: "1px solid rgba(143, 150, 255, 0.22)",
  borderRadius: "24px",
  boxShadow: "0 20px 60px rgba(0, 0, 0, 0.35)",
  backdropFilter: "blur(18px)",
  padding: "20px",
};

const bellButton = {
  position: "relative",
  width: "64px",
  height: "64px",
  borderRadius: "999px",
  border: "1px solid rgba(143, 150, 255, 0.32)",
  background: "linear-gradient(160deg, rgba(111,126,255,0.96), rgba(21,27,66,0.96))",
  color: "white",
  cursor: "pointer",
  boxShadow: "0 18px 50px rgba(0, 0, 0, 0.35)",
};

const bellIcon = {
  fontSize: "26px",
  lineHeight: 1,
};

const bellBadge = {
  position: "absolute",
  top: "-6px",
  right: "-4px",
  minWidth: "26px",
  height: "26px",
  padding: "0 7px",
  borderRadius: "999px",
  background: "#ff6b81",
  color: "white",
  fontSize: "12px",
  fontWeight: 700,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  border: "2px solid #0b0f2a",
};

const reminderHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "12px",
};

const headerActions = {
  display: "flex",
  flexDirection: "column",
  alignItems: "flex-end",
  gap: "8px",
};

const badgeStyle = {
  borderRadius: "999px",
  background: "rgba(143, 150, 255, 0.2)",
  padding: "8px 12px",
  fontSize: "12px",
  color: "#dbe0ff",
};

const toggleButton = {
  border: "1px solid rgba(255,255,255,0.18)",
  borderRadius: "999px",
  background: "transparent",
  color: "white",
  padding: "6px 12px",
  cursor: "pointer",
  fontSize: "12px",
};

const eyebrowStyle = {
  fontSize: "11px",
  textTransform: "uppercase",
  letterSpacing: "0.14em",
  color: "#9aa6ff",
};

const formStyle = {
  display: "grid",
  gap: "10px",
  marginTop: "18px",
};

const inputStyle = {
  width: "100%",
  borderRadius: "14px",
  border: "1px solid rgba(255,255,255,0.14)",
  background: "rgba(255,255,255,0.06)",
  color: "white",
  padding: "12px 14px",
  outline: "none",
};

const textareaStyle = {
  ...inputStyle,
  minHeight: "84px",
  resize: "vertical",
};

const checkboxRow = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  fontSize: "14px",
  opacity: 0.9,
};

const reminderButton = {
  borderRadius: "14px",
  border: "none",
  padding: "12px 16px",
  background: "linear-gradient(135deg, #6e7cff, #8f96ff)",
  color: "white",
  cursor: "pointer",
  fontWeight: 600,
};

const statusStyle = {
  marginTop: "12px",
  fontSize: "13px",
  color: "#d7dbff",
  lineHeight: 1.5,
};

const reminderList = {
  display: "grid",
  gap: "10px",
  marginTop: "16px",
  maxHeight: "220px",
  overflowY: "auto",
};

const reminderItem = {
  display: "flex",
  justifyContent: "space-between",
  gap: "10px",
  alignItems: "center",
  background: "rgba(255,255,255,0.06)",
  borderRadius: "16px",
  padding: "12px 14px",
};

const reminderItemTitle = {
  fontWeight: 600,
};

const reminderMeta = {
  fontSize: "12px",
  opacity: 0.76,
  marginTop: "4px",
};

const deleteButton = {
  border: "1px solid rgba(255,255,255,0.18)",
  borderRadius: "12px",
  background: "transparent",
  color: "white",
  padding: "8px 10px",
  cursor: "pointer",
};

const emptyStateStyle = {
  fontSize: "14px",
  opacity: 0.72,
};

const toastWrapper = {
  position: "fixed",
  right: "24px",
  bottom: "420px",
  zIndex: 1200,
};

const toastCard = {
  width: "340px",
  maxWidth: "calc(100vw - 32px)",
  padding: "18px",
  borderRadius: "22px",
  background: "linear-gradient(160deg, rgba(111,126,255,0.96), rgba(21,27,66,0.96))",
  boxShadow: "0 18px 50px rgba(0, 0, 0, 0.35)",
};

const toastHeader = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: "12px",
};

const toastClose = {
  border: "none",
  background: "rgba(255,255,255,0.16)",
  color: "white",
  width: "32px",
  height: "32px",
  borderRadius: "999px",
  cursor: "pointer",
};

const toastHeadline = {
  marginTop: "12px",
  fontSize: "15px",
  fontWeight: 600,
};

const toastAction = {
  marginTop: "8px",
  opacity: 0.92,
  lineHeight: 1.5,
};

const toastMeta = {
  marginTop: "12px",
  fontSize: "12px",
  opacity: 0.8,
};
