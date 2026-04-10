export default function Hero() {
  return (
    <div
      style={{
        textAlign: "center",
        padding: "120px 20px 80px",
        maxWidth: "900px",
        margin: "0 auto",
      }}
    >
      <h1 style={{ fontSize: "64px", lineHeight: "1.1" }}>
        Smart Opportunity Access
        <br /> for Students
      </h1>

      <p
        style={{
          marginTop: "24px",
          fontSize: "18px",
          opacity: 0.85,
        }}
      >
        A reinforcement-driven AI platform connecting students to hackathons,
        internships, and career-defining opportunities.
      </p>

      <button
        style={{
          marginTop: "40px",
          padding: "16px 32px",
          fontSize: "16px",
          borderRadius: "999px",
          border: "none",
          background: "#4f5bff",
          color: "white",
          cursor: "pointer",
        }}
      >
        Explore Opportunities
      </button>
    </div>
  );
}
