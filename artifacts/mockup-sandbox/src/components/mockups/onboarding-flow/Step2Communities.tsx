export function Step2Communities() {
  const groups = [
    { label: 'Identity', color: '#A855F7', selected: 2, expanded: true, items: [
      { name: 'LGBTQ+', sel: true }, { name: 'LGBTQ+ People of Color', sel: false },
      { name: 'Trans & Non-binary', sel: false }, { name: 'Mixed Heritage', sel: true },
    ]},
    { label: 'Indigenous', color: '#65A30D', selected: 0, expanded: false, items: [] },
    { label: 'Migration Status', color: '#0EA5E9', selected: 0, expanded: false, items: [] },
    { label: 'Diaspora', color: '#F59E0B', selected: 1, expanded: true, items: [
      { name: 'Black Community', sel: true }, { name: 'Afro-Caribbean', sel: false },
      { name: 'Latinx / Latino', sel: false }, { name: 'South Asian', sel: false },
      { name: 'Arab Diaspora', sel: false }, { name: '2nd Generation', sel: false },
    ]},
    { label: 'Religion & Culture', color: '#8B5CF6', selected: 0, expanded: false, items: [] },
    { label: 'Life Stage', color: '#F97316', selected: 0, expanded: false, items: [] },
    { label: 'Accessibility', color: '#EC4899', selected: 0, expanded: false, items: [] },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif', background: 'linear-gradient(180deg, #FAF5FF 0%, #FFFFFF 40%)' }}>
      <div className="px-6 pt-14 pb-1 flex items-center gap-2">
        <div className="w-9 h-9 flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
        </div>
        <div className="flex-1 flex gap-1.5">
          {[0, 1, 2].map(i => (
            <div key={i} className={`flex-1 h-[3px] rounded-full ${i <= 1 ? 'bg-[#F08C6A]' : 'bg-gray-200'}`} />
          ))}
        </div>
        <div className="w-9" />
      </div>
      <p className="text-center text-[13px] font-medium text-gray-400 mt-1 mb-2">Step 2 of 3</p>

      <div className="flex-1 px-6 overflow-auto">
        <div className="w-[56px] h-[56px] rounded-[18px] flex items-center justify-center mb-4" style={{ background: 'linear-gradient(135deg, #F3E8FF, #E9D5FF)' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </div>
        <h1 className="text-[28px] font-bold text-gray-900 leading-[36px] mb-2 tracking-tight">Find your people</h1>
        <p className="text-[15px] text-gray-500 leading-[22px] mb-4">Select the communities you identify with. These help us personalize your experience.</p>

        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-[#F08C6A]">3 selected</span>
          <span className="text-sm font-medium text-gray-400">Clear</span>
        </div>

        <div className="space-y-2">
          {groups.map(g => (
            <div key={g.label} className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
              <div className="flex items-center px-4 py-3.5 gap-3">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                <div className="flex-1 flex items-center gap-2">
                  <span className="text-[15px] font-semibold text-gray-900">{g.label}</span>
                  {g.selected > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md text-xs font-semibold" style={{ backgroundColor: g.color + '18', color: g.color }}>{g.selected}</span>
                  )}
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {g.expanded ? <path d="m18 15-6-6-6 6"/> : <path d="m6 9 6 6 6-6"/>}
                </svg>
              </div>
              {g.expanded && g.items.length > 0 && (
                <div className="flex flex-wrap gap-2 px-4 pb-3.5">
                  {g.items.map(item => (
                    <div
                      key={item.name}
                      className="px-3.5 py-2 rounded-3xl border flex items-center gap-1.5"
                      style={item.sel ? { backgroundColor: g.color + '12', borderColor: g.color } : { borderColor: '#E5E7EB', backgroundColor: '#F9FAFB' }}
                    >
                      <span className="text-[13px] font-medium" style={{ color: item.sel ? g.color : '#6B7280', fontWeight: item.sel ? 600 : 500 }}>{item.name}</span>
                      {item.sel && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={g.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-3">
        <button className="w-full bg-[#F08C6A] rounded-2xl py-4 flex items-center justify-center gap-2">
          <span className="text-base font-semibold text-white">Continue</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
        </button>
      </div>
    </div>
  );
}
