import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const API_BASE = "http://127.0.0.1:8001";

const roleOptions = [
  "Team Lead",
  "Researcher",
  "Full Stack Builder",
  "AI Specialist",
  "Presenter",
];

const experienceOptions = ["Beginner", "Intermediate", "Advanced"];
const teamStyleOptions = ["Balanced Squad", "Fast Builder Team", "Research First", "Pitch First"];
const availabilityOptions = ["Weeknights", "Weekends", "Flexible", "Sprint Mode"];
const modeOptions = ["Online", "Offline", "Hybrid"];
const categoryOptions = [
  "ml",
  "cloud",
  "blockchain",
  "cyber",
  "hackathons",
  "internships",
  "workshops",
];
const durationOptions = ["1 Month", "3 Months", "6 Months", "Flexible"];
const deadlineOptions = ["urgent", "balanced", "long_term"];

export default function ProfileSetup() {
  const navigate = useNavigate();
  const email = localStorage.getItem("userEmail");
  const name = localStorage.getItem("userName") || "Explorer";

  const [form, setForm] = useState({
    preferred_role: "",
    experience_level: "",
    skills: "",
    team_style: "",
    availability: "",
    preferred_mode: "",
    preferred_categories: [],
    target_stipend: "",
    preferred_duration: "",
    deadline_preference: "balanced",
    about_me: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!email) {
      navigate("/login");
      return;
    }

    axios
      .get(`${API_BASE}/api/profile`, {
        params: { user_email: email },
      })
      .then((response) => {
        const profile = response.data.profile;
        if (!profile) {
          return;
        }

        setForm({
          preferred_role: profile.preferred_role || "",
          experience_level: profile.experience_level || "",
          skills: profile.skills || "",
          team_style: profile.team_style || "",
          availability: profile.availability || "",
          preferred_mode: profile.preferred_mode || "",
          preferred_categories: profile.preferred_categories
            ? profile.preferred_categories.split(",").map((item) => item.trim()).filter(Boolean)
            : [],
          target_stipend: profile.target_stipend || "",
          preferred_duration: profile.preferred_duration || "",
          deadline_preference: profile.deadline_preference || "balanced",
          about_me: profile.about_me || "",
        });
      })
      .catch(() => {
        setError("Could not load your setup profile.");
      });
  }, [email, navigate]);

  const selectValue = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const toggleCategory = (value) => {
    setForm((current) => ({
      ...current,
      preferred_categories: current.preferred_categories.includes(value)
        ? current.preferred_categories.filter((item) => item !== value)
        : [...current.preferred_categories, value],
    }));
  };

  const handleChange = (event) => {
    const { name: fieldName, value } = event.target;
    setForm((current) => ({
      ...current,
      [fieldName]: value,
    }));
  };

  const saveProfile = async () => {
    if (!email) {
      setError("Please log in again.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const response = await axios.post(`${API_BASE}/api/profile`, {
        user_email: email,
        ...form,
        preferred_categories: form.preferred_categories.join(", "),
      });

      if (response.data.error) {
        setError(response.data.error);
      } else {
        navigate("/dashboard");
      }
    } catch (requestError) {
      setError("Could not save your setup right now.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={pageStyle}>
      <div style={orbOne} />
      <div style={orbTwo} />

      <div style={contentWrap}>
        <div style={heroCard}>
          <p style={eyebrow}>Mission Control</p>
          <h1 style={heroTitle}>Build your career avatar, {name}</h1>
          <p style={heroText}>
            Tell OpportuNet how you like to build teams and what opportunities feel exciting.
            We will use this to form stronger hackathon teams and rank better-fit opportunities for you.
          </p>
        </div>

        <div style={grid}>
          <SectionCard
            title="Team Formation DNA"
            subtitle="Pick the vibe you bring into a squad."
          >
            <ChipGroup
              options={roleOptions}
              value={form.preferred_role}
              onSelect={(value) => selectValue("preferred_role", value)}
            />
            <ChipGroup
              options={experienceOptions}
              value={form.experience_level}
              onSelect={(value) => selectValue("experience_level", value)}
            />
            <ChipGroup
              options={teamStyleOptions}
              value={form.team_style}
              onSelect={(value) => selectValue("team_style", value)}
            />
            <ChipGroup
              options={availabilityOptions}
              value={form.availability}
              onSelect={(value) => selectValue("availability", value)}
            />
          </SectionCard>

          <SectionCard
            title="Opportunity Scoring Radar"
            subtitle="These choices help rank hackathons, internships, and workshops."
          >
            <ChipGroup
              options={modeOptions}
              value={form.preferred_mode}
              onSelect={(value) => selectValue("preferred_mode", value)}
            />
            <MultiChipGroup
              options={categoryOptions}
              values={form.preferred_categories}
              onToggle={toggleCategory}
            />
            <ChipGroup
              options={durationOptions}
              value={form.preferred_duration}
              onSelect={(value) => selectValue("preferred_duration", value)}
            />
            <ChipGroup
              options={deadlineOptions}
              value={form.deadline_preference}
              onSelect={(value) => selectValue("deadline_preference", value)}
            />
            <input
              name="target_stipend"
              value={form.target_stipend}
              onChange={handleChange}
              placeholder="Dream stipend target (example: 20000)"
              style={inputStyle}
            />
          </SectionCard>
        </div>

        <div style={wideCard}>
          <div style={wideGrid}>
            <div>
              <p style={fieldLabel}>Skill Stack</p>
              <textarea
                name="skills"
                value={form.skills}
                onChange={handleChange}
                placeholder="Python, React, SQL, Prompting, UI, APIs..."
                style={textareaStyle}
              />
            </div>

            <div>
              <p style={fieldLabel}>About You</p>
              <textarea
                name="about_me"
                value={form.about_me}
                onChange={handleChange}
                placeholder="What kind of builder are you? What do you want to become?"
                style={textareaStyle}
              />
            </div>
          </div>

          {error ? <p style={errorStyle}>{error}</p> : null}

          <div style={actionRow}>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              style={ghostButton}
            >
              Skip For Now
            </button>
            <button
              type="button"
              onClick={saveProfile}
              className="glow-btn"
              style={primaryButton}
              disabled={saving}
            >
              {saving ? "Launching..." : "Save And Launch"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionCard({ title, subtitle, children }) {
  return (
    <div style={sectionCard}>
      <p style={eyebrow}>{title}</p>
      <p style={sectionSubtitle}>{subtitle}</p>
      <div style={{ marginTop: "20px", display: "grid", gap: "18px" }}>{children}</div>
    </div>
  );
}

function ChipGroup({ options, value, onSelect }) {
  return (
    <div style={chipWrap}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onSelect(option)}
          style={{
            ...chipStyle,
            ...(value === option ? chipSelected : {}),
          }}
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function MultiChipGroup({ options, values, onToggle }) {
  return (
    <div style={chipWrap}>
      {options.map((option) => {
        const selected = values.includes(option);
        return (
          <button
            key={option}
            type="button"
            onClick={() => onToggle(option)}
            style={{
              ...chipStyle,
              ...(selected ? chipSelected : {}),
            }}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

const pageStyle = {
  minHeight: "100vh",
  color: "white",
  background:
    "radial-gradient(circle at top, #3037ff 0%, #10183e 40%, #060814 100%)",
  position: "relative",
  overflow: "hidden",
};

const orbOne = {
  position: "absolute",
  width: "360px",
  height: "360px",
  borderRadius: "999px",
  background: "rgba(123, 141, 255, 0.2)",
  filter: "blur(40px)",
  top: "-60px",
  right: "-40px",
};

const orbTwo = {
  position: "absolute",
  width: "260px",
  height: "260px",
  borderRadius: "999px",
  background: "rgba(83, 255, 202, 0.12)",
  filter: "blur(36px)",
  bottom: "40px",
  left: "-40px",
};

const contentWrap = {
  position: "relative",
  zIndex: 1,
  maxWidth: "1180px",
  margin: "0 auto",
  padding: "64px 20px 80px",
};

const heroCard = {
  background: "rgba(255,255,255,0.08)",
  borderRadius: "28px",
  padding: "32px",
  border: "1px solid rgba(255,255,255,0.1)",
  backdropFilter: "blur(18px)",
};

const eyebrow = {
  fontSize: "12px",
  textTransform: "uppercase",
  letterSpacing: "0.16em",
  color: "#9da8ff",
};

const heroTitle = {
  marginTop: "10px",
  fontSize: "44px",
  lineHeight: 1.08,
};

const heroText = {
  marginTop: "14px",
  maxWidth: "760px",
  opacity: 0.82,
  lineHeight: 1.6,
};

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
  gap: "24px",
  marginTop: "24px",
};

const sectionCard = {
  background: "rgba(255,255,255,0.08)",
  borderRadius: "28px",
  padding: "28px",
  border: "1px solid rgba(255,255,255,0.1)",
  backdropFilter: "blur(18px)",
};

const sectionSubtitle = {
  marginTop: "10px",
  opacity: 0.76,
  lineHeight: 1.5,
};

const chipWrap = {
  display: "flex",
  flexWrap: "wrap",
  gap: "10px",
};

const chipStyle = {
  padding: "10px 14px",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.15)",
  background: "rgba(255,255,255,0.04)",
  color: "white",
  cursor: "pointer",
  textTransform: "capitalize",
};

const chipSelected = {
  background: "linear-gradient(135deg, rgba(118,132,255,0.95), rgba(82,209,255,0.62))",
  border: "1px solid rgba(255,255,255,0.25)",
};

const wideCard = {
  marginTop: "24px",
  background: "rgba(255,255,255,0.08)",
  borderRadius: "28px",
  padding: "28px",
  border: "1px solid rgba(255,255,255,0.1)",
  backdropFilter: "blur(18px)",
};

const wideGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: "20px",
};

const fieldLabel = {
  marginBottom: "10px",
  color: "#cfd4ff",
  fontWeight: 600,
};

const inputStyle = {
  width: "100%",
  borderRadius: "16px",
  border: "1px solid rgba(255,255,255,0.15)",
  background: "rgba(255,255,255,0.04)",
  padding: "14px 16px",
  color: "white",
  outline: "none",
};

const textareaStyle = {
  ...inputStyle,
  minHeight: "120px",
  resize: "vertical",
};

const errorStyle = {
  marginTop: "18px",
  color: "#ff9a9a",
};

const actionRow = {
  display: "flex",
  justifyContent: "space-between",
  gap: "14px",
  marginTop: "24px",
  flexWrap: "wrap",
};

const ghostButton = {
  padding: "13px 18px",
  borderRadius: "999px",
  border: "1px solid rgba(255,255,255,0.2)",
  background: "transparent",
  color: "white",
  cursor: "pointer",
};

const primaryButton = {
  padding: "13px 22px",
  borderRadius: "999px",
  border: "none",
  background: "linear-gradient(135deg, #6977ff, #8fc4ff)",
  color: "white",
  cursor: "pointer",
  fontWeight: 700,
};
