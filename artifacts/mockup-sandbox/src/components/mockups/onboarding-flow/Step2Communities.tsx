export function Step2Communities() {
  const groups = [
    { label: 'Identity', icon: '♡', color: '#A855F7', bg: '#F3E8FF', count: 4, expanded: true, items: [
      { name: 'LGBTQ+', selected: true }, { name: 'LGBTQ+ People of Color', selected: false },
      { name: 'Trans & Non-binary', selected: false }, { name: 'Mixed Heritage', selected: true },
    ]},
    { label: 'Indigenous', icon: '⊹', color: '#65A30D', bg: '#ECFCCB', count: 4, expanded: false, items: [] },
    { label: 'Migration Status', icon: '⛨', color: '#0EA5E9', bg: '#E0F2FE', count: 5, expanded: false, items: [] },
    { label: 'Diaspora', icon: '◎', color: '#F59E0B', bg: '#FEF3C7', count: 14, expanded: true, items: [
      { name: 'Black Community', selected: true }, { name: 'Afro-Caribbean', selected: false },
      { name: 'Latinx / Latino', selected: false }, { name: 'South Asian', selected: false },
      { name: 'East Asian', selected: false }, { name: 'Arab Diaspora', selected: false },
    ]},
    { label: 'Religion & Culture', icon: '☆', color: '#8B5CF6', bg: '#F5F3FF', count: 5, expanded: false, items: [] },
    { label: 'Life Stage', icon: '⊕', color: '#F97316', bg: '#FFF7ED', count: 3, expanded: false, items: [] },
    { label: 'Accessibility', icon: '♤', color: '#EC4899', bg: '#FCE7F3', count: 3, expanded: false, items: [] },
  ];

  return (
    <div className="min-h-screen bg-[#FFFBF8] flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="px-5 pt-14 pb-2 flex items-center gap-3">
        <div className="w-9 h-9 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        </div>
        <div className="flex-1 flex items-center gap-2">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`flex-1 rounded-full ${i <= 1 ? (i === 1 ? 'h-1.5 bg-[#F08C6A]' : 'h-1 bg-[#F08C6A]') : 'h-1 bg-gray-200'}`} />
          ))}
        </div>
        <div className="w-9" />
      </div>

      <div className="flex-1 px-6 pt-4 overflow-auto">
        <div className="w-[52px] h-[52px] rounded-2xl bg-[#F3E8FF] flex items-center justify-center mb-4">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#A855F7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </div>
        <h1 className="text-[28px] font-bold text-gray-900 leading-[36px] mb-2">Find your people</h1>
        <p className="text-[15px] text-gray-500 leading-[22px] mb-3">Select the communities you identify with. Tap a group to explore.</p>

        <div className="flex items-center justify-between mb-3">
          <span className="text-[13px] font-semibold text-[#F08C6A]">3 selected</span>
          <span className="text-[13px] font-medium text-gray-400">Clear all</span>
        </div>

        <div className="space-y-2.5">
          {groups.map(g => (
            <div key={g.label} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <div className="flex items-center p-3.5 gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: g.bg }}>
                  <span style={{ color: g.color, fontSize: 18 }}>{g.icon}</span>
                </div>
                <div className="flex-1">
                  <div className="text-[15px] font-semibold text-gray-900">{g.label}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {g.count} communities{g.items.filter(i => i.selected).length > 0 ? ` · ${g.items.filter(i => i.selected).length} joined` : ''}
                  </div>
                </div>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {g.expanded ? <><path d="m18 15-6-6-6 6"/></> : <><path d="m6 9 6 6 6-6"/></>}
                </svg>
              </div>
              {g.expanded && g.items.length > 0 && (
                <div className="flex flex-wrap gap-2 px-3.5 pb-3.5">
                  {g.items.map(item => (
                    <div
                      key={item.name}
                      className={`px-3.5 py-2 rounded-full border flex items-center gap-1.5 ${
                        item.selected
                          ? `border-opacity-40 bg-opacity-15`
                          : 'border-gray-200 bg-gray-50'
                      }`}
                      style={item.selected ? { backgroundColor: g.color + '15', borderColor: g.color + '40' } : {}}
                    >
                      <span className={`text-[13px] font-medium ${item.selected ? 'font-semibold' : 'text-gray-500'}`} style={item.selected ? { color: g.color } : {}}>
                        {item.name}
                      </span>
                      {item.selected && (
                        <div className="w-4 h-4 rounded-full flex items-center justify-center" style={{ backgroundColor: g.color }}>
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-3 bg-[#FFFBF8]">
        <button className="w-full bg-[#F08C6A] rounded-2xl py-[18px] flex items-center justify-center gap-2">
          <span className="text-[17px] font-semibold text-white">Continue</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  );
}
