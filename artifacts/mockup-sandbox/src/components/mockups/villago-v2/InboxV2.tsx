import { useState } from "react";

export function InboxV2() {
  const blue = "#1877F2";
  const [activeTab, setActiveTab] = useState("Messages");

  const threads = [
    {
      id: "ai",
      name: "VillaGo AI",
      avatar: null,
      isAI: true,
      lastMsg: "I found 3 immigration lawyers in your area. Want me to compare them?",
      time: "now",
      unread: 1,
      online: true,
    },
    {
      id: "1",
      name: "Fatima Zahra",
      avatar: "https://i.pravatar.cc/80?img=44",
      isAI: false,
      lastMsg: "Yes, I can schedule a consultation for Thursday at 3pm. Does that work?",
      time: "2m",
      unread: 2,
      online: true,
    },
    {
      id: "2",
      name: "Dr. Kofi Mensah",
      avatar: "https://i.pravatar.cc/80?img=52",
      isAI: false,
      lastMsg: "Your appointment is confirmed for March 14 at 10:30am.",
      time: "1h",
      unread: 0,
      online: false,
    },
    {
      id: "3",
      name: "Moussa Law Office",
      avatar: "https://i.pravatar.cc/80?img=33",
      isAI: false,
      lastMsg: "I reviewed your case. Let's connect on a call.",
      time: "3h",
      unread: 0,
      online: false,
    },
    {
      id: "4",
      name: "Aida Coaching",
      avatar: "https://i.pravatar.cc/80?img=47",
      isAI: false,
      lastMsg: "Here's the link to our session notes from yesterday.",
      time: "Yesterday",
      unread: 0,
      online: false,
    },
    {
      id: "5",
      name: "Yusuf Al-Rashid",
      avatar: "https://i.pravatar.cc/80?img=32",
      isAI: false,
      lastMsg: "Documents received. I'll have a response by Friday.",
      time: "2 days",
      unread: 0,
      online: true,
    },
  ];

  const activeContacts = [
    { name: "Fatima", img: "https://i.pravatar.cc/80?img=44" },
    { name: "Amara", img: "https://i.pravatar.cc/80?img=47" },
    { name: "Kofi", img: "https://i.pravatar.cc/80?img=52" },
    { name: "Léa", img: "https://i.pravatar.cc/80?img=32" },
    { name: "Yusuf", img: "https://i.pravatar.cc/80?img=33" },
  ];

  return (
    <div className="w-full h-full flex flex-col bg-white" style={{ fontFamily: "'SF Pro Display', 'Helvetica Neue', Arial, sans-serif" }}>

      {/* ─── HEADER ─── */}
      <div className="px-4 pt-4 pb-2 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h1 className="font-black text-xl" style={{ color: "#111827" }}>Inbox</h1>
          <div className="flex gap-2">
            <button className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </button>
            <button className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1">
          {["Messages", "Requests", "Groups"].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="px-4 py-2 rounded-full font-semibold text-sm"
              style={{
                backgroundColor: activeTab === tab ? blue : "#F3F4F6",
                color: activeTab === tab ? "white" : "#6B7280",
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* ─── ACTIVE NOW ─── */}
      <div className="px-4 py-3 border-b border-gray-50">
        <p className="font-semibold text-sm mb-2.5" style={{ color: "#9CA3AF" }}>ACTIVE NOW</p>
        <div className="flex gap-4 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {activeContacts.map((c, i) => (
            <div key={i} className="flex-shrink-0 flex flex-col items-center gap-1.5">
              <div className="relative">
                <img src={c.img} className="w-12 h-12 rounded-full object-cover" alt={c.name} />
                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white" style={{ backgroundColor: "#22C55E" }} />
              </div>
              <span style={{ color: "#374151", fontSize: 10, fontWeight: 500 }}>{c.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ─── THREAD LIST ─── */}
      <div className="flex-1 overflow-y-auto">
        {threads.map(t => (
          <div
            key={t.id}
            className="flex items-center px-4 py-3 gap-3 hover:bg-gray-50 cursor-pointer"
            style={{ borderBottom: "1px solid #F9FAFB" }}
          >
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              {t.isAI ? (
                <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${blue}, #0044BB)` }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="white"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                </div>
              ) : (
                <img src={t.avatar!} className="w-14 h-14 rounded-full object-cover" alt={t.name} />
              )}
              {t.online && (
                <div className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white" style={{ backgroundColor: "#22C55E" }} />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-0.5">
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm ${t.unread > 0 ? "font-bold" : "font-semibold"}`} style={{ color: "#111827" }}>
                    {t.name}
                  </span>
                  {t.isAI && (
                    <span className="px-1.5 py-0.5 rounded text-white font-bold" style={{ backgroundColor: blue, fontSize: 8 }}>AI</span>
                  )}
                </div>
                <span style={{ color: t.unread > 0 ? blue : "#9CA3AF", fontSize: 11, fontWeight: t.unread > 0 ? 700 : 400 }}>{t.time}</span>
              </div>
              <p className="truncate text-sm" style={{ color: t.unread > 0 ? "#111827" : "#9CA3AF", fontWeight: t.unread > 0 ? 500 : 400 }}>
                {t.lastMsg}
              </p>
            </div>

            {/* Unread badge */}
            {t.unread > 0 && (
              <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: blue }}>
                <span className="text-white font-bold" style={{ fontSize: 10 }}>{t.unread}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* ─── AI QUICK ASK ─── */}
      <div className="px-4 py-3 border-t border-gray-100" style={{ backgroundColor: "#F8FAFF" }}>
        <div className="flex items-center gap-2 p-3 rounded-2xl border-2" style={{ borderColor: blue + "30", backgroundColor: "white" }}>
          <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: `linear-gradient(135deg, ${blue}, #0044BB)` }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="white"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
          </div>
          <span style={{ color: "#9CA3AF", fontSize: 13, flex: 1 }}>Ask VillaGo AI anything…</span>
          <button className="px-3 py-1.5 rounded-full font-bold text-sm text-white" style={{ backgroundColor: blue }}>Ask</button>
        </div>
        <div className="flex gap-2 mt-2 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {["Find a lawyer", "Book appointment", "Translate document"].map(chip => (
            <span key={chip} className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border" style={{ borderColor: blue + "30", color: blue, backgroundColor: blue + "08" }}>
              {chip}
            </span>
          ))}
        </div>
      </div>

    </div>
  );
}
