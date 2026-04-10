import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    interests: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleRegister = async () => {
    setError("");
    setLoading(true);

    try {
      await axios.post("http://127.0.0.1:8001/register", form);
      localStorage.setItem("userEmail", form.email);
      localStorage.setItem("userName", form.name);
      navigate("/profile-setup");
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed");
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
          Create your account
        </h2>

        <p style={{ opacity: 0.7, marginBottom: "32px" }}>
          Join OpportuNet AI and unlock intelligent opportunities.
        </p>

        <input
          name="name"
          placeholder="Full name"
          onChange={handleChange}
          style={inputStyle}
        />

        <input
          name="email"
          placeholder="Email address"
          onChange={handleChange}
          style={inputStyle}
        />

        <input
          name="password"
          type="password"
          placeholder="Password"
          onChange={handleChange}
          style={inputStyle}
        />

        <input
          name="interests"
          placeholder="Interests (ML, Cloud, Blockchain, Cyber)"
          onChange={handleChange}
          style={inputStyle}
        />

        {error && <p style={{ color: "#ff7b7b", marginTop: "12px" }}>{error}</p>}

        <button
          onClick={handleRegister}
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
          {loading ? "Creating account..." : "Register"}
        </button>

        <p
          style={{
            marginTop: "24px",
            textAlign: "center",
            opacity: 0.7,
          }}
        >
          Already have an account?{" "}
          <span
            style={{ cursor: "pointer", color: "#8f96ff" }}
            onClick={() => navigate("/login")}
          >
            Login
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
