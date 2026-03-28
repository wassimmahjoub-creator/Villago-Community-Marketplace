export function Step1Country() {
  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif', background: 'linear-gradient(180deg, #FFF7ED 0%, #FFFFFF 50%)' }}>
      <div className="px-6 pt-14 pb-1">
        <div className="flex gap-1.5">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`flex-1 h-[3px] rounded-full ${i === 0 ? 'bg-[#F08C6A]' : 'bg-gray-200'}`} />
          ))}
        </div>
        <p className="text-center text-[13px] font-medium text-gray-400 mt-2">Step 1 of 4</p>
      </div>

      <div className="flex-1 px-7 pt-3">
        <div className="w-[60px] h-[60px] rounded-[20px] flex items-center justify-center mb-5" style={{ background: 'linear-gradient(135deg, #FEF3C7, #FDE68A)' }}>
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
        </div>
        <h1 className="text-[30px] font-bold text-gray-900 leading-[38px] mb-2.5 tracking-tight">Where does your<br/>story begin?</h1>
        <p className="text-base text-gray-500 leading-6 mb-7">Knowing your roots helps us connect you with people who share your journey.</p>

        <button className="w-full flex items-center bg-[#F08C6A04] border-[1.5px] border-[#F08C6A60] rounded-2xl px-[18px] h-14 gap-3 shadow-sm">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F08C6A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
          <span className="flex-1 text-left text-base font-medium text-gray-900">Nigeria</span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>

        <div className="flex items-center gap-2 mt-4 px-1">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          <span className="text-[15px] font-medium text-[#22C55E]">Nigeria</span>
        </div>
      </div>

      <div className="px-7 pb-8">
        <button className="w-full bg-[#F08C6A] rounded-2xl py-[18px] text-center shadow-lg" style={{ boxShadow: '0 4px 12px rgba(240,140,106,0.25)' }}>
          <span className="text-[17px] font-semibold text-white">Continue</span>
        </button>
      </div>
    </div>
  );
}
