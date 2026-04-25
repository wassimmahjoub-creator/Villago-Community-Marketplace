import { MessageSquare, Phone, Star, CheckCircle, MapPin, ChevronRight, Share2, Heart, Globe, Shield, Users, ArrowLeft, Bookmark, Image as ImageIcon, ThumbsUp, Award } from "lucide-react";

const BLUE = "#1877F2";

const reviews = [
  { name: "Amira B.", color: "#1877F2", rating: 5, text: "Absolutely amazing food! The couscous was just like home. Ordered for our wedding and everyone was blown away. Highly recommend globalys for any Moroccan event!", time: "2 weeks ago" },
  { name: "Khalid M.", color: "#059669", rating: 5, text: "Best Moroccan caterer in Toronto. They were professional, punctual, and the halal certification gave us peace of mind. Will book again for Ramadan iftar.", time: "1 month ago" },
];

export function VendorProfile() {
  return (
    <div className="flex flex-col h-screen bg-[#F0F2F5] font-['Inter'] overflow-hidden max-w-[420px] mx-auto" style={{ fontFamily: "'Inter', sans-serif" }}>
      <div className="flex-1 overflow-y-auto pb-8">
        {/* Cover + Header Nav */}
        <div className="relative h-44">
          <img src="https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=80" alt="Cover" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <div className="absolute top-0 left-0 right-0 px-4 flex items-center justify-between pt-10">
            <button className="w-9 h-9 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center">
              <ArrowLeft className="w-5 h-5 text-white" />
            </button>
            <div className="flex gap-2">
              <button className="w-9 h-9 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center">
                <Share2 className="w-4 h-4 text-white" />
              </button>
              <button className="w-9 h-9 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center">
                <Bookmark className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
          {/* PRO Badge */}
          <div className="absolute top-12 right-4 bg-amber-400 rounded-full px-3 py-1 flex items-center gap-1">
            <Award className="w-3 h-3 text-white" />
            <span className="text-white text-[10px] font-black">PRO VENDOR</span>
          </div>
        </div>

        {/* Business Info Block */}
        <div className="bg-white px-4 pb-4">
          {/* Logo */}
          <div className="flex items-end gap-4 -mt-10 mb-3">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-amber-500 border-4 border-white flex items-center justify-center shadow-lg">
                <span className="text-white font-black text-3xl">G</span>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-[#1877F2] rounded-full flex items-center justify-center border-2 border-white">
                <CheckCircle className="w-4 h-4 text-white fill-white" />
              </div>
            </div>
            <div className="flex-1 pb-1">
              <div className="flex flex-wrap gap-1.5 mb-1">
                <span className="px-2 py-0.5 bg-[#E8F0FE] text-[#1877F2] text-[10px] font-bold rounded-full">Moroccan Diaspora</span>
                <span className="px-2 py-0.5 bg-violet-100 text-violet-700 text-[10px] font-bold rounded-full">North African CA</span>
              </div>
            </div>
          </div>

          <div className="text-[20px] font-black text-gray-900 leading-tight mb-0.5">globalys Catering & Events</div>
          <div className="text-[13px] text-gray-500 mb-2">Food & Catering · Event Planning · Toronto, ON</div>

          {/* Rating */}
          <div className="flex items-center gap-2 mb-3">
            <div className="flex items-center gap-0.5">
              {[1,2,3,4].map(i => <Star key={i} className="w-4 h-4 text-amber-400 fill-amber-400" />)}
              <Star className="w-4 h-4 text-amber-400 fill-amber-200" />
            </div>
            <span className="text-[14px] font-black text-gray-800">4.8</span>
            <span className="text-[12px] text-gray-500">(23 reviews)</span>
            <span className="text-[12px] text-green-600 font-semibold">· Open now</span>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 mb-3">
            <button className="flex-1 bg-[#1877F2] text-white flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[13px]">
              <MessageSquare className="w-4 h-4" />
              Message
            </button>
            <button className="flex-1 bg-gray-100 text-gray-700 flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-[13px]">
              <Phone className="w-4 h-4" />
              Call
            </button>
            <button className="w-11 h-11 bg-green-500 rounded-xl flex items-center justify-center">
              <Globe className="w-5 h-5 text-white" />
            </button>
            <button className="w-11 h-11 border border-gray-200 rounded-xl flex items-center justify-center">
              <Heart className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Community Confirmation */}
          <div className="bg-green-50 border border-green-200 rounded-2xl px-4 py-3 flex items-center gap-3">
            <Shield className="w-5 h-5 text-green-600 flex-shrink-0" />
            <div>
              <div className="text-[12px] font-bold text-green-800">Community Verified</div>
              <div className="text-[11px] text-green-700">Confirmed by 15 Moroccan Diaspora members</div>
            </div>
          </div>
        </div>

        {/* Special Offer Banner */}
        <div className="mx-4 mt-2 bg-gradient-to-r from-amber-400 to-orange-400 rounded-2xl p-4 flex items-center gap-3">
          <div className="flex-1">
            <div className="text-white font-black text-[14px]">🎉 20% Off First Order</div>
            <div className="text-white/90 text-[11px]">Use code WELCOME20 — valid until end of month</div>
          </div>
          <button className="bg-white text-amber-600 text-[11px] font-black px-3 py-2 rounded-xl">Claim</button>
        </div>

        {/* About */}
        <div className="bg-white mt-2 px-4 py-4">
          <div className="text-[15px] font-black text-gray-900 mb-2">About</div>
          <div className="text-[13px] text-gray-600 leading-relaxed">Family-owned Moroccan catering business serving the Toronto diaspora since 2018. We specialize in authentic halal Moroccan cuisine for weddings, corporate events, and private gatherings. All dishes made fresh with imported spices.</div>
          <div className="flex items-center gap-1 mt-2">
            <MapPin className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-[12px] text-gray-500">Toronto, ON · Serves GTA & Montreal</span>
          </div>
        </div>

        {/* Services */}
        <div className="bg-white mt-2 px-4 py-4">
          <div className="text-[15px] font-black text-gray-900 mb-3">Services</div>
          <div className="flex flex-wrap gap-2">
            {["🫕 Moroccan Tagines", "🍚 Couscous Platters", "🥐 Pastilla", "💍 Wedding Catering", "🏢 Corporate Events", "👨‍🍳 Private Chef", "🌙 Iftar Catering", "🎊 Event Planning"].map(s => (
              <span key={s} className="px-3 py-1.5 bg-gray-100 text-gray-700 text-[11px] font-medium rounded-full">{s}</span>
            ))}
          </div>
        </div>

        {/* Languages */}
        <div className="bg-white mt-2 px-4 py-4">
          <div className="text-[15px] font-black text-gray-900 mb-2">Languages Spoken</div>
          <div className="flex gap-2 flex-wrap">
            {["🇲🇦 Arabic (Darija)", "🇫🇷 French", "🇬🇧 English"].map(l => (
              <span key={l} className="px-3 py-1.5 bg-[#E8F0FE] text-[#1877F2] text-[12px] font-semibold rounded-full">{l}</span>
            ))}
          </div>
        </div>

        {/* Reviews */}
        <div className="bg-white mt-2 px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-[15px] font-black text-gray-900">Reviews</div>
            <button className="text-[12px] font-semibold text-[#1877F2]">See all 23</button>
          </div>
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.name} className="border-b border-gray-50 pb-4 last:border-0">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm" style={{ background: r.color }}>{r.name[0]}</div>
                  <div>
                    <div className="text-[12px] font-bold text-gray-900">{r.name}</div>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="w-3 h-3 text-amber-400 fill-amber-400" />)}
                      <span className="text-[10px] text-gray-400 ml-1">{r.time}</span>
                    </div>
                  </div>
                </div>
                <div className="text-[12px] text-gray-600 leading-relaxed">{r.text}</div>
                <div className="flex items-center gap-1 mt-1.5">
                  <ThumbsUp className="w-3 h-3 text-gray-400" />
                  <span className="text-[11px] text-gray-400">Helpful</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Gallery */}
        <div className="bg-white mt-2 px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-[15px] font-black text-gray-900">Gallery</div>
            <button className="text-[12px] font-semibold text-[#1877F2]">View all</button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=200&q=80",
              "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?w=200&q=80",
              "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=200&q=80",
              "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=200&q=80",
              "https://images.unsplash.com/photo-1482049016688-2d3e1b311543?w=200&q=80",
              "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=200&q=80",
            ].map((url, i) => (
              <div key={i} className={`rounded-xl overflow-hidden ${i === 5 ? "relative" : ""}`}>
                <img src={url} alt="" className="w-full h-20 object-cover" />
                {i === 5 && (
                  <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-xl">
                    <span className="text-white font-black text-[14px]">+12</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
