import Link from 'next/link'
import { rupees } from '@/lib/supabase'
import { coverOf } from '@/lib/images'
export default function PropertyCard({ p }: { p: any }) {
  const img = coverOf(p)
  return <Link href={`/property/${p.code}`} className="pcard">
    <div className="ph" style={img ? { backgroundImage: `url(${img})` } : undefined}>{!img && 'Photo coming soon'}</div>
    <div className="pb"><b>{p.title}</b><span>{p.societies?.name}</span>
      <span>{p.purpose === 'rent' ? 'For rent' : 'For sale'} · {rupees(p.advertised_price)}</span></div>
  </Link>
}
