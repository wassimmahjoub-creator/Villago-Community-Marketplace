import { Search, Mic, SlidersHorizontal, Star, CheckCircle, MapPin, Home, Compass, Users, Inbox, User, Zap } from "lucide-react";

const BLUE = "#1877F2";

const categories = ["All", "Legal", "Health", "Finance", "Beauty", "Food", "Education", "Real Estate", "Immigration", "Tech", "Housing"];

const vendors = [
  { name: "Amira Law Office", role: "Immigration Lawyer", rating: 4.9, reviews: 31, online: true, color: "#7C3AED", tag: "Legal", verified: true, community: "Moroccan Diaspora" },
  { name: "Dr. Khalid Hassan", role: "Family Physician", rating: 4.8, reviews: 47, online: true, color: "#059669", tag: "Health", verified: true, community: "Maghrebi Canada" },
  { name: "globalys Catering", role: "Food & Events", rating: 4.7, reviews: 23, online: false, color: "#D97706", tag: "Food", verified: true, community: "Moroccan Diaspora" },
  { name: "Sarah Finance", role: "Financial Advisor", rating: 4.6, reviews: 18, online: false, color: "#E91E8C", tag: "Finance", verified: false, community: "North African CA" },
];

export function ExploreScreen() {
  return (
    <div className="flex flex-col h-screen bg-white font-['Inter'] overflow-hidden max-w-[420px] mx-auto" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* ── HEADER ── */}
      <div className="bg-white px-4 pt-10 pb-3 border-b border-gray-100">
        <h1 className="text-[22px] font-black text-gray-900 mb-3">Explore</h1>
        <div className="flex items-center gap-2">
          <div className="flex-1 bg-gray-100 rounded-2xl flex items-center gap-2 px-3 py-2.5">
            <Search className="w-4 h-4 text-gray-400" />
            <span className="text-[13px] text-gray-400 flex-1">Search professionals…</span>
            <Mic className="w-4 h-4 text-[#1877F2]" />
          </div>
          <button className="w-11 h-11 bg-[#1877F2] rounded-2xl flex items-center justify-center flex-shrink-0">
            <SlidersHorizontal className="w-5 h-5 text-white" />
          </button>
        </div>
      </div>

      {/* Category Filters */}
      <div className="flex gap-2 overflow-x-auto px-4 py-3 border-b border-gray-100 no-scrollbar">
        {categories.map((c, i) => (
          <button key={c} className={`flex-shrink-0 px-4 py-1.5 rounded-full text-[12px] font-semibold border ${i === 0 ? "bg-[#1877F2] text-white border-[#1877F2]" : "bg-white text-gray-700 border-gray-200"}`}>
            {c}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {/* TOP PICK Featured Card */}
        <div className="mx-4 mt-4 rounded-3xl overflow-hidden border border-gray-100 shadow-sm bg-white">
          <div className="relative h-28">
            <img src="https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=500&q=80" alt="Cover" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/20 to-black/60" />
            <div className="absolute top-3 left-3 bg-amber-400 rounded-full px-3 py-1 flex items-center gap-1">
              <Star className="w-3 h-3 text-white fill-white" />
              <span className="text-white text-[11px] font-black">TOP PICK</span>
            </div>
          </div>

          <div className="px-4 pb-4">
            <div className="flex items-end gap-3 -mt-6 mb-3">
              <div className="relative">
                <div className="w-14 h-14 rounded-2xl bg-violet-600 flex items-center justify-center border-3 border-white shadow-md">
                  <span className="text-white font-black text-xl">A</span>
                </div>
                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-[#1877F2] rounded-full flex items-center justify-center border-2 border-white">
                  <CheckCircle className="w-3 h-3 text-white fill-white" />
                </div>
              </div>
              <div className="flex-1 pt-7">
                <div className="font-black text-gray-900 text-[15px]">Amira Law Office</div>
                <div className="text-[11px] text-gray-500">Immigration Lawyer · Toronto, ON</div>
              </div>
              <button className="bg-[#1877F2] text-white text-[12px] font-bold px-4 py-2 rounded-xl">View</button>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1">
                {[1,2,3,4,5].map(i => <Star key={i} className="w-3 h-3 text-amber-400 fill-amber-400" />)}
                <span className="text-[12px] font-bold text-gray-800 ml-1">4.9</span>
              </div>
              <span className="text-[11px] text-gray-400">(31 reviews)</span>
              <div className="flex-1" />
              <span className="px-2.5 py-1 bg-violet-100 text-violet-700 text-[10px] font-bold rounded-full">Legal</span>
              <span className="px-2.5 py-1 bg-[#E8F0FE] text-[#1877F2] text-[10px] font-bold rounded-full">Moroccan Diaspora</span>
            </div>
          </div>
        </div>

        {/* Section Header */}
        <div className="flex items-center justify-between px-4 mt-5 mb-3">
          <div>
            <div className="text-[15px] font-black text-gray-900">Professionals near you</div>
            <div className="text-[11px] text-gray-400">Trusted by your communities</div>
          </div>
          <button className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-full">
            <SlidersHorizontal className="w-3 h-3 text-gray-600" />
            <span className="text-[11px] font-semibold text-gray-600">Filter</span>
          </button>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-2 gap-3 px-4 pb-28">
          {vendors.map((v) => (
            <div key={v.name} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-3">
                {v.online && (
                  <div className="flex items-center gap-1 mb-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-[10px] font-semibold text-green-600">Online now</span>
                  </div>
                )}
                <div className="relative mb-2">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-lg" style={{ background: v.color }}>
                    {v.name[0]}
                  </div>
                  {v.verified && (
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-[#1877F2] rounded-full flex items-center justify-center border-2 border-white">
                      <CheckCircle className="w-3 h-3 text-white fill-white" />
                    </div>
                  )}
                </div>
                <div className="text-[12px] font-black text-gray-900 leading-tight mb-0.5 truncate">{v.name}</div>
                <div className="text-[10px] text-gray-500 truncate mb-1.5">{v.role}</div>
                <div className="flex items-center gap-1 mb-2">
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                  <span className="text-[11px] font-bold text-gray-800">{v.rating}</span>
                  <span className="text-[10px] text-gray-400">({v.reviews})</span>
                </div>
                <div className="px-2 py-0.5 rounded-full text-[9px] font-bold inline-block" style={{ background: BLUE + "14", color: BLUE }}>{v.tag}</div>
              </div>
              <button className="w-full py-2.5 border-t border-gray-100 text-center text-[12px] font-bold text-[#1877F2]">View Profile</button>
            </div>
          ))}
        </div>

        {/* Discovery Banner */}
        <div className="mx-4 mb-28 -mt-20 bg-[#1877F2] rounded-3xl p-5 flex items-center gap-4">
          <div className="flex-1">
            <div className="text-white font-black text-[14px] mb-1">🔍 Try Discovery Mode</div>
            <div className="text-white/80 text-[11px] leading-relaxed">Browse professionals matched to your community profile</div>
          </div>
          <button className="bg-white text-[#1877F2] text-[12px] font-black px-4 py-2.5 rounded-2xl flex-shrink-0">Explore →</button>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="bg-white border-t border-gray-200 px-2 pb-6 pt-1 flex items-center justify-around absolute bottom-0 left-0 right-0">
        {[
          { icon: Home, label: "Home", active: false },
          { icon: Compass, label: "Explore", active: true },
          { icon: Users, label: "Community", active: false },
          { icon: Inbox, label: "Inbox", active: false },
          { icon: User, label: "Profile", active: false },
        ].map(({ icon: Icon, label, active }) => (
          <div key={label} className="flex flex-col items-center gap-0.5">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${active ? "bg-[#E8F0FE]" : ""}`}>
              <Icon className={`w-5 h-5 ${active ? "text-[#1877F2]" : "text-gray-500"}`} />
            </div>
            <span className={`text-[9px] font-semibold ${active ? "text-[#1877F2]" : "text-gray-500"}`}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
