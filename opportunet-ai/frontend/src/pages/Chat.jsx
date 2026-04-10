import { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";

export default function Chat() {
  const { state } = useLocation();
  const navigate = useNavigate();

  const { peerEmail, interest } = state || {};
  const myEmail = localStorage.getItem("userEmail");

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  const messagesEndRef = useRef(null);

  const fetchMessages = () => {
    axios
      .get("http://127.0.0.1:8001/api/chat/messages", {
        params: {
          user1: myEmail,
          user2: peerEmail,
          interest: interest,
        },
      })
      .then((res) => setMessages(res.data));
  };

  useEffect(() => {
    if (!peerEmail) return;
    fetchMessages();
    const interval = setInterval(fetchMessages, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
  if (!text.trim()) return;

  axios
    .post("http://127.0.0.1:8001/api/chat/send", {
      sender: myEmail,
      receiver: peerEmail,
      interest: interest,
      message: text,
    })
    .then(() => {
      setText("");
      fetchMessages();
    })
    .catch((err) => {
      console.error("Send failed", err);
    });
};


  return (
    <div style={page}>
      {/* HEADER */}
      <div style={header}>
        <button onClick={() => navigate(-1)} style={backBtn}>←</button>
        <div>
          <div style={{ fontWeight: 600 }}>{peerEmail}</div>
          <div style={{ fontSize: "12px", opacity: 0.7 }}>
            Interest: {interest}
          </div>
        </div>
      </div>

      {/* CHAT BODY */}
      <div style={chatBody}>
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              justifyContent:
                m.sender === myEmail ? "flex-end" : "flex-start",
              marginBottom: "10px",
            }}
          >
            <div
              style={{
                ...bubble,
                background:
                  m.sender === myEmail
                    ? "linear-gradient(135deg,#4f5bff,#6a74ff)"
                    : "rgba(255,255,255,0.15)",
                borderTopRightRadius:
                  m.sender === myEmail ? "4px" : "18px",
                borderTopLeftRadius:
                  m.sender === myEmail ? "18px" : "4px",
              }}
            >
              {m.message}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT BAR */}
      <div style={inputBar}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message"
          style={input}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
        />
        <button onClick={sendMessage} style={sendBtn}>Send</button>
      </div>
    </div>
  );
}

/* ================= STYLES ================= */

const page = {
  height: "100vh",
  background:
    "radial-gradient(1200px circle at top, #2f35ff 0%, #0b0f2a 45%, #050814 100%)",
  color: "white",
  display: "flex",
  flexDirection: "column",
};

const header = {
  height: "70px",
  padding: "0 16px",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  borderBottom: "1px solid rgba(255,255,255,0.15)",
  background: "rgba(0,0,0,0.35)",
  backdropFilter: "blur(10px)",
};

const backBtn = {
  fontSize: "20px",
  background: "none",
  border: "none",
  color: "white",
  cursor: "pointer",
};

const chatBody = {
  flex: 1,
  padding: "16px",
  overflowY: "auto",
};

const bubble = {
  maxWidth: "70%",
  padding: "10px 14px",
  borderRadius: "18px",
  fontSize: "14px",
  lineHeight: "1.4",
};

const inputBar = {
  display: "flex",
  gap: "10px",
  padding: "12px",
  borderTop: "1px solid rgba(255,255,255,0.15)",
  background: "rgba(0,0,0,0.35)",
};

const input = {
  flex: 1,
  padding: "12px 14px",
  borderRadius: "999px",
  border: "none",
  outline: "none",
  fontSize: "14px",
};

const sendBtn = {
  padding: "10px 18px",
  borderRadius: "999px",
  border: "none",
  background: "#4f5bff",
  color: "white",
  cursor: "pointer",
};
