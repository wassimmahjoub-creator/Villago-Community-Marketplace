import { useState, useEffect } from "react";

const ROTATING_WORDS = [
  "your culture",
  "your language",
  "your community",
  "your journey",
];

export function WelcomeRedesign() {
  const [wordIndex, setWordIndex] = useState(0);
  const [wordVisible, setWordVisible] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [lineVisible, setLineVisible] = useState(false);
  const [titleRevealed, setTitleRevealed] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setLoaded(true), 200);
    const t2 = setTimeout(() => setLineVisible(true), 800);
    const t3 = setTimeout(() => setTitleRevealed(true), 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setWordVisible(false);
      setTimeout(() => {
        setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
        setWordVisible(true);
      }, 350);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const titleLetters = "VillaGo".split("");

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <style>{`
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes pulseGlow {
          0%, 100% { transform: translate(-50%, -50%) scale(1); opacity: 0.04; }
          50% { transform: translate(-50%, -50%) scale(1.08); opacity: 0.08; }
        }
        .title-letter {
          display: inline-block;
          opacity: 0;
          transform: translateY(20px);
          filter: blur(8px);
          transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .title-letter.revealed {
          opacity: 1;
          transform: translateY(0);
          filter: blur(0);
        }
        .word-slide {
          transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .word-slide.visible {
          opacity: 1;
          transform: translateY(0);
        }
        .word-slide.hidden {
          opacity: 0;
          transform: translateY(12px);
        }
        .sign-in-link {
          transition: all 0.2s ease;
        }
        .sign-in-link:hover {
          background: rgba(255,255,255,0.12) !important;
        }
      `}</style>

      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundSize: "200% 200%",
          background: "linear-gradient(160deg, #E8845C 0%, #F08C6A 25%, #D4784E 50%, #C06B42 75%, #E8845C 100%)",
          animation: "gradientShift 14s ease infinite",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: "38%",
          left: "50%",
          width: 350,
          height: 350,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,255,255,0.06) 0%, transparent 55%)",
          animation: "pulseGlow 8s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />

      <svg
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          width: "100%",
          height: 220,
          pointerEvents: "none",
        }}
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
      >
        <path
          d="M0,120 C80,60 160,160 240,100 C320,40 360,80 400,70 L400,220 L0,220 Z"
          fill="rgba(0,0,0,0.06)"
        />
        <path
          d="M0,150 C100,100 200,180 300,130 C350,110 380,120 400,110 L400,220 L0,220 Z"
          fill="rgba(0,0,0,0.04)"
        />
      </svg>

      <div
        style={{
          position: "relative",
          zIndex: 1,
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
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          paddingLeft: 36,
          paddingRight: 36,
          width: "100%",
        }}
      >
        <h1
          style={{
            fontSize: 64,
            fontWeight: 700,
            color: "#FFFFFF",
            margin: 0,
            letterSpacing: -1.5,
            lineHeight: 1.1,
          }}
        >
          {titleLetters.map((letter, i) => (
            <span
              key={i}
              className={`title-letter ${titleRevealed ? "revealed" : ""}`}
              style={{
                transitionDelay: `${i * 80 + 200}ms`,
              }}
            >
              {letter}
            </span>
          ))}
        </h1>

        <div
          style={{
            marginTop: 20,
            height: 30,
            overflow: "hidden",
            opacity: loaded ? 1 : 0,
            transition: "opacity 0.6s ease 1.2s",
          }}
        >
          <span
            className={`word-slide ${wordVisible ? "visible" : "hidden"}`}
            style={{
              display: "inline-block",
              fontSize: 23,
              fontWeight: 500,
              color: "rgba(255,255,255,0.9)",
              letterSpacing: 0.5,
            }}
          >
            {ROTATING_WORDS[wordIndex]}
          </span>
        </div>
      </div>

      <div style={{ flex: 1 }} />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          paddingLeft: 32,
          paddingRight: 32,
          paddingBottom: "env(safe-area-inset-bottom, 40px)",
          marginBottom: 40,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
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
          className="sign-in-link"
          style={{
            background: "none",
            border: "1px solid rgba(255,255,255,0.3)",
            borderRadius: 14,
            padding: "14px 24px",
            width: "100%",
            fontSize: 15,
            fontWeight: 500,
            color: "rgba(255,255,255,0.9)",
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
            backgroundColor: "rgba(255,255,255,0.3)",
            transition: "width 0.6s ease-out 1s",
            borderRadius: 1,
            marginTop: 10,
          }}
        />
      </div>
    </div>
  );
}
