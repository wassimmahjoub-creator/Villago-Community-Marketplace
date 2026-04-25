import { useState } from "react";

export function OnboardingV2() {
  const blue = "#1877F2";
  const [step, setStep] = useState(0);

  const steps = [
    {
      step: 1,
      total: 4,
      headline: "Welcome to VillaGo",
      subtitle: "The community marketplace built for the diaspora.",
      question: "What's your name?",
      type: "input",
      placeholder: "Enter your full name",
      img: "https://images.unsplash.com/photo-1529543544282-ea669407fca3?w=600&q=80",
    },
    {
      step: 2,
      total: 4,
      headline: "Where are you from?",
      subtitle: "This helps us connect you with your communities.",
      question: null,
      type: "flags",
      options: [
        { label: "Algeria 🇩🇿", value: "dz" },
        { label: "Senegal 🇸🇳", value: "sn" },
        { label: "Nigeria 🇳🇬", value: "ng" },
        { label: "Ghana 🇬🇭", value: "gh" },
        { label: "Morocco 🇲🇦", value: "ma" },
        { label: "Cameroon 🇨🇲", value: "cm" },
        { label: "Côte d'Ivoire 🇨🇮", value: "ci" },
        { label: "Other", value: "other" },
      ],
      img: null,
    },
    {
      step: 3,
      total: 4,
      headline: "What brings you here?",
      subtitle: "We'll personalise your experience around this.",
      question: null,
      type: "role",
      options: [
        {
          icon: "🔍",
          title: "I'm looking for services",
          subtitle: "Find trusted professionals from your community",
          value: "seeker",
        },
        {
          icon: "💼",
          title: "I offer services",
          subtitle: "Grow your business within diaspora communities",
          value: "vendor",
        },
        {
          icon: "🤝",
          title: "Both",
          subtitle: "I want to find and offer services",
          value: "both",
        },
      ],
      img: null,
    },
    {
      step: 4,
      total: 4,
      headline: "Add a profile photo",
      subtitle: "Communities trust people they can see. You'll get 3× more responses.",
      type: "photo",
      img: null,
    },
  ];

  const current = steps[step];

  return (
    <div className="w-full h-full flex flex-col bg-white" style={{ fontFamily: "'SF Pro Display', 'Helvetica Neue', Arial, sans-serif" }}>

      {/* ─── HEADER ─── */}
      <div className="flex items-center px-4 pt-5 pb-4 gap-3">
        {step > 0 ? (
          <button onClick={() => setStep(s => s - 1)} className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2.5"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
        ) : (
          <div className="w-9" />
        )}

        {/* Progress dots */}
        <div className="flex-1 flex items-center justify-center gap-2">
          {steps.map((_, i) => (
            <div
              key={i}
              className="rounded-full transition-all"
              style={{
                width: i === step ? 24 : 8,
                height: 8,
                backgroundColor: i <= step ? blue : "#E5E7EB",
              }}
            />
          ))}
        </div>

        <button className="text-sm font-semibold" style={{ color: "#9CA3AF" }}>
          {step < steps.length - 1 ? "Skip" : ""}
        </button>
      </div>

      {/* ─── STEP CONTENT ─── */}
      <div className="flex-1 px-5 overflow-y-auto">

        {/* Hero image (step 0) */}
        {current.img && (
          <div className="rounded-2xl overflow-hidden mb-6" style={{ height: 180 }}>
            <img src={current.img} className="w-full h-full object-cover" alt="" />
          </div>
        )}

        {/* VillaGo logo on step 0 */}
        {step === 0 && (
          <div className="flex items-center gap-2 mb-4">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: blue }}>
              <span className="text-white font-black text-base">V</span>
            </div>
            <span className="font-black text-xl" style={{ color: blue }}>VillaGo</span>
          </div>
        )}

        <p className="font-black text-2xl leading-tight mb-2" style={{ color: "#111827" }}>{current.headline}</p>
        <p className="text-sm leading-relaxed mb-6" style={{ color: "#6B7280" }}>{current.subtitle}</p>

        {/* Step 1: Name input */}
        {current.type === "input" && (
          <div>
            <label className="font-semibold text-sm block mb-2" style={{ color: "#374151" }}>{current.question}</label>
            <input
              className="w-full px-4 py-4 rounded-2xl border-2 text-base outline-none"
              style={{ borderColor: "#E5E7EB", color: "#111827", backgroundColor: "#F9FAFB" }}
              placeholder={current.placeholder}
            />
            <p className="mt-3 text-xs" style={{ color: "#9CA3AF" }}>
              This will be visible on your VillaGo profile.
            </p>
          </div>
        )}

        {/* Step 2: Country flags */}
        {current.type === "flags" && (
          <div className="grid grid-cols-2 gap-3">
            {(current.options as {label:string;value:string}[]).map(opt => (
              <button
                key={opt.value}
                className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border-2 font-semibold text-sm text-left"
                style={{ borderColor: "#E5E7EB", color: "#111827", backgroundColor: "#F9FAFB" }}
              >
                <span style={{ fontSize: 20 }}>{opt.label.split(" ")[1]}</span>
                <span>{opt.label.split(" ")[0]}</span>
              </button>
            ))}
          </div>
        )}

        {/* Step 3: Role selection */}
        {current.type === "role" && (
          <div className="flex flex-col gap-3">
            {(current.options as {icon:string;title:string;subtitle:string;value:string}[]).map((opt, i) => (
              <button
                key={opt.value}
                className="flex items-center gap-4 p-4 rounded-2xl border-2 text-left"
                style={{ borderColor: i === 0 ? blue : "#E5E7EB", backgroundColor: i === 0 ? blue + "06" : "#F9FAFB" }}
              >
                <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 bg-white border border-gray-100" style={{ fontSize: 22 }}>
                  {opt.icon}
                </div>
                <div className="flex-1">
                  <p className="font-bold text-sm" style={{ color: "#111827" }}>{opt.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: "#6B7280" }}>{opt.subtitle}</p>
                </div>
                {i === 0 && (
                  <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: blue }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="white"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
                  </div>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Step 4: Photo */}
        {current.type === "photo" && (
          <div>
            <div className="flex flex-col items-center gap-5 py-4">
              <div className="relative">
                <div className="w-32 h-32 rounded-full flex items-center justify-center" style={{ backgroundColor: "#F3F4F6", border: `3px dashed ${blue}` }}>
                  <div className="flex flex-col items-center gap-2">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={blue} strokeWidth="1.5"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    <span className="font-semibold" style={{ color: blue, fontSize: 11 }}>Add photo</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-2 w-full">
                <button className="w-full py-4 rounded-2xl font-bold text-white" style={{ backgroundColor: blue }}>
                  Take a selfie
                </button>
                <button className="w-full py-4 rounded-2xl font-bold border-2" style={{ borderColor: blue, color: blue }}>
                  Choose from library
                </button>
              </div>
            </div>
            <div className="flex items-start gap-2 mt-2 px-1">
              <svg width="16" height="16" viewBox="0 0 24 24" fill={blue} className="flex-shrink-0 mt-0.5"><path d="M12 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10-4.477 10-10 10zm-1-11v6h2v-6h-2zm0-4v2h2V7h-2z"/></svg>
              <p className="text-xs" style={{ color: "#6B7280" }}>People with photos get 3× more connections. Your photo is only shared with people you choose.</p>
            </div>
          </div>
        )}
      </div>

      {/* ─── CONTINUE BUTTON ─── */}
      <div className="px-5 pb-8 pt-4 border-t border-gray-50">
        <button
          onClick={() => step < steps.length - 1 ? setStep(s => s + 1) : null}
          className="w-full py-4 rounded-2xl font-black text-base text-white shadow-lg"
          style={{ backgroundColor: blue, boxShadow: `0 4px 16px ${blue}40` }}
        >
          {step === steps.length - 1 ? "Complete Setup →" : "Continue →"}
        </button>
        {step === steps.length - 1 && (
          <p className="text-center mt-3 text-xs" style={{ color: "#9CA3AF" }}>
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>
        )}
      </div>

    </div>
  );
}
