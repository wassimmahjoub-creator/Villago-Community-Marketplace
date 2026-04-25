export function HomeFeedV2() {
  const blue = "#1877F2";
  const bg = "#F0F2F5";

  const stories = [
    { name: "You", img: "https://i.pravatar.cc/80?img=11", isYou: true },
    { name: "Amara", img: "https://i.pravatar.cc/80?img=47", ring: "#E91E8C" },
    { name: "Yusuf", img: "https://i.pravatar.cc/80?img=33", ring: "#FF9800" },
    { name: "Léa", img: "https://i.pravatar.cc/80?img=44", ring: blue },
    { name: "Kofi", img: "https://i.pravatar.cc/80?img=52", ring: "#4CAF50" },
  ];

  const events = [
    { title: "Maghrebi Cultural Night", date: "Sat 15 Mar", img: "https://images.unsplash.com/photo-1489392191049-fc10c97e64b9?w=400&q=80", going: 124, badge: "FREE" },
    { title: "Jollof Rice Cook-Off", date: "Sun 16 Mar", img: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=400&q=80", going: 87, badge: "£10" },
    { title: "Afrobeat Dance Night", date: "Fri 21 Mar", img: "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=400&q=80", going: 203, badge: "£5" },
  ];

  const vendors = [
    { name: "Moussa Law", role: "Immigration Lawyer", img: "https://i.pravatar.cc/80?img=52", communities: ["Senegalese", "Francophone"], rating: 4.9, reviews: 47 },
    { name: "Aida Coaching", role: "Career Coach", img: "https://i.pravatar.cc/80?img=44", communities: ["West African", "Women"], rating: 5.0, reviews: 31 },
  ];

  const pulseItems = [
    { user: "Nadia B.", avatar: "https://i.pravatar.cc/80?img=47", question: "Best halal butcher near Brixton?", answers: 12, community: "Maghrebi · London" },
    { user: "Kwame M.", avatar: "https://i.pravatar.cc/80?img=33", question: "Anyone know a good Ghanaian accountant in Manchester?", answers: 5, community: "West African UK" },
  ];

  return (
    <div className="w-full h-full overflow-y-auto" style={{ backgroundColor: bg, fontFamily: "'SF Pro Display', 'Helvetica Neue', Arial, sans-serif" }}>

      {/* ─── TOP BAR ─── */}
      <div className="sticky top-0 z-20 bg-white shadow-sm">
        <div className="flex items-center px-4 py-3 gap-3">
          <span className="text-xl font-black tracking-tight" style={{ color: blue }}>VillaGo</span>
          <div className="flex-1 flex items-center bg-gray-100 rounded-full px-3 py-2 gap-2">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <span style={{ color: "#9CA3AF", fontSize: 13 }}>Search communities, vendors…</span>
          </div>
          <div className="relative">
            <button className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
            </button>
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-white flex items-center justify-center font-bold border-2 border-white" style={{ backgroundColor: "#E41E3F", fontSize: 9 }}>3</span>
          </div>
          <img src="https://i.pravatar.cc/80?img=11" className="w-9 h-9 rounded-full object-cover border-2" style={{ borderColor: blue }} alt="me" />
        </div>
        {/* Nav tabs */}
        <div className="flex border-t" style={{ borderColor: "#F3F4F6" }}>
          {[
            { label: "Home", icon: "M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z", active: true },
            { label: "Explore", icon: null, active: false },
            { label: "Events", icon: null, active: false },
            { label: "Inbox", icon: null, active: false },
            { label: "Profile", icon: null, active: false },
          ].map((t, i) => (
            <button key={t.label} className="flex-1 flex flex-col items-center py-2 gap-0.5" style={{ borderBottom: t.active ? `2.5px solid ${blue}` : "2.5px solid transparent" }}>
              {i === 0 && <svg width="20" height="20" viewBox="0 0 24 24" fill={blue}><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>}
              {i === 1 && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={i===0?"#1877F2":"#9CA3AF"} strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>}
              {i === 2 && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>}
              {i === 3 && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>}
              {i === 4 && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>}
              <span style={{ fontSize: 10, color: t.active ? blue : "#9CA3AF", fontWeight: t.active ? 700 : 500 }}>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ─── STORIES ─── */}
      <div className="bg-white mt-2 px-4 py-3 shadow-sm">
        <div className="flex gap-3 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {stories.map((s, i) => (
            <div key={i} className="flex-shrink-0 flex flex-col items-center gap-1.5">
              <div className="relative">
                <div className="w-14 h-14 rounded-full p-0.5" style={{ background: s.isYou ? "#E5E7EB" : `linear-gradient(135deg, ${s.ring}, #FF6B6B)` }}>
                  <img src={s.img} className="w-full h-full rounded-full object-cover border-2 border-white" alt={s.name} />
                </div>
                {s.isYou && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white" style={{ backgroundColor: blue }}>
                    <span className="text-white font-bold" style={{ fontSize: 15, lineHeight: 1 }}>+</span>
                  </div>
                )}
              </div>
              <span className="text-center font-medium" style={{ fontSize: 10, color: "#374151", width: 56 }}>{s.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ─── POST COMPOSER ─── */}
      <div className="bg-white mt-2 px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <img src="https://i.pravatar.cc/80?img=11" className="w-10 h-10 rounded-full object-cover flex-shrink-0" alt="me" />
          <button className="flex-1 text-left px-4 py-2.5 rounded-full font-medium" style={{ backgroundColor: "#F0F2F5", color: "#9CA3AF", fontSize: 14 }}>
            Share with your community…
          </button>
        </div>
        <div className="flex mt-3 pt-2 border-t border-gray-100 gap-1">
          {[
            { icon: "🎥", label: "Live", color: "#45BD62" },
            { icon: "📸", label: "Photo", color: "#F3425F" },
            { icon: "📅", label: "Event", color: blue },
            { icon: "💼", label: "Service", color: "#F7B928" },
          ].map(a => (
            <button key={a.label} className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg hover:bg-gray-50">
              <span style={{ fontSize: 14 }}>{a.icon}</span>
              <span style={{ color: "#65676B", fontSize: 11, fontWeight: 600 }}>{a.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ─── EVENTS CAROUSEL ─── */}
      <div className="bg-white mt-2 shadow-sm">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <span className="font-bold text-base" style={{ color: "#111827" }}>Events in your communities</span>
          <span style={{ color: blue, fontSize: 13, fontWeight: 600 }}>See all</span>
        </div>
        <div className="flex gap-3 px-4 pb-3 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {events.map((e, i) => (
            <div key={i} className="flex-shrink-0 rounded-2xl overflow-hidden border border-gray-100 shadow-sm" style={{ width: 200 }}>
              <div className="relative">
                <img src={e.img} className="w-full object-cover" style={{ height: 110 }} alt={e.title} />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-white font-bold" style={{ backgroundColor: i === 0 ? "#22C55E" : blue, fontSize: 10 }}>{e.badge}</span>
              </div>
              <div className="p-2.5">
                <p className="font-semibold text-xs leading-tight mb-1" style={{ color: "#111827" }}>{e.title}</p>
                <p style={{ color: "#6B7280", fontSize: 11 }}>{e.date}</p>
                <div className="flex items-center gap-1 mt-1.5">
                  <div className="flex -space-x-1">
                    {[11,47,33].map(n => <img key={n} src={`https://i.pravatar.cc/32?img=${n}`} className="w-4 h-4 rounded-full border border-white object-cover" alt="" />)}
                  </div>
                  <span style={{ color: "#6B7280", fontSize: 10 }}>{e.going} going</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ─── VENDOR SPOTLIGHT ─── */}
      <div className="bg-white mt-2 shadow-sm">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <div>
            <span className="font-bold text-base" style={{ color: "#111827" }}>Trusted in your community</span>
            <p style={{ color: "#9CA3AF", fontSize: 11 }}>Verified by community members</p>
          </div>
          <span style={{ color: blue, fontSize: 13, fontWeight: 600 }}>Explore</span>
        </div>
        {vendors.map((v, i) => (
          <div key={i} className="flex items-center px-4 py-3 gap-3 border-t border-gray-50">
            <div className="relative flex-shrink-0">
              <img src={v.img} className="w-12 h-12 rounded-full object-cover" alt={v.name} />
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center" style={{ backgroundColor: blue }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="white"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm" style={{ color: "#111827" }}>{v.name}</span>
              </div>
              <p style={{ color: "#6B7280", fontSize: 12 }}>{v.role}</p>
              <div className="flex items-center gap-1 mt-0.5">
                <span style={{ color: "#F59E0B", fontSize: 11 }}>★ {v.rating}</span>
                <span style={{ color: "#9CA3AF", fontSize: 11 }}>({v.reviews} reviews)</span>
              </div>
            </div>
            <button className="px-3 py-1.5 rounded-full font-semibold text-xs" style={{ backgroundColor: blue + "14", color: blue }}>Connect</button>
          </div>
        ))}
      </div>

      {/* ─── COMMUNITY PULSE ─── */}
      <div className="bg-white mt-2 mb-4 shadow-sm">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <span className="font-bold text-base" style={{ color: "#111827" }}>Community Pulse</span>
          <span style={{ color: blue, fontSize: 13, fontWeight: 600 }}>Ask</span>
        </div>
        {pulseItems.map((p, i) => (
          <div key={i} className="px-4 py-3 border-t border-gray-50">
            <div className="flex items-center gap-2 mb-2">
              <img src={p.avatar} className="w-8 h-8 rounded-full object-cover" alt={p.user} />
              <div>
                <span className="font-semibold text-sm" style={{ color: "#111827" }}>{p.user}</span>
                <span style={{ color: "#9CA3AF", fontSize: 11 }}> · {p.community}</span>
              </div>
            </div>
            <p className="font-medium text-sm leading-snug mb-2" style={{ color: "#1F2937" }}>{p.question}</p>
            <div className="flex items-center gap-3">
              <span style={{ color: "#6B7280", fontSize: 12 }}>{p.answers} answers</span>
              <button className="px-3 py-1 rounded-full font-semibold text-xs" style={{ backgroundColor: blue + "12", color: blue }}>Answer</button>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
