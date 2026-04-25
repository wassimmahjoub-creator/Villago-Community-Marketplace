import { useState } from "react";

export function EventsV2() {
  const blue = "#1877F2";
  const [activeTab, setActiveTab] = useState("For You");
  const tabs = ["For You", "Going", "Near You", "Hosting"];

  const featuredEvent = {
    title: "Maghrebi Cultural Gala 2025",
    date: "Saturday, March 15",
    time: "7:00 PM",
    location: "Brixton Academy, London",
    img: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&q=80",
    going: 247,
    interested: 412,
    price: "£25",
    organizer: "Maghrebi Diaspora UK",
  };

  const events = [
    {
      title: "Jollof Rice Cook-Off",
      date: "Sun 16 Mar · 12:00 PM",
      location: "Peckham Levels, London",
      img: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=400&q=80",
      going: 87, price: "£10", status: "Going",
    },
    {
      title: "Afrobeat Dance Workshop",
      date: "Fri 21 Mar · 6:00 PM",
      location: "Dalston Curve Garden",
      img: "https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?w=400&q=80",
      going: 203, price: "FREE", status: null,
    },
    {
      title: "West African Fashion Show",
      date: "Sat 29 Mar · 3:00 PM",
      location: "Southbank Centre",
      img: "https://images.unsplash.com/photo-1539635278303-d4002c07eae3?w=400&q=80",
      going: 156, price: "£15", status: "Interested",
    },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-white" style={{ fontFamily: "'SF Pro Display', 'Helvetica Neue', Arial, sans-serif" }}>

      {/* ─── HEADER ─── */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 pt-4 pb-0">
        <div className="flex items-center justify-between mb-3">
          <h1 className="font-black text-xl" style={{ color: "#111827" }}>Events</h1>
          <div className="flex gap-2">
            <button className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            </button>
            <button className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </button>
          </div>
        </div>
        <div className="flex gap-1 pb-0 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className="flex-shrink-0 px-4 py-2.5 font-semibold text-sm"
              style={{
                color: activeTab === tab ? blue : "#9CA3AF",
                borderBottom: activeTab === tab ? `2.5px solid ${blue}` : "2.5px solid transparent",
                marginBottom: -1,
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* ─── FEATURED EVENT (hero card) ─── */}
      <div className="mx-4 mt-4 rounded-2xl overflow-hidden shadow-md">
        <div className="relative">
          <img src={featuredEvent.img} className="w-full object-cover" style={{ height: 220 }} alt={featuredEvent.title} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)" }} />

          {/* Date badge */}
          <div className="absolute top-4 left-4 bg-white rounded-xl px-3 py-2 text-center shadow">
            <p className="font-black text-base leading-none" style={{ color: blue }}>15</p>
            <p className="font-semibold uppercase leading-none mt-0.5" style={{ color: "#374151", fontSize: 10 }}>MAR</p>
          </div>

          {/* Price badge */}
          <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full font-bold text-white" style={{ backgroundColor: "#22C55E", fontSize: 12 }}>
            {featuredEvent.price}
          </div>

          {/* Info overlay */}
          <div className="absolute bottom-0 left-0 right-0 p-4">
            <p className="text-white font-black text-lg leading-tight mb-1">{featuredEvent.title}</p>
            <div className="flex items-center gap-1.5 mb-2">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.8)" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              <span className="text-white opacity-80 text-sm">{featuredEvent.location}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex -space-x-2">
                  {[11,47,33,44].map(n => <img key={n} src={`https://i.pravatar.cc/32?img=${n}`} className="w-6 h-6 rounded-full border-2 border-white object-cover" alt="" />)}
                </div>
                <span className="text-white text-xs opacity-90">{featuredEvent.going} going</span>
              </div>
              <div className="flex gap-2">
                <button className="px-3 py-2 rounded-xl font-bold text-sm border-2 border-white text-white">Interested</button>
                <button className="px-4 py-2 rounded-xl font-bold text-sm text-white" style={{ backgroundColor: blue }}>Going →</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── EVENTS LIST ─── */}
      <div className="px-4 mt-5">
        <p className="font-bold text-base mb-3" style={{ color: "#111827" }}>More in your communities</p>
        <div className="flex flex-col gap-3">
          {events.map((e, i) => (
            <div key={i} className="flex gap-3 rounded-2xl border border-gray-100 overflow-hidden shadow-sm p-3 items-center">
              <div className="relative flex-shrink-0">
                <img src={e.img} className="rounded-xl object-cover" style={{ width: 76, height: 76 }} alt={e.title} />
                {e.status && (
                  <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full text-white font-bold" style={{ backgroundColor: e.status === "Going" ? "#22C55E" : blue, fontSize: 9 }}>
                    {e.status === "Going" ? "✓" : "★"}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm leading-tight" style={{ color: "#111827" }}>{e.title}</p>
                <p style={{ color: "#6B7280", fontSize: 11, marginTop: 2 }}>{e.date}</p>
                <div className="flex items-center gap-1 mt-1">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                  <span style={{ color: "#9CA3AF", fontSize: 11 }}>{e.location}</span>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <span className="font-bold text-sm" style={{ color: e.price === "FREE" ? "#22C55E" : blue }}>{e.price}</span>
                  <span style={{ color: "#D1D5DB" }}>·</span>
                  <span style={{ color: "#9CA3AF", fontSize: 11 }}>{e.going} going</span>
                </div>
              </div>
              <button className="flex-shrink-0 px-3 py-2 rounded-xl font-bold text-sm border" style={{ borderColor: blue, color: blue }}>
                RSVP
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ─── HOST CTA ─── */}
      <div className="mx-4 my-6 rounded-2xl p-5" style={{ background: `linear-gradient(135deg, #111827, #1F2937)` }}>
        <p className="font-black text-lg text-white mb-1">Host your own event</p>
        <p className="text-white opacity-70 text-sm mb-4">Reach thousands of diaspora members in your city</p>
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2 flex-1">
            {[11,47,33].map(n => <img key={n} src={`https://i.pravatar.cc/40?img=${n}`} className="w-8 h-8 rounded-full border-2 border-gray-700 object-cover" alt="" />)}
            <div className="w-8 h-8 rounded-full border-2 border-gray-700 flex items-center justify-center text-white" style={{ backgroundColor: "#374151", fontSize: 10, fontWeight: 700 }}>+2K</div>
          </div>
          <button className="px-5 py-2.5 rounded-xl font-bold text-sm" style={{ backgroundColor: blue, color: "white" }}>
            Create Event
          </button>
        </div>
      </div>

    </div>
  );
}
