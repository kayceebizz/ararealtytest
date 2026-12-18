import Link from 'next/link'
import { supabase, rupees } from '@/lib/supabase'
export const dynamic = 'force-dynamic'
export default async function Home() {
  const { data: socs } = await supabase.from('societies').select('name,slug').eq('active', true).order('name')
  const { data: props } = await supabase.from('properties').select('code,title,advertised_price,status,societies(name)').in('status', ['published']).order('created_at', { ascending: false }).limit(12)
  return <main className="wrap">
    <h1>Property in Gurgaon</h1>
    <h2>Browse by society</h2>
    <div className="grid">{socs?.map((s: any) => <Link key={s.slug} className="card" href={`/societies/${s.slug}`}>{s.name}</Link>)}</div>
    <h2>Latest listings</h2>
    {!props?.length && <p className="mut">No listings published yet.</p>}
    <div className="grid">{props?.map((p: any) => <Link key={p.code} className="card" href={`/property/${p.code}`}><b>{p.title}</b><br />{p.societies?.name}<br />{rupees(p.advertised_price)}</Link>)}</div>
  </main>
}
