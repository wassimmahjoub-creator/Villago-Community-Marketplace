import { useState, useEffect } from "react";

const ROTATING_WORDS = [
  "your culture",
  "your language",
  "your community",
  "your journey",
];

export function WelcomeRedesign() {
  const [wordIndex, setWordIndex] = useState(0);
  const [fadeClass, setFadeClass] = useState("opacity-100");
  const [loaded, setLoaded] = useState(false);
  const [lineVisible, setLineVisible] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setLoaded(true), 200);
    const t2 = setTimeout(() => setLineVisible(true), 800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setFadeClass("opacity-0");
      setTimeout(() => {
        setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
        setFadeClass("opacity-100");
      }, 300);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100vh",
        background: "linear-gradient(160deg, #E8845C 0%, #F08C6A 30%, #D4784E 70%, #C06B42 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: "35%",
          right: "-10%",
          width: 300,
          height: 300,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          marginTop: "12vh",
          width: 2,
          height: lineVisible ? 60 : 0,
          backgroundColor: "rgba(255,255,255,0.5)",
          transition: "height 0.8s ease-out",
          borderRadius: 1,
        }}
      />

      <div style={{ flex: 1 }} />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          paddingLeft: 36,
          paddingRight: 36,
          width: "100%",
          transform: loaded ? "translateY(0)" : "translateY(30px)",
          opacity: loaded ? 1 : 0,
          transition: "all 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <h1
          style={{
            fontSize: 56,
            fontWeight: 700,
            color: "#FFFFFF",
            margin: 0,
            letterSpacing: -1.5,
            lineHeight: 1.1,
          }}
        >
          Villago
        </h1>

        <div style={{ marginTop: 20, height: 28 }}>
          <span
            className={`transition-opacity duration-300 ${fadeClass}`}
            style={{
              fontSize: 18,
              fontWeight: 600,
              color: "rgba(255,255,255,0.6)",
              letterSpacing: 2.5,
              textTransform: "uppercase",
            }}
          >
            {ROTATING_WORDS[wordIndex]}
          </span>
        </div>
      </div>

      <div style={{ flex: 1 }} />

      <div
        style={{
          width: "100%",
          paddingLeft: 32,
          paddingRight: 32,
          paddingBottom: "env(safe-area-inset-bottom, 40px)",
          marginBottom: 40,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          transform: loaded ? "translateY(0)" : "translateY(40px)",
          opacity: loaded ? 1 : 0,
          transition: "all 1s cubic-bezier(0.16, 1, 0.3, 1) 0.3s",
        }}
      >
        <button
          style={{
            width: "100%",
            padding: "16px 24px",
            backgroundColor: "#FFFFFF",
            border: "none",
            borderRadius: 14,
            fontSize: 17,
            fontWeight: 600,
            color: "#C06B42",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            fontFamily: "inherit",
            boxShadow: "0 4px 20px rgba(0,0,0,0.12)",
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="8.5" cy="7" r="4" />
            <line x1="20" y1="8" x2="20" y2="14" />
            <line x1="23" y1="11" x2="17" y2="11" />
          </svg>
          Create Account
        </button>

        <button
          style={{
            background: "none",
            border: "none",
            padding: "14px 0",
            fontSize: 15,
            fontWeight: 500,
            color: "rgba(255,255,255,0.85)",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          I already have an account
        </button>

        <div
          style={{
            width: lineVisible ? 50 : 0,
            height: 2,
            backgroundColor: "rgba(255,255,255,0.4)",
            transition: "width 0.6s ease-out 1s",
            borderRadius: 1,
            marginTop: 8,
          }}
        />
      </div>
    </div>
  );
}
