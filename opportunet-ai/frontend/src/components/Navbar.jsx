import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <div
      style={{
        margin: "20px auto",
        maxWidth: "1200px",
        padding: "14px 28px",
        borderRadius: "999px",
        background: "rgba(255,255,255,0.08)",
        backdropFilter: "blur(16px)",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <h2>OpportuNet AI</h2>

      <div style={{ display: "flex", gap: "24px" }}>
        <Link to="/hackathons">Hackathons</Link>
        <Link to="/workshops">Workshops</Link>
        <Link to="/internships">Internships</Link>
      </div>

      <Link
        to="/login"
        style={{
          padding: "10px 20px",
          borderRadius: "999px",
          background: "#4f5bff",
          fontWeight: "600",
        }}
      >
        Login
      </Link>
    </div>
  );
}
