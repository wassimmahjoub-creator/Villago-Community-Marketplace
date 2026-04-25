export function HomeFeed() {
  const blue = "#1877F2";
  const bg = "#F0F2F5";

  const stories = [
    { id: 1, name: "Your Story", img: "https://i.pravatar.cc/80?img=11", isYou: true },
    { id: 2, name: "Amara D.", img: "https://i.pravatar.cc/80?img=47", color: "#E91E8C" },
    { id: 3, name: "Yusuf K.", img: "https://i.pravatar.cc/80?img=33", color: "#FF9800" },
    { id: 4, name: "Léa M.", img: "https://i.pravatar.cc/80?img=44", color: "#1877F2" },
    { id: 5, name: "Kofi A.", img: "https://i.pravatar.cc/80?img=52", color: "#4CAF50" },
  ];

  const posts = [
    {
      id: 1,
      user: "Nadia Benali",
      avatar: "https://i.pravatar.cc/80?img=47",
      community: "Maghrebi Diaspora · Paris",
      time: "2h",
      text: "Just found the most amazing Moroccan spice market in the 18th arrondissement 🫙 If you're missing the smells of home, this is the place.",
      image: "https://images.unsplash.com/photo-1509358271058-acd22cc93898?w=600&q=80",
      likes: 247,
      comments: 38,
    },
    {
      id: 2,
      user: "Kwame Mensah",
      avatar: "https://i.pravatar.cc/80?img=33",
      community: "West African Network · London",
      time: "5h",
      text: "Our Afrobeat dance workshop this weekend was sold out! Next session is March 15th — link in bio to register early 🎶",
      image: "https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?w=600&q=80",
      likes: 412,
      comments: 61,
    },
  ];

  return (
    <div className="w-full h-full overflow-y-auto" style={{ backgroundColor: bg, fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
      {/* Top Nav */}
      <div className="sticky top-0 z-10 bg-white shadow-sm px-4 pt-2 pb-1">
        <div className="flex items-center justify-between mb-2">
          <span className="text-2xl font-extrabold" style={{ color: blue }}>VillaGo</span>
          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ backgroundColor: "#E4E6EB" }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#050505" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
            </button>
            <div className="relative">
              <button className="w-9 h-9 rounded-full flex items-center justify-center" style={{ backgroundColor: "#E4E6EB" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#050505">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>
                </svg>
              </button>
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-white text-xs flex items-center justify-center font-bold" style={{ backgroundColor: "#E41E3F", fontSize: 10 }}>3</span>
            </div>
            <img src="https://i.pravatar.cc/80?img=11" className="w-9 h-9 rounded-full object-cover border-2" style={{ borderColor: blue }} alt="me" />
          </div>
        </div>
        {/* Tab bar */}
        <div className="flex border-b" style={{ borderColor: "#E4E6EB" }}>
          {["Home", "Explore", "Events", "Inbox", "Profile"].map((tab, i) => (
            <button key={tab} className="flex-1 py-2 text-xs font-semibold flex flex-col items-center gap-0.5" style={{ color: i === 0 ? blue : "#65676B", borderBottom: i === 0 ? `2px solid ${blue}` : "2px solid transparent" }}>
              {i === 0 && <svg width="20" height="20" viewBox="0 0 24 24" fill={blue}><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/></svg>}
              {i === 1 && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#65676B" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>}
              {i === 2 && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#65676B" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>}
              {i === 3 && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#65676B" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>}
              {i === 4 && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#65676B" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>}
              <span style={{ fontSize: 10 }}>{tab}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Stories */}
      <div className="bg-white mt-2 px-3 py-3 shadow-sm">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {stories.map((s, i) => (
            <div key={s.id} className="flex-shrink-0 flex flex-col items-center gap-1" style={{ width: 68 }}>
              <div className="relative">
                <div className="w-14 h-14 rounded-full p-0.5" style={{ background: s.isYou ? "#E4E6EB" : `linear-gradient(135deg, ${s.color}, #FF6B6B)` }}>
                  <img src={s.img} className="w-full h-full rounded-full object-cover border-2 border-white" alt={s.name} />
                </div>
                {s.isYou && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-white" style={{ backgroundColor: blue }}>
                    <span className="text-white font-bold" style={{ fontSize: 14, lineHeight: 1 }}>+</span>
                  </div>
                )}
              </div>
              <span className="text-center leading-tight font-medium text-gray-700" style={{ fontSize: 10, width: 64 }} numberOfLines={2}>{s.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Post Composer */}
      <div className="bg-white mt-2 px-3 py-3 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <img src="https://i.pravatar.cc/80?img=11" className="w-10 h-10 rounded-full object-cover" alt="me" />
          <button className="flex-1 text-left px-4 py-2.5 rounded-full font-medium" style={{ backgroundColor: "#F0F2F5", color: "#65676B", fontSize: 14 }}>
            What's on your mind?
          </button>
        </div>
        <div className="flex border-t pt-2" style={{ borderColor: "#E4E6EB" }}>
          <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg hover:bg-gray-100">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#45BD62"><path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"/></svg>
            <span className="font-semibold" style={{ color: "#65676B", fontSize: 12 }}>Live</span>
          </button>
          <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg hover:bg-gray-100">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F3425F" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            <span className="font-semibold" style={{ color: "#65676B", fontSize: 12 }}>Photo</span>
          </button>
          <button className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg hover:bg-gray-100">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#F7B928" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>
            <span className="font-semibold" style={{ color: "#65676B", fontSize: 12 }}>Feeling</span>
          </button>
        </div>
      </div>

      {/* Feed Posts */}
      {posts.map(post => (
        <div key={post.id} className="bg-white mt-2 shadow-sm">
          {/* Post Header */}
          <div className="flex items-center px-4 pt-3 pb-2 gap-3">
            <div className="relative flex-shrink-0">
              <img src={post.avatar} className="w-10 h-10 rounded-full object-cover" alt={post.user} />
              <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-white" style={{ backgroundColor: "#44B700" }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold text-sm" style={{ color: "#050505" }}>{post.user}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill={blue}><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              </div>
              <div className="flex items-center gap-1">
                <span style={{ color: "#65676B", fontSize: 12 }}>{post.community}</span>
                <span style={{ color: "#65676B", fontSize: 12 }}>·</span>
                <span style={{ color: "#65676B", fontSize: 12 }}>{post.time}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="#65676B"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
              </div>
            </div>
            <button style={{ color: "#65676B" }}>···</button>
          </div>
          {/* Post Text */}
          <p className="px-4 pb-2 text-sm leading-snug" style={{ color: "#050505" }}>{post.text}</p>
          {/* Post Image */}
          <img src={post.image} className="w-full object-cover" style={{ maxHeight: 280 }} alt="post" />
          {/* Reactions */}
          <div className="px-4 py-2 flex items-center justify-between" style={{ borderBottom: "1px solid #E4E6EB" }}>
            <div className="flex items-center gap-1">
              <div className="flex -space-x-1">
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs" style={{ backgroundColor: blue }}>👍</span>
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs" style={{ backgroundColor: "#F02849" }}>❤️</span>
                <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs" style={{ backgroundColor: "#F7B928" }}>😮</span>
              </div>
              <span className="ml-1" style={{ color: "#65676B", fontSize: 13 }}>{post.likes.toLocaleString()}</span>
            </div>
            <span style={{ color: "#65676B", fontSize: 13 }}>{post.comments} comments</span>
          </div>
          {/* Action Buttons */}
          <div className="flex px-2 py-1">
            {[
              { icon: "👍", label: "Like", active: false },
              { icon: "💬", label: "Comment", active: false },
              { icon: "↗️", label: "Share", active: false },
            ].map(action => (
              <button key={action.label} className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg hover:bg-gray-100">
                <span style={{ fontSize: 16 }}>{action.icon}</span>
                <span className="font-semibold" style={{ color: "#65676B", fontSize: 13 }}>{action.label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      {/* Suggested Communities */}
      <div className="bg-white mt-2 shadow-sm px-4 py-3">
        <div className="flex items-center justify-between mb-3">
          <span className="font-bold text-base" style={{ color: "#050505" }}>Communities for you</span>
          <span className="font-semibold" style={{ color: blue, fontSize: 14 }}>See all</span>
        </div>
        {[
          { name: "Nigerian Diaspora UK", members: "12.4K members", img: "https://images.unsplash.com/photo-1546961342-ea5f62d5a27b?w=200&q=80" },
          { name: "Francophone Africa London", members: "8.1K members", img: "https://images.unsplash.com/photo-1489392191049-fc10c97e64b9?w=200&q=80" },
        ].map(c => (
          <div key={c.name} className="flex items-center gap-3 py-2">
            <img src={c.img} className="w-12 h-12 rounded-xl object-cover" alt={c.name} />
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm truncate" style={{ color: "#050505" }}>{c.name}</p>
              <p style={{ color: "#65676B", fontSize: 12 }}>{c.members}</p>
            </div>
            <button className="px-4 py-1.5 rounded-full font-semibold text-sm border" style={{ borderColor: blue, color: blue }}>Join</button>
          </div>
        ))}
      </div>

      <div className="h-6" />
    </div>
  );
}
