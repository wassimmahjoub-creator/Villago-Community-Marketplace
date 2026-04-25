import { useState } from "react";

export function CommunityPage() {
  const blue = "#1877F2";
  const [activeTab, setActiveTab] = useState("Discussion");
  const tabs = ["Discussion", "Events", "Members", "Media"];

  const posts = [
    {
      id: 1,
      user: "Amara Diallo",
      avatar: "https://i.pravatar.cc/80?img=32",
      time: "1h",
      text: "Who else misses thiéboudienne every Sunday? Just made it for the first time here in London and it actually came out 🔥",
      image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=600&q=80",
      likes: 89,
      comments: 24,
    },
    {
      id: 2,
      user: "Fatou Camara",
      avatar: "https://i.pravatar.cc/80?img=44",
      time: "3h",
      text: "Looking for recommendations for a good Senegalese tailor in Paris 13th. Planning a traditional outfit for next month's cultural gala 🎀",
      image: null,
      likes: 34,
      comments: 41,
    },
  ];

  const members = [
    { name: "Amadou B.", img: "https://i.pravatar.cc/80?img=11" },
    { name: "Mariama S.", img: "https://i.pravatar.cc/80?img=47" },
    { name: "Ibrahim D.", img: "https://i.pravatar.cc/80?img=33" },
    { name: "Aissatou K.", img: "https://i.pravatar.cc/80?img=44" },
    { name: "+2.1K", img: null },
  ];

  return (
    <div className="w-full h-full overflow-y-auto bg-white" style={{ fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
      {/* Top Nav */}
      <div className="sticky top-0 z-10 bg-white border-b px-4 py-3 flex items-center gap-3" style={{ borderColor: "#E4E6EB" }}>
        <button style={{ color: "#050505" }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <span className="font-bold text-lg flex-1 truncate" style={{ color: "#050505" }}>West African Diaspora UK</span>
        <button style={{ color: "#65676B" }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
        </button>
      </div>

      {/* Cover Image */}
      <div className="relative">
        <img
          src="https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?w=800&q=80"
          className="w-full object-cover"
          style={{ height: 200 }}
          alt="community cover"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 50%)" }} />
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-4">
          <div className="flex items-end justify-between">
            <div>
              <span className="px-2 py-0.5 rounded text-white text-xs font-bold uppercase tracking-wide" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>Cultural & Heritage</span>
              <h1 className="text-white font-extrabold text-xl mt-1">West African Diaspora UK</h1>
              <p className="text-white text-sm opacity-90">2,100 members · Public group</p>
            </div>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2 px-4 py-3 border-b" style={{ borderColor: "#E4E6EB" }}>
        <button className="flex-1 py-2.5 rounded-lg font-bold text-white text-sm flex items-center justify-center gap-2" style={{ backgroundColor: blue }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          Joined ✓
        </button>
        <button className="flex-1 py-2.5 rounded-lg font-bold text-sm border flex items-center justify-center gap-2" style={{ borderColor: "#CED0D4", color: "#050505" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          Share
        </button>
        <button className="w-11 h-11 rounded-lg flex items-center justify-center border" style={{ borderColor: "#CED0D4" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#050505" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
        </button>
      </div>

      {/* Members preview */}
      <div className="px-4 py-3 flex items-center gap-2 border-b" style={{ borderColor: "#E4E6EB" }}>
        <div className="flex -space-x-2">
          {members.slice(0, 4).map((m, i) => (
            m.img ? (
              <img key={i} src={m.img} className="w-8 h-8 rounded-full object-cover border-2 border-white" alt={m.name} />
            ) : (
              <div key={i} className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-xs font-bold text-white" style={{ backgroundColor: blue }}>{m.name}</div>
            )
          ))}
        </div>
        <span className="text-sm" style={{ color: "#65676B" }}>Amara, Mariama and 2,097 others</span>
      </div>

      {/* Tabs */}
      <div className="flex border-b sticky top-14 bg-white z-10" style={{ borderColor: "#E4E6EB" }}>
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className="flex-1 py-3 text-sm font-semibold"
            style={{
              color: activeTab === tab ? blue : "#65676B",
              borderBottom: activeTab === tab ? `3px solid ${blue}` : "3px solid transparent",
              fontSize: 13,
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Post Composer */}
      <div className="px-4 py-3 border-b flex items-center gap-3" style={{ borderColor: "#E4E6EB" }}>
        <img src="https://i.pravatar.cc/80?img=11" className="w-10 h-10 rounded-full object-cover flex-shrink-0" alt="me" />
        <button className="flex-1 text-left px-4 py-2.5 rounded-full font-medium" style={{ backgroundColor: "#F0F2F5", color: "#65676B", fontSize: 14 }}>
          Write something...
        </button>
        <button className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "#F0F2F5" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#65676B" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
        </button>
      </div>

      {/* Posts */}
      {posts.map(post => (
        <div key={post.id} className="border-b" style={{ borderColor: "#E4E6EB" }}>
          <div className="flex items-center px-4 pt-3 pb-2 gap-3">
            <img src={post.avatar} className="w-10 h-10 rounded-full object-cover flex-shrink-0" alt={post.user} />
            <div className="flex-1 min-w-0">
              <span className="font-bold text-sm" style={{ color: "#050505" }}>{post.user}</span>
              <div className="flex items-center gap-1">
                <span style={{ color: "#65676B", fontSize: 12 }}>{post.time} ago</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="#65676B"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/></svg>
              </div>
            </div>
            <button style={{ color: "#65676B" }}>···</button>
          </div>
          <p className="px-4 pb-2 text-sm leading-relaxed" style={{ color: "#050505" }}>{post.text}</p>
          {post.image && (
            <img src={post.image} className="w-full object-cover" style={{ maxHeight: 240 }} alt="post" />
          )}
          <div className="px-4 py-2 flex items-center justify-between border-t" style={{ borderColor: "#F0F2F5" }}>
            <div className="flex items-center gap-1">
              <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs" style={{ backgroundColor: blue }}>👍</span>
              <span style={{ color: "#65676B", fontSize: 13 }}>{post.likes}</span>
            </div>
            <span style={{ color: "#65676B", fontSize: 13 }}>{post.comments} comments</span>
          </div>
          <div className="flex px-2 py-1 border-t" style={{ borderColor: "#F0F2F5" }}>
            {["👍 Like", "💬 Comment", "↗️ Share"].map(a => (
              <button key={a} className="flex-1 py-2 rounded-lg font-semibold" style={{ color: "#65676B", fontSize: 13 }}>
                {a}
              </button>
            ))}
          </div>
        </div>
      ))}

      {/* Upcoming Event CTA */}
      <div className="mx-4 my-4 rounded-2xl overflow-hidden border" style={{ borderColor: "#E4E6EB" }}>
        <div className="relative">
          <img src="https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=600&q=80" className="w-full object-cover" style={{ height: 120 }} alt="event" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to right, rgba(0,0,0,0.65) 0%, transparent 60%)" }} />
          <div className="absolute left-3 top-3 bottom-3 flex flex-col justify-between">
            <span className="px-2 py-0.5 text-xs font-bold text-white rounded" style={{ backgroundColor: "#E41E3F" }}>UPCOMING</span>
            <div>
              <p className="text-white font-bold text-sm">Jollof Rice Cook-Off 2025</p>
              <p className="text-white text-xs opacity-80">Sat 15 Mar · Brixton, London</p>
            </div>
          </div>
        </div>
        <div className="flex items-center px-4 py-3 gap-3">
          <div className="flex-1">
            <p className="text-sm font-semibold" style={{ color: "#050505" }}>87 members going</p>
            <div className="flex -space-x-1 mt-1">
              {[11, 47, 33, 44].map(n => (
                <img key={n} src={`https://i.pravatar.cc/40?img=${n}`} className="w-6 h-6 rounded-full object-cover border border-white" alt="" />
              ))}
            </div>
          </div>
          <button className="px-5 py-2 rounded-lg font-bold text-white text-sm" style={{ backgroundColor: blue }}>RSVP</button>
        </div>
      </div>

      <div className="h-6" />
    </div>
  );
}
