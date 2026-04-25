import { useState } from "react";

export function ExploreV2() {
  const blue = "#1877F2";
  const [activeFilter, setActiveFilter] = useState("All");
  const categories = ["All", "Legal", "Health", "Finance", "Beauty", "Food", "Education", "Real Estate"];

  const featured = {
    name: "Fatima Zahra Consulting",
    role: "Immigration & Visa Expert",
    img: "https://i.pravatar.cc/150?img=44",
    cover: "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=600&q=80",
    rating: 4.9, reviews: 89,
    communities: ["Maghrebi", "Arabic Speakers"],
    verified: true,
  };

  const vendors = [
    { name: "Dr. Kofi Mensah", role: "GP · Family Doctor", img: "https://i.pravatar.cc/80?img=52", rating: 4.8, reviews: 63, badge: "Health", online: true },
    { name: "Aicha Diallo", role: "Financial Advisor", img: "https://i.pravatar.cc/80?img=47", rating: 5.0, reviews: 41, badge: "Finance", online: false },
    { name: "Yusuf Al-Rashid", role: "Family Solicitor", img: "https://i.pravatar.cc/80?img=33", rating: 4.7, reviews: 112, badge: "Legal", online: true },
    { name: "Marie Dupont", role: "Career Coach", img: "https://i.pravatar.cc/80?img=32", rating: 4.9, reviews: 28, badge: "Education", online: false },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-white" style={{ fontFamily: "'SF Pro Display', 'Helvetica Neue', Arial, sans-serif" }}>

      {/* ─── HEADER ─── */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 pt-4 pb-3">
        <h1 className="font-black text-xl mb-3" style={{ color: "#111827" }}>Explore</h1>
        <div className="flex items-center gap-2">
          <div className="flex-1 flex items-center bg-gray-100 rounded-2xl px-4 py-3 gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <span style={{ color: "#9CA3AF", fontSize: 14 }}>Search professionals…</span>
          </div>
          <button className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: blue }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"/></svg>
          </button>
        </div>
      </div>

      {/* ─── CATEGORY FILTERS ─── */}
      <div className="px-4 py-3 flex gap-2 overflow-x-auto border-b border-gray-50" style={{ scrollbarWidth: "none" }}>
        {categories.map(c => (
          <button
            key={c}
            onClick={() => setActiveFilter(c)}
            className="flex-shrink-0 px-4 py-2 rounded-full font-semibold text-sm"
            style={{
              backgroundColor: activeFilter === c ? blue : "#F3F4F6",
              color: activeFilter === c ? "white" : "#374151",
            }}
          >
            {c}
          </button>
        ))}
      </div>

      {/* ─── FEATURED VENDOR ─── */}
      <div className="mx-4 mt-4 rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
        <div className="relative">
          <img src={featured.cover} className="w-full object-cover" style={{ height: 120 }} alt="cover" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 50%)" }} />
          <span className="absolute top-3 left-3 px-3 py-1 rounded-full text-white font-bold" style={{ backgroundColor: "#F59E0B", fontSize: 11 }}>⭐ TOP PICK</span>
        </div>
        <div className="flex items-end px-4 pb-4" style={{ marginTop: -28 }}>
          <div className="relative mr-3">
            <img src={featured.img} className="w-14 h-14 rounded-2xl object-cover border-3 border-white shadow" alt={featured.name} />
            <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center" style={{ backgroundColor: blue }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="white"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
            </div>
          </div>
          <div className="flex-1 min-w-0 mt-7">
            <p className="font-bold text-base" style={{ color: "#111827" }}>{featured.name}</p>
            <p style={{ color: "#6B7280", fontSize: 12 }}>{featured.role}</p>
          </div>
          <button className="px-4 py-2 rounded-xl font-bold text-sm text-white" style={{ backgroundColor: blue }}>View</button>
        </div>
        <div className="flex items-center px-4 pb-4 gap-3">
          <div className="flex items-center gap-1">
            <span style={{ color: "#F59E0B" }}>★★★★★</span>
            <span className="font-semibold text-sm" style={{ color: "#111827" }}>{featured.rating}</span>
            <span style={{ color: "#9CA3AF", fontSize: 12 }}>({featured.reviews})</span>
          </div>
          <div className="flex gap-1.5 flex-1 justify-end">
            {featured.communities.map(c => (
              <span key={c} className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ backgroundColor: blue + "14", color: blue }}>{c}</span>
            ))}
          </div>
        </div>
      </div>

      {/* ─── SECTION HEADER ─── */}
      <div className="flex items-center justify-between px-4 mt-5 mb-3">
        <div>
          <p className="font-bold text-base" style={{ color: "#111827" }}>Professionals near you</p>
          <p style={{ color: "#9CA3AF", fontSize: 12 }}>Trusted by your communities</p>
        </div>
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#374151" strokeWidth="2"><line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="12" y1="18" x2="12" y2="18"/></svg>
          <span style={{ color: "#374151", fontSize: 12, fontWeight: 600 }}>Filter</span>
        </button>
      </div>

      {/* ─── VENDOR GRID ─── */}
      <div className="grid grid-cols-2 gap-3 px-4 pb-4">
        {vendors.map((v, i) => (
          <div key={i} className="rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            <div className="relative p-4 pb-3">
              {v.online && (
                <div className="absolute top-3 right-3 flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: "#22C55E" }} />
                  <span style={{ color: "#22C55E", fontSize: 10, fontWeight: 600 }}>Online</span>
                </div>
              )}
              <img src={v.img} className="w-14 h-14 rounded-2xl object-cover mb-3" alt={v.name} />
              <p className="font-bold text-sm leading-tight mb-0.5" style={{ color: "#111827" }}>{v.name}</p>
              <p style={{ color: "#6B7280", fontSize: 11 }}>{v.role}</p>
              <div className="flex items-center gap-1 mt-1">
                <span style={{ color: "#F59E0B", fontSize: 11 }}>★ {v.rating}</span>
                <span style={{ color: "#D1D5DB", fontSize: 11 }}>·</span>
                <span style={{ color: "#9CA3AF", fontSize: 11 }}>{v.reviews} reviews</span>
              </div>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ backgroundColor: blue + "12", color: blue }}>{v.badge}</span>
            </div>
            <button className="w-full py-2.5 text-sm font-bold border-t border-gray-100" style={{ color: blue }}>
              View Profile
            </button>
          </div>
        ))}
      </div>

      {/* ─── SWIPE DISCOVERY CTA ─── */}
      <div className="mx-4 mb-6 rounded-2xl overflow-hidden" style={{ background: `linear-gradient(135deg, ${blue}, #0044BB)` }}>
        <div className="p-5 flex items-center gap-4">
          <div className="flex-1">
            <p className="font-bold text-lg text-white mb-1">Try Discovery Mode</p>
            <p className="text-white opacity-80 text-sm">Swipe through professionals matched to your communities</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="flex -space-x-3">
              {[11,47,33].map(n => <img key={n} src={`https://i.pravatar.cc/60?img=${n}`} className="w-10 h-10 rounded-full border-2 border-white object-cover" alt="" />)}
            </div>
            <button className="mt-3 px-4 py-2 rounded-full font-bold text-sm bg-white" style={{ color: blue }}>Swipe →</button>
          </div>
        </div>
      </div>

    </div>
  );
}
