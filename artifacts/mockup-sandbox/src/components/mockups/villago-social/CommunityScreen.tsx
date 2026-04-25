import { Plus, ThumbsUp, MessageCircle, Bookmark, CheckCircle, Home, Compass, Users, Inbox, User, Search, Sparkles, Image as ImageIcon } from "lucide-react";

const BLUE = "#1877F2";
const BG = "#F0F2F5";

const categories = ["All", "Legal", "Health", "Finance", "Food", "Education", "Housing", "Immigration", "Business", "Tech", "Other"];
const catColors: Record<string, string> = {
  Legal: "#7C3AED", Health: "#059669", Finance: "#D97706", Immigration: "#4F46E5",
  Business: "#BE185D", Housing: "#0891B2", Tech: "#0F766E", Food: "#EA580C", Education: "#2563EB", Other: "#6B7280",
};

const questions = [
  {
    id: 1, author: "Amira B.", initial: "A", color: "#1877F2", community: "Moroccan Diaspora", time: "2h ago",
    category: "Immigration", catColor: "#4F46E5",
    title: "What documents do I need for a Canadian study permit renewal?",
    desc: "My current permit expires in 3 months and I'm unsure about the new requirements introduced this year. Anyone recently renewed?",
    upvotes: 12, replies: 5, solved: true, bookmarked: false, helpful: true, reputation: 87,
  },
  {
    id: 2, author: "Khalid M.", initial: "K", color: "#059669", community: "Maghrebi Montreal", time: "4h ago",
    category: "Legal", catColor: "#7C3AED",
    title: "Best immigration lawyer in Montreal who speaks Arabic?",
    desc: "Looking for a bilingual lawyer (Arabic + French) for a spousal sponsorship case. Preferably someone from the community.",
    upvotes: 8, replies: 3, solved: false, bookmarked: true, helpful: false, reputation: 34,
    hasImage: true,
  },
  {
    id: 3, author: "Anonymous", initial: "?", color: "#6B7280", community: "All Communities", time: "1d ago",
    category: "Health", catColor: "#059669",
    title: "Is OHIP sufficient for visiting family from Morocco or do I need travel insurance?",
    desc: "Planning to have my parents visit from Morocco for 2 months. What health coverage is recommended?",
    upvotes: 6, replies: 7, solved: false, bookmarked: false, helpful: false, reputation: 12,
  },
];

export function CommunityScreen() {
  return (
    <div className="flex flex-col h-screen bg-[#F0F2F5] font-['Inter'] overflow-hidden max-w-[420px] mx-auto" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* ── HEADER ── */}
      <div className="bg-white px-4 pt-10 pb-2 shadow-sm z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-[22px] font-black text-gray-900">Community</h1>
          <button className="bg-[#1877F2] text-white flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-bold shadow-sm">
            <Plus className="w-4 h-4" />
            Ask
          </button>
        </div>
        {/* Sort tabs */}
        <div className="flex gap-2">
          {["Recent", "Most Upvoted", "Unanswered"].map((s, i) => (
            <button key={s} className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-all ${i === 0 ? "bg-[#1877F2] text-white" : "bg-gray-100 text-gray-600"}`}>{s}</button>
          ))}
        </div>
      </div>

      {/* Category Filters */}
      <div className="bg-white flex gap-2 overflow-x-auto px-4 py-2.5 border-b border-gray-100 no-scrollbar">
        {categories.map((c, i) => (
          <button key={c} className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-bold border ${i === 0 ? "bg-[#1877F2] text-white border-[#1877F2]" : "bg-white text-gray-600 border-gray-200"}`}>{c}</button>
        ))}
      </div>

      {/* Questions Feed */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pt-2 pb-28">
        {questions.map((q) => (
          <div key={q.id} className="bg-white shadow-sm">
            {/* Card Header */}
            <div className="flex items-start gap-2.5 px-4 pt-3 pb-2">
              <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0" style={{ background: q.color }}>
                {q.initial}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[13px] font-bold text-gray-900">{q.author}</span>
                  {q.helpful && (
                    <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 text-[9px] font-bold rounded-full">Helpful</span>
                  )}
                  {q.reputation > 50 && (
                    <span className="text-[10px] text-[#1877F2] font-semibold">· Rep {q.reputation}</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-[#1877F2] font-semibold">{q.community}</span>
                  <span className="text-[10px] text-gray-400">· {q.time}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {q.solved && <CheckCircle className="w-4 h-4 text-green-500 fill-green-500" />}
                <Bookmark className={`w-4 h-4 ${q.bookmarked ? "text-[#1877F2] fill-[#1877F2]" : "text-gray-400"}`} />
              </div>
            </div>

            {/* Category Chip */}
            <div className="px-4 mb-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold" style={{ background: q.catColor + "15", color: q.catColor }}>
                <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: q.catColor }} />
                {q.category}
              </span>
            </div>

            {/* Title & Description */}
            <div className="px-4 mb-2">
              <div className="text-[14px] font-bold text-gray-900 leading-snug mb-1">{q.title}</div>
              <div className="text-[12px] text-gray-500 leading-relaxed line-clamp-2">{q.desc}</div>
            </div>

            {/* Image placeholder */}
            {q.hasImage && (
              <div className="mx-4 mb-2 h-28 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl flex items-center justify-center">
                <div className="text-center">
                  <ImageIcon className="w-8 h-8 text-gray-300 mx-auto mb-1" />
                  <span className="text-[10px] text-gray-400">Document attached</span>
                </div>
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex items-center gap-3 px-4 py-2.5 border-t border-gray-50">
              <button className={`flex items-center gap-1.5 ${q.upvotes > 10 ? "text-[#1877F2]" : "text-gray-500"}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center ${q.upvotes > 10 ? "bg-[#E8F0FE]" : "bg-gray-100"}`}>
                  <ThumbsUp className="w-3.5 h-3.5" />
                </div>
                <span className="text-[12px] font-semibold">{q.upvotes}</span>
              </button>
              <button className="flex items-center gap-1 text-gray-500">
                <MessageCircle className="w-4 h-4" />
                <span className="text-[12px] text-gray-500">{q.replies} {q.replies === 1 ? "reply" : "replies"}</span>
              </button>
              <div className="flex-1" />
              <button className="bg-[#E8F0FE] text-[#1877F2] text-[12px] font-bold px-4 py-1.5 rounded-full">Answer</button>
            </div>
          </div>
        ))}

        {/* AI Suggestion Banner */}
        <div className="mx-0 bg-white shadow-sm px-4 py-3">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-4 h-4 text-[#1877F2]" />
            <span className="text-[12px] font-bold text-gray-900">VillaGo AI can help</span>
          </div>
          <div className="text-[11px] text-gray-500">Get instant answers before posting — try asking VillaGo AI first</div>
          <button className="mt-2 flex items-center gap-1.5 bg-[#1877F2] text-white text-[11px] font-bold px-3 py-1.5 rounded-full">
            <Sparkles className="w-3 h-3" />
            Ask AI
          </button>
        </div>
      </div>

      {/* FAB */}
      <div className="absolute bottom-20 right-4">
        <button className="w-14 h-14 bg-[#1877F2] rounded-full flex items-center justify-center shadow-xl">
          <Plus className="w-7 h-7 text-white" />
        </button>
      </div>

      {/* Tab Bar */}
      <div className="bg-white border-t border-gray-200 px-2 pb-6 pt-1 flex items-center justify-around absolute bottom-0 left-0 right-0">
        {[
          { icon: Home, label: "Home", active: false },
          { icon: Compass, label: "Explore", active: false },
          { icon: Users, label: "Community", active: true },
          { icon: Inbox, label: "Inbox", active: false, badge: 3 },
          { icon: User, label: "Profile", active: false },
        ].map(({ icon: Icon, label, active, badge }) => (
          <div key={label} className="flex flex-col items-center gap-0.5 relative">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${active ? "bg-[#E8F0FE]" : ""}`}>
              <Icon className={`w-5 h-5 ${active ? "text-[#1877F2]" : "text-gray-500"}`} />
              {badge && (
                <div className="absolute -top-0.5 right-0 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center border-2 border-white">
                  <span className="text-white text-[8px] font-bold">{badge}</span>
                </div>
              )}
            </div>
            <span className={`text-[9px] font-semibold ${active ? "text-[#1877F2]" : "text-gray-500"}`}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
