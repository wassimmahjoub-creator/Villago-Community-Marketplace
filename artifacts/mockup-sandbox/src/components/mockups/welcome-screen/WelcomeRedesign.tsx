import { useState, useEffect, useRef } from "react";

const ROTATING_WORDS = [
  "your culture",
  "your language",
  "your community",
  "your journey",
];

const PARTICLE_COUNT = 24;

function generateParticles() {
  return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1.5,
    duration: Math.random() * 20 + 15,
    delay: Math.random() * -20,
    opacity: Math.random() * 0.25 + 0.08,
    driftX: (Math.random() - 0.5) * 30,
    driftY: -(Math.random() * 40 + 10),
  }));
}

export function WelcomeRedesign() {
  const [wordIndex, setWordIndex] = useState(0);
  const [fadeClass, setFadeClass] = useState("opacity-100");
  const [loaded, setLoaded] = useState(false);
  const [lineVisible, setLineVisible] = useState(false);
  const [titleRevealed, setTitleRevealed] = useState(false);
  const particlesRef = useRef(generateParticles());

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
      setFadeClass("opacity-0");
      setTimeout(() => {
        setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
        setFadeClass("opacity-100");
      }, 300);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const titleLetters = "Villago".split("");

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
      <style>{`
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes float {
          0%, 100% { transform: translate(0, 0); opacity: var(--p-opacity); }
          25% { opacity: calc(var(--p-opacity) * 1.5); }
          50% { transform: translate(var(--drift-x), var(--drift-y)); opacity: var(--p-opacity); }
          75% { opacity: calc(var(--p-opacity) * 0.5); }
        }
        @keyframes pulseGlow {
          0%, 100% { transform: scale(1); opacity: 0.06; }
          50% { transform: scale(1.15); opacity: 0.12; }
        }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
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
        .title-shimmer {
          background: linear-gradient(
            90deg,
            rgba(255,255,255,1) 0%,
            rgba(255,255,255,1) 40%,
            rgba(255,255,255,0.6) 50%,
            rgba(255,255,255,1) 60%,
            rgba(255,255,255,1) 100%
          );
          background-size: 200% 100%;
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: shimmer 3s ease-in-out infinite;
          animation-delay: 2s;
        }
      `}</style>

      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundSize: "200% 200%",
          background: "linear-gradient(160deg, #E8845C 0%, #F08C6A 25%, #D4784E 50%, #C06B42 75%, #E8845C 100%)",
          animation: "gradientShift 12s ease infinite",
        }}
      />

      {particlesRef.current.map((p) => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            borderRadius: "50%",
            backgroundColor: "rgba(255,255,255,0.9)",
            "--p-opacity": p.opacity,
            "--drift-x": `${p.driftX}px`,
            "--drift-y": `${p.driftY}px`,
            animation: `float ${p.duration}s ease-in-out infinite`,
            animationDelay: `${p.delay}s`,
            pointerEvents: "none",
          } as React.CSSProperties}
        />
      ))}

      <div
        style={{
          position: "absolute",
          top: "40%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 400,
          height: 400,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 60%)",
          animation: "pulseGlow 6s ease-in-out infinite",
          pointerEvents: "none",
        }}
      />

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
          className={titleRevealed ? "title-shimmer" : ""}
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
            opacity: loaded ? 1 : 0,
            transform: loaded ? "translateY(0)" : "translateY(10px)",
            transition: "all 0.6s ease 1.2s",
          }}
        >
          <span
            className={`transition-opacity duration-300 ${fadeClass}`}
            style={{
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
