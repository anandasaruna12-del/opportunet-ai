export default function OpportunityCard({ title, source, onInterest }) {
  return (
    <div
      style={{
        background: "rgba(255,255,255,0.08)",
        backdropFilter: "blur(14px)",
        borderRadius: "20px",
        padding: "24px",
        transition: "transform 0.3s",
      }}
    >
      <h3 style={{ fontSize: "20px" }}>{title}</h3>

      <p style={{ opacity: 0.7, marginTop: "8px" }}>
        Source: {source}
      </p>

      <button
        onClick={onInterest}
        style={{
          marginTop: "16px",
          padding: "10px 20px",
          borderRadius: "999px",
          border: "1px solid rgba(255,255,255,0.3)",
          background: "transparent",
          color: "white",
          cursor: "pointer",
        }}
      >
        Interested → Find Peers
      </button>
    </div>
  );
}
