export function Step1Country() {
  const countries = [
    'Somalia', 'Ethiopia', 'Nigeria', 'Haiti', 'Jamaica', 'Trinidad & Tobago',
    'Ghana', 'Kenya', 'DR Congo', 'Cameroon', 'Senegal', 'Eritrea',
    'India', 'Pakistan', 'Bangladesh', 'Philippines', 'Vietnam', 'China',
    'Mexico', 'Colombia', 'Venezuela', 'Brazil', 'Cuba', 'El Salvador',
  ];

  return (
    <div className="min-h-screen bg-[#FFFBF8] flex flex-col" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="px-5 pt-14 pb-2 flex items-center gap-3">
        <div className="w-9" />
        <div className="flex-1 flex items-center gap-2">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className={`flex-1 rounded-full ${i === 0 ? 'h-1.5 bg-[#F08C6A]' : 'h-1 bg-gray-200'}`} />
          ))}
        </div>
        <div className="w-9" />
      </div>

      <div className="flex-1 px-6 pt-4 overflow-auto">
        <div className="w-[52px] h-[52px] rounded-2xl bg-[#FEF3C7] flex items-center justify-center mb-4">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
        </div>
        <h1 className="text-[28px] font-bold text-gray-900 leading-[36px] mb-2">Where does your<br/>story begin?</h1>
        <p className="text-[15px] text-gray-500 leading-[22px] mb-5">Your country of origin helps us connect you with your community</p>

        <div className="flex items-center bg-white rounded-[14px] px-3.5 h-12 border border-gray-200 mb-4 gap-2.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <span className="text-[15px] text-gray-400">Search countries...</span>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {countries.map((country, i) => (
            <div
              key={country}
              className={`px-4 py-3 rounded-xl border-[1.5px] flex items-center gap-2 ${
                i === 2
                  ? 'border-[#F08C6A] bg-[#F08C6A08]'
                  : 'border-gray-200 bg-white'
              }`}
            >
              <span className={`text-sm font-medium ${i === 2 ? 'text-[#F08C6A] font-semibold' : 'text-gray-700'}`}>{country}</span>
              {i === 2 && (
                <div className="w-[22px] h-[22px] rounded-full bg-[#F08C6A] flex items-center justify-center">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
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
