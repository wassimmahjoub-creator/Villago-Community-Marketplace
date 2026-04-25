export function ProfilePage() {
  const blue = "#1877F2";

  const communities = [
    { name: "Maghrebi Diaspora", color: "#FF6B6B" },
    { name: "Arabic Speakers", color: "#4ECDC4" },
    { name: "Muslim Community", color: "#45B7D1" },
    { name: "North Africa", color: "#96CEB4" },
    { name: "Entrepreneurs", color: "#FFEAA7" },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-white" style={{ fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
      {/* Top Nav */}
      <div className="sticky top-0 z-10 bg-white border-b px-4 py-3 flex items-center gap-3" style={{ borderColor: "#E4E6EB" }}>
        <button style={{ color: "#050505" }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <span className="font-bold text-lg flex-1" style={{ color: "#050505" }}>Profile</span>
        <button style={{ color: "#65676B" }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
        </button>
      </div>

      {/* Cover Photo */}
      <div className="relative">
        <img
          src="https://images.unsplash.com/photo-1539635278303-d4002c07eae3?w=800&q=80"
          className="w-full object-cover"
          style={{ height: 180 }}
          alt="cover"
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.4) 0%, transparent 60%)" }} />

        {/* Avatar */}
        <div className="absolute left-4" style={{ bottom: -40 }}>
          <div className="relative">
            <img
              src="https://i.pravatar.cc/150?img=47"
              className="w-24 h-24 rounded-full object-cover border-4 border-white"
              alt="profile"
            />
            <div className="absolute bottom-1 right-1 w-5 h-5 rounded-full border-2 border-white" style={{ backgroundColor: "#44B700" }} />
          </div>
        </div>

        {/* Edit cover button */}
        <button className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full flex items-center gap-1.5 text-white font-semibold" style={{ backgroundColor: "rgba(0,0,0,0.5)", fontSize: 12 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          Edit cover
        </button>
      </div>

      {/* Profile Info */}
      <div className="px-4 pt-12 pb-4">
        {/* Name + verified */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold" style={{ color: "#050505" }}>Nadia Benali</h1>
              <svg width="20" height="20" viewBox="0 0 24 24" fill={blue}><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </div>
            <p className="text-sm mt-0.5" style={{ color: "#65676B" }}>Product Designer · Paris, France 🇫🇷🇩🇿</p>
          </div>
          <button className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: "#E4E6EB" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#050505" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
        </div>

        {/* Stats row */}
        <div className="flex gap-4 mt-3 py-3 border-y" style={{ borderColor: "#E4E6EB" }}>
          {[
            { value: "847", label: "Connections" },
            { value: "5", label: "Communities" },
            { value: "23", label: "Events" },
          ].map(stat => (
            <div key={stat.label} className="flex-1 text-center">
              <p className="font-bold text-lg" style={{ color: "#050505" }}>{stat.value}</p>
              <p style={{ color: "#65676B", fontSize: 12 }}>{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 mt-3">
          <button className="flex-1 py-2.5 rounded-lg font-bold text-white text-sm" style={{ backgroundColor: blue }}>
            + Add to network
          </button>
          <button className="flex-1 py-2.5 rounded-lg font-bold text-sm border" style={{ borderColor: blue, color: blue }}>
            Message
          </button>
          <button className="w-11 h-11 rounded-lg flex items-center justify-center border" style={{ borderColor: "#CED0D4" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#65676B" strokeWidth="2"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
          </button>
        </div>
      </div>

      {/* About Section */}
      <div className="mx-4 mb-4 p-4 rounded-xl border" style={{ borderColor: "#E4E6EB" }}>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-bold text-base" style={{ color: "#050505" }}>About</h2>
          <button style={{ color: blue, fontSize: 13, fontWeight: 600 }}>Edit</button>
        </div>
        <p className="text-sm leading-relaxed" style={{ color: "#050505" }}>
          Product designer based in Paris, originally from Algiers 🇩🇿. I design inclusive digital experiences for the diaspora community. Passionate about culture, food, and connection.
        </p>
        <div className="flex flex-wrap gap-2 mt-3">
          {["UI/UX Design", "Diaspora", "Food & Culture", "Travel"].map(tag => (
            <span key={tag} className="px-3 py-1 rounded-full text-xs font-semibold" style={{ backgroundColor: blue + "14", color: blue }}>{tag}</span>
          ))}
        </div>
      </div>

      {/* Communities Section */}
      <div className="mx-4 mb-4 p-4 rounded-xl border" style={{ borderColor: "#E4E6EB" }}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-base" style={{ color: "#050505" }}>Communities</h2>
          <button style={{ color: blue, fontSize: 13, fontWeight: 600 }}>See all</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {communities.map(c => (
            <div key={c.name} className="flex items-center gap-2 px-3 py-2 rounded-full border" style={{ borderColor: "#E4E6EB" }}>
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
              <span className="text-xs font-semibold" style={{ color: "#050505" }}>{c.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="mx-4 mb-4 p-4 rounded-xl border" style={{ borderColor: "#E4E6EB" }}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-base" style={{ color: "#050505" }}>Recent Activity</h2>
          <button style={{ color: blue, fontSize: 13, fontWeight: 600 }}>See all</button>
        </div>
        <div className="relative rounded-xl overflow-hidden">
          <img src="https://images.unsplash.com/photo-1529543544282-ea669407fca3?w=600&q=80" className="w-full object-cover" style={{ height: 140 }} alt="activity" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 50%)" }} />
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <p className="text-white font-semibold text-sm">Attended Maghrebi Cultural Night</p>
            <p className="text-white text-xs opacity-80">2 days ago · 156 attendees</p>
          </div>
        </div>
      </div>

      <div className="h-6" />
    </div>
  );
}
