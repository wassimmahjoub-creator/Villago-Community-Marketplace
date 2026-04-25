import { MapPin, Calendar, Users, Search, SlidersHorizontal, ChevronRight, Star, Clock, Home, Compass, Users as UsersIcon, Inbox, User, Ticket, Heart, Share2, CheckCircle } from "lucide-react";

const BLUE = "#1877F2";
const BG = "#F0F2F5";

const tabs = ["For You", "Going", "Near You", "Hosting"];

const events = [
  {
    id: 1,
    title: "Afro-Caribbean Hair & Beauty Expo",
    image: "https://images.unsplash.com/photo-1489392191049-fc10c97e64b9?w=500&q=80",
    date: "SAT, MAY 3",
    time: "10:00 AM – 6:00 PM",
    location: "Metro Toronto Convention Centre",
    price: "$20",
    priceLabel: "Early Bird",
    going: 47,
    spots: 23,
    community: "Caribbean Diaspora",
    communityColor: "#E91E8C",
    isFeatured: true,
    isGoing: false,
    organizer: "Beauty Expo Canada",
    organizerColor: "#E91E8C",
  },
  {
    id: 2,
    title: "Maghrebi Developer & Tech Meetup",
    image: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=500&q=80",
    date: "SUN, JUN 15",
    time: "2:00 PM – 7:00 PM",
    location: "Montreal Community Hall",
    price: "Free",
    going: 18,
    community: "Moroccan Diaspora",
    communityColor: "#1877F2",
    isFeatured: false,
    isGoing: true,
    organizer: "Maghrebi Devs",
    organizerColor: "#1877F2",
  },
  {
    id: 3,
    title: "Eid Al-Adha Community Celebration",
    image: "https://images.unsplash.com/photo-1564769562751-1f9e55c8bd07?w=500&q=80",
    date: "FRI, JUN 6",
    time: "12:00 PM – 10:00 PM",
    location: "North York, Toronto",
    price: "Free",
    going: 134,
    community: "Moroccan Diaspora",
    communityColor: "#059669",
    isFeatured: false,
    isGoing: false,
    organizer: "Muslim Community Center",
    organizerColor: "#059669",
  },
];

export function EventsScreen() {
  return (
    <div className="flex flex-col h-screen bg-[#F0F2F5] font-['Inter'] overflow-hidden max-w-[420px] mx-auto" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* ── HEADER ── */}
      <div className="bg-white px-4 pt-10 pb-3 shadow-sm z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-[22px] font-black text-gray-900">Events</h1>
          <div className="flex gap-2">
            <button className="w-9 h-9 bg-[#F0F2F5] rounded-full flex items-center justify-center">
              <Search className="w-4 h-4 text-gray-600" />
            </button>
            <button className="w-9 h-9 bg-[#F0F2F5] rounded-full flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Tab pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((t, i) => (
            <button key={t} className={`flex-shrink-0 px-4 py-1.5 rounded-full text-[12px] font-bold border transition-all ${i === 0 ? "bg-[#1877F2] text-white border-[#1877F2]" : "bg-white text-gray-600 border-gray-200"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* ── FEED ── */}
      <div className="flex-1 overflow-y-auto pb-24">
        {/* Featured Hero Event */}
        <div className="bg-white mt-2 shadow-sm">
          <div className="relative">
            <img src={events[0].image} alt="" className="w-full h-52 object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

            {/* Community Badge */}
            <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/40 backdrop-blur-sm rounded-full px-3 py-1.5">
              <div className="w-5 h-5 rounded-full" style={{ background: events[0].communityColor }} />
              <span className="text-white text-[11px] font-semibold">{events[0].community}</span>
            </div>

            {/* Bookmark */}
            <button className="absolute top-3 right-3 w-9 h-9 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center">
              <Heart className="w-4 h-4 text-white" />
            </button>

            {/* Date chip on image */}
            <div className="absolute top-3 right-3 mt-11 bg-white rounded-xl px-2.5 py-1 flex items-center gap-1.5 right-3">
              <div className="text-center">
                <div className="text-[9px] font-black text-[#1877F2] uppercase leading-none">MAY</div>
                <div className="text-[18px] font-black text-[#1877F2] leading-none">3</div>
              </div>
            </div>

            {/* Bottom overlay content */}
            <div className="absolute bottom-3 left-3 right-3">
              <div className="text-white font-black text-[18px] leading-snug mb-1">{events[0].title}</div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <Clock className="w-3 h-3 text-white/80" />
                  <span className="text-white/80 text-[11px]">{events[0].time}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Event Info */}
          <div className="px-4 pt-3 pb-2">
            <div className="flex items-start gap-3 mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-1.5 mb-1">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  <span className="text-[12px] text-gray-600">{events[0].location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-1.5">
                    {["#E91E8C","#1877F2","#059669","#D97706"].map((c, i) => (
                      <div key={i} className="w-5 h-5 rounded-full border-2 border-white" style={{ background: c }} />
                    ))}
                  </div>
                  <span className="text-[12px] text-gray-600">{events[0].going} going · {events[0].spots} spots left</span>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-[18px] font-black text-gray-900">{events[0].price}</div>
                {events[0].priceLabel && <div className="text-[10px] text-green-600 font-semibold">{events[0].priceLabel}</div>}
              </div>
            </div>

            {/* Organizer */}
            <div className="flex items-center gap-2 mb-3 py-2 border-y border-gray-100">
              <div className="w-7 h-7 rounded-full" style={{ background: events[0].organizerColor }} />
              <div>
                <span className="text-[11px] text-gray-500">Hosted by </span>
                <span className="text-[11px] font-bold text-gray-900">{events[0].organizer}</span>
              </div>
              <div className="flex-1" />
              <button className="text-[12px] font-bold text-[#1877F2]">Follow</button>
            </div>

            <button className="w-full bg-[#1877F2] text-white font-bold text-[14px] py-3 rounded-2xl mb-2">
              🎫 Get Tickets — {events[0].price}
            </button>
          </div>

          <div className="border-t border-gray-100 flex px-4 py-1.5 gap-1">
            {["Interested", "Share"].map(l => (
              <button key={l} className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg hover:bg-gray-50">
                {l === "Interested" ? <Star className="w-4 h-4 text-gray-500" /> : <Share2 className="w-4 h-4 text-gray-500" />}
                <span className="text-[12px] font-semibold text-gray-500">{l}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Other Events */}
        <div className="px-4 mt-4 mb-2">
          <div className="text-[15px] font-black text-gray-900">More Events Near You</div>
        </div>

        {events.slice(1).map((ev) => (
          <div key={ev.id} className="bg-white mx-0 mb-2 shadow-sm">
            <div className="flex gap-3 p-4">
              <div className="relative flex-shrink-0">
                <img src={ev.image} alt="" className="w-20 h-20 rounded-2xl object-cover" />
                <div className="absolute -bottom-1 -right-1 bg-white rounded-lg px-1.5 py-0.5 border border-gray-100">
                  <div className="text-[8px] font-black text-[#1877F2] uppercase leading-none">{ev.date.split(",")[1]?.split(" ")[1]}</div>
                  <div className="text-[13px] font-black text-[#1877F2] leading-none">{ev.date.split(",")[1]?.split(" ")[2]}</div>
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="text-[13px] font-bold text-gray-900 leading-tight">{ev.title}</div>
                  <button className="flex-shrink-0 mt-0.5">
                    <Heart className="w-4 h-4 text-gray-400" />
                  </button>
                </div>

                <div className="flex items-center gap-1 mb-1">
                  <MapPin className="w-3 h-3 text-gray-400" />
                  <span className="text-[11px] text-gray-500 truncate">{ev.location}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[11px] font-bold ${ev.price === "Free" ? "text-green-600" : "text-gray-900"}`}>{ev.price}</span>
                    <span className="text-[10px] text-gray-400">· {ev.going} going</span>
                    {ev.isGoing && (
                      <span className="flex items-center gap-0.5 bg-green-50 text-green-700 text-[9px] font-bold px-2 py-0.5 rounded-full">
                        <CheckCircle className="w-2.5 h-2.5" />
                        Going
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-2 px-4 pb-3">
              <button className={`flex-1 py-2 rounded-xl text-[12px] font-bold ${ev.isGoing ? "bg-green-50 text-green-700 border border-green-200" : "bg-[#1877F2] text-white"}`}>
                {ev.isGoing ? "✓ Going" : "Get Tickets"}
              </button>
              <button className="px-3 py-2 bg-gray-100 rounded-xl">
                <Share2 className="w-4 h-4 text-gray-600" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Tab Bar */}
      <div className="bg-white border-t border-gray-200 px-2 pb-6 pt-1 flex items-center justify-around absolute bottom-0 left-0 right-0">
        {[
          { icon: Home, label: "Home", active: false },
          { icon: Compass, label: "Explore", active: false },
          { icon: UsersIcon, label: "Community", active: false },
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
