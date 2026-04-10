console.log("SavedWorkshops page loaded");
import { useEffect, useState } from "react";
import axios from "axios";
import GlassHeader from "../components/GlassHeader";

export default function SavedWorkshops() {
  const [saved, setSaved] = useState([]);
  const email = localStorage.getItem("userEmail");

  useEffect(() => {
    fetchSaved();
  }, []);

  const fetchSaved = () => {
    axios
      .get("http://127.0.0.1:8001/api/workshops/saved", {
        params: { user_email: email },
      })
      .then((res) => setSaved(res.data));
  };

  const unsaveWorkshop = (title) => {
    axios
      .delete("http://127.0.0.1:8001/api/workshops/unsave", {
        params: {
          user_email: email,
          title: title,
        },
      })
      .then(() => {
        setSaved(saved.filter((w) => w.title !== title));
      });
  };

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
      <GlassHeader title="Saved Workshops" />

      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "40px 20px" }}>
        <h1 className="fade-up">Your Saved Workshops</h1>

        {saved.length === 0 && (
          <p style={{ marginTop: "30px", opacity: 0.7 }}>
            No saved workshops yet.
          </p>
        )}

        <div style={{ marginTop: "30px" }}>
          {saved.map((w, idx) => (
            <div
              key={idx}
              className="hover-lift fade-up"
              style={{
                background: "rgba(255,255,255,0.08)",
                padding: "24px",
                borderRadius: "20px",
                marginBottom: "16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3>{w.title}</h3>

              <button
                className="glow-btn"
                style={{
                  padding: "8px 16px",
                  borderRadius: "999px",
                  border: "1px solid rgba(255,255,255,0.3)",
                  background: "transparent",
                  color: "white",
                  cursor: "pointer",
                }}
                onClick={() => unsaveWorkshop(w.title)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
