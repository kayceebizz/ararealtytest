import './globals.css'
import Link from 'next/link'
export const metadata = { title: 'ARA Realty | Property in Gurgaon', description: 'Residential and commercial property to buy or rent in Gurgaon.' }
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><header><div className="wrap"><Link href="/"><b>ARA Realty</b></Link><span>+91 86195 77564 · amar@ararealty.com</span></div></header>{children}</body></html>
}
