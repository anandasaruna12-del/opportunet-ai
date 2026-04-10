import { Link } from "react-router-dom";

export default function MainPage() {
  return (
    <div>
      {/* ================= NAVBAR ================= */}

<nav
  className="fade-up"
  style={{
    position: "fixed",
    top: "20px",
    left: 0,
    right: 0,
    zIndex: 1000,
    display: "flex",
    justifyContent: "center",
    pointerEvents: "none", // important
  }}
>
  <div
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
      pointerEvents: "auto", // important
    }}
  >
    <h2 style={{ fontWeight: 700 }}>OpportuNet AI</h2>

    <div style={{ display: "flex", gap: "14px" }}>
      <Link
        to="/login"
        style={{
          padding: "10px 18px",
          borderRadius: "999px",
          border: "1px solid rgba(255,255,255,0.3)",
        }}
      >
        Login
      </Link>

      <Link
        to="/register"
        style={{
          padding: "10px 22px",
          borderRadius: "999px",
          background: "#4f5bff",
          fontWeight: 600,
        }}
      >
        Register
      </Link>
    </div>
  </div>
</nav>


      {/* ================= HERO ================= */}
      <section
        style={{
          minHeight: "100vh",
          paddingTop: "180px",
          textAlign: "center",
          background:
            "radial-gradient(1200px circle at top, #2f35ff 0%, #0b0f2a 45%, #050814 100%)",
        }}
      >
        <h1
          className="fade-up"
          style={{
            animationDelay: "0.2s",
            fontSize: "72px",
            lineHeight: "1.05",
            maxWidth: "900px",
            margin: "0 auto",
          }}
        >
          Smart Opportunity Access
          <br />
          <span style={{ color: "#8f96ff" }}>for Students</span>
        </h1>

        <p
          className="fade-up"
          style={{
            animationDelay: "0.4s",
            marginTop: "28px",
            fontSize: "20px",
            opacity: 0.85,
            maxWidth: "720px",
            marginInline: "auto",
          }}
        >
          OpportuNet AI is a reinforcement-driven intelligence platform that
          discovers opportunities, matches peers, and accelerates student
          careers — automatically.
        </p>

        <div
          className="fade-up"
          style={{
            animationDelay: "0.6s",
            marginTop: "48px",
            display: "flex",
            justifyContent: "center",
            gap: "20px",
          }}
        >
          <Link
            to="/register"
            className="glow-btn"
            style={{
              padding: "18px 36px",
              borderRadius: "999px",
              background: "#4f5bff",
              fontSize: "16px",
              fontWeight: 600,
            }}
          >
            Get Started
          </Link>

          <Link
            to="/login"
            className="glow-btn"
            style={{
              padding: "18px 36px",
              borderRadius: "999px",
              border: "1px solid rgba(255,255,255,0.4)",
              fontSize: "16px",
            }}
          >
            Explore Platform
          </Link>
        </div>
      </section>

      {/* ================= VALUE ================= */}
      <section
        style={{
          padding: "120px 20px",
          maxWidth: "1200px",
          margin: "0 auto",
        }}
      >
        <h2 style={{ fontSize: "48px", marginBottom: "24px" }}>
          Why OpportuNet AI?
        </h2>

        <p style={{ opacity: 0.8, maxWidth: "700px" }}>
          Students miss opportunities not because of lack of talent — but
          because of fragmentation, noise, and poor discovery. OpportuNet AI
          fixes that.
        </p>

        <div
          style={{
            marginTop: "48px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "24px",
          }}
        >
          {[
            ["Realtime Discovery", "Live hackathons, workshops & internships"],
            ["ML Peer Matching", "Find collaborators with intent"],
            ["Context Awareness", "Act only when interest is shown"],
            ["Autonomous Agents", "AI works in the background"],
          ].map(([title, desc], index) => (
            <div
              key={index}
              className="hover-lift fade-up"
              style={{
                animationDelay: `${index * 0.1}s`,
                background: "rgba(255,255,255,0.08)",
                backdropFilter: "blur(14px)",
                borderRadius: "20px",
                padding: "28px",
              }}
            >
              <h3>{title}</h3>
              <p style={{ marginTop: "12px", opacity: 0.75 }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section
        style={{
          padding: "120px 20px",
          background: "rgba(255,255,255,0.02)",
        }}
      >
        <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
          <h2 style={{ fontSize: "48px" }}>How It Works</h2>

          <ol
            style={{
              marginTop: "48px",
              display: "grid",
              gap: "32px",
              listStyle: "none",
            }}
          >
            {[
              "Register & define interests",
              "AI monitors realtime opportunities",
              "You express interest",
              "ML matches relevant peers",
              "Agents optimize actions",
            ].map((step, i) => (
              <li
                key={i}
                className="fade-up"
                style={{
                  animationDelay: `${i * 0.1}s`,
                  display: "flex",
                  gap: "20px",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: "42px",
                    height: "42px",
                    borderRadius: "50%",
                    background: "#4f5bff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                  }}
                >
                  {i + 1}
                </div>
                <p style={{ fontSize: "18px" }}>{step}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ================= CTA ================= */}
      <section
        style={{
          padding: "120px 20px",
          textAlign: "center",
        }}
      >
        <h2 style={{ fontSize: "52px" }}>
          Your career shouldn’t be manual.
        </h2>

        <p style={{ marginTop: "24px", opacity: 0.8 }}>
          Let intelligence handle discovery, matching, and momentum.
        </p>

        <Link
          to="/register"
          className="glow-btn"
          style={{
            display: "inline-block",
            marginTop: "40px",
            padding: "18px 40px",
            borderRadius: "999px",
            background: "#4f5bff",
            fontSize: "18px",
            fontWeight: 600,
          }}
        >
          Start with OpportuNet AI
        </Link>
      </section>

      {/* ================= FOOTER ================= */}
      <footer
        className="fade-up"
        style={{
          padding: "40px",
          textAlign: "center",
          opacity: 0.6,
        }}
      >
        © {new Date().getFullYear()} OpportuNet AI. Built for students.
      </footer>
    </div>
  );
}
