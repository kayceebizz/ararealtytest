import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import PropertyCard from '@/components/PropertyCard'
export const dynamic = 'force-dynamic'
export default async function Home() {
  const { data: socs } = await supabase.from('societies').select('id,name,slug').eq('active', true).order('name')
  const { data: props, error: pe } = await supabase.from('properties').select('code,title,purpose,advertised_price,societies(name),property_images(path,is_cover,position)').eq('status', 'published').order('created_at', { ascending: false }).limit(6)
  return <main>
    <div className="hero"><div className="wrap">
      <h1>Property in Gurgaon, handled by people who know each society.</h1>
      <p>Residential and commercial properties to buy or rent.</p>
      <form className="search" action="/search">
        <div><label htmlFor="purpose">Looking to</label><select id="purpose" name="purpose"><option value="">Buy or rent</option><option value="sale">Buy</option><option value="rent">Rent</option></select></div>
        <div><label htmlFor="category">Category</label><select id="category" name="category"><option value="">Any</option><option value="residential">Residential</option><option value="commercial">Commercial</option></select></div>
        <div><label htmlFor="society">Society</label><select id="society" name="society"><option value="">Any society</option>{socs?.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div><label htmlFor="max">Max budget (₹)</label><input id="max" name="max" inputMode="numeric" placeholder="No limit" /></div>
        <button className="btn">Search properties</button></form>
    </div></div>
    <div className="wrap">
      <h2>Latest listings</h2>
      {pe && <p className="note">Could not load listings: {pe.message}</p>}
      {!pe && !props?.length && <p className="mut">No listings published yet.</p>}
      <div className="grid">{props?.map((p: any) => <PropertyCard key={p.code} p={p} />)}</div>
      <h2 id="societies">Browse by society</h2>
      <div className="grid">{socs?.map((s: any) => <Link key={s.slug} className="soc" href={`/societies/${s.slug}`}>{s.name}</Link>)}</div>
    </div></main>
}
