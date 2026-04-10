import { useNavigate } from "react-router-dom";

export default function GlassHeader({ title }) {
  const navigate = useNavigate();

  return (
    <div
      style={{
        position: "fixed",
        top: "20px",
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        className="fade-up"
        style={{
          width: "100%",
          maxWidth: "1200px",
          margin: "0 20px",
          padding: "14px 28px",
          borderRadius: "999px",
          background: "rgba(255,255,255,0.08)",
          backdropFilter: "blur(18px)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h2>{title}</h2>

        <button
          onClick={() => navigate("/dashboard")}
          className="glow-btn"
          style={{
            padding: "8px 18px",
            borderRadius: "999px",
            border: "1px solid rgba(255,255,255,0.3)",
            background: "transparent",
            color: "white",
            cursor: "pointer",
          }}
        >
          Dashboard
        </button>
      </div>
    </div>
  );
}
