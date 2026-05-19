import './Header.css'

export default function Header() {
  return (
    <header className="header">
      <div className="header-brand">
        <LogoMark />
        <div className="brand-text">
          <span className="brand-name">
            Intelli<span className="brand-accent">Doc</span>
          </span>
          <span className="brand-tagline">AI Document Intelligence</span>
        </div>
      </div>
      <div className="header-badge">
        <span className="badge-dot" />
        Powered by IntelliDoc
      </div>
    </header>
  )
}

function LogoMark() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polygon
        points="4,2 26,2 34,10 34,34 4,34"
        fill="rgba(79,70,229,0.12)"
        stroke="#4F46E5"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <line x1="9"  y1="15" x2="26" y2="15" stroke="#4F46E5" strokeWidth="1.8" strokeLinecap="round"/>
      <line x1="9"  y1="21" x2="22" y2="21" stroke="#4F46E5" strokeWidth="1.8" strokeLinecap="round" opacity="0.55"/>
      <line x1="9"  y1="27" x2="24" y2="27" stroke="#4F46E5" strokeWidth="1.8" strokeLinecap="round" opacity="0.3"/>
      <circle cx="31" cy="7" r="4.5" fill="#6EE7B7"/>
      <line x1="28.5" y1="9.5" x2="26" y2="15" stroke="#6EE7B7" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  )
}