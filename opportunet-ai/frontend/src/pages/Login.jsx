import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError("");
    setLoading(true);

    try {
      const res = await axios.get("http://127.0.0.1:8001/login", {
        params: { email, password },
      });

      if (res.data.error) {
        setError(res.data.error);
        return;
      }

      localStorage.setItem("userEmail", res.data.email);
      localStorage.setItem("userName", res.data.user);

      navigate(res.data.has_profile ? "/dashboard" : "/profile-setup");
    } catch (err) {
      setError("Server error. Backend not reachable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background:
          "radial-gradient(1200px circle at top, #2f35ff 0%, #0b0f2a 45%, #050814 100%)",
      }}
    >
      <div
        style={{
          width: "420px",
          padding: "40px",
          borderRadius: "24px",
          background: "rgba(255,255,255,0.08)",
          backdropFilter: "blur(20px)",
          boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
        }}
      >
        <h2 style={{ fontSize: "32px", marginBottom: "8px" }}>
          Welcome back
        </h2>

        <p style={{ opacity: 0.7, marginBottom: "32px" }}>
          Login to your OpportuNet AI account.
        </p>

        <input
          placeholder="Email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          style={inputStyle}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          style={inputStyle}
        />

        {error && <p style={{ color: "#ff7b7b", marginTop: "12px" }}>{error}</p>}

        <button
          onClick={handleLogin}
          disabled={loading}
          style={{
            marginTop: "28px",
            width: "100%",
            padding: "14px",
            borderRadius: "999px",
            border: "none",
            background: "#4f5bff",
            color: "white",
            fontSize: "16px",
            fontWeight: 600,
            cursor: "pointer",
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? "Logging in..." : "Login"}
        </button>

        <p
          style={{
            marginTop: "24px",
            textAlign: "center",
            opacity: 0.7,
          }}
        >
          Don&apos;t have an account?{" "}
          <span
            style={{ cursor: "pointer", color: "#8f96ff" }}
            onClick={() => navigate("/register")}
          >
            Register
          </span>
        </p>
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%",
  padding: "14px",
  marginBottom: "16px",
  borderRadius: "12px",
  border: "1px solid rgba(255,255,255,0.25)",
  background: "rgba(255,255,255,0.05)",
  color: "white",
  outline: "none",
};
