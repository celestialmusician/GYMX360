/** The logo ring, turning. Shown only while a screen's code downloads. */
export const PageLoader = ({ inline }) => (
  <div className={`loader ${inline ? 'loader-inline' : ''}`} role="status">
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <defs><linearGradient id="ld" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a5d42f" /><stop offset="1" stopColor="#0b57d9" /></linearGradient></defs>
      <circle cx="30" cy="30" r="24" fill="none" stroke="url(#ld)" strokeWidth="6" strokeLinecap="round" strokeDasharray="110 60" />
    </svg>
    <span className="sr-only">Loading</span>
  </div>
);
