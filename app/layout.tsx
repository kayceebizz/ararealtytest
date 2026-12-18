import './globals.css'
import Link from 'next/link'
export const metadata = { title: 'ARA Realty | Property in Gurgaon', description: 'Residential and commercial property to buy or rent in Gurgaon societies.' }
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Hanken+Grotesk:wght@400;600&display=swap" /></head>
    <body><header><div className="wrap hd">
      <Link href="/" className="logo" aria-label="ARA Realty home"><svg viewBox="0 0 64 40" fill="none" stroke="#c9a35a" strokeWidth="3"><path d="M3 37 20 3l17 34M11 27h18M44 37V4h10a8.5 8.5 0 0 1 0 17H44M53 21l9 16" /></svg>ARA Realty</Link>
      <nav className="nav"><Link href="/">Home</Link><Link href="/search?purpose=sale">Buy</Link><Link href="/search?purpose=rent">Rent</Link><Link href="/#societies">Societies</Link><a href="#contact">Contact</a></nav>
      <small>+91 86195 77564 · amar@ararealty.com</small></div></header>
      {children}
      <footer id="contact"><div className="wrap"><b style={{ color: '#efe8da' }}>ARA Realty</b>, Gurgaon, Haryana<br />
        <a href="tel:+918619577564">+91 86195 77564</a> · <a href="mailto:amar@ararealty.com">amar@ararealty.com</a></div></footer></body></html>
}
