import { supabase } from '@/lib/supabase'
import { RES, COM } from '@/lib/config'
import BackButton from '@/components/BackButton'
import PropertyCard from '@/components/PropertyCard'
export const dynamic = 'force-dynamic'
export default async function Search({ searchParams: sp }: any) {
  const { data: socs } = await supabase.from('societies').select('id,name').eq('active', true).order('name')
  let q = supabase.from('properties').select('code,title,purpose,advertised_price,area_sqft,societies(name),property_images(path,is_cover,position)').eq('status', 'published')
  if (sp.purpose) q = q.eq('purpose', sp.purpose); if (sp.category) q = q.eq('category', sp.category); if (sp.society) q = q.eq('society_id', Number(sp.society))
  if (sp.type) q = q.eq('property_type', sp.type); if (sp.bhk) q = q.eq('bhk', Number(sp.bhk)); if (Number(sp.max)) q = q.lte('advertised_price', Number(sp.max)); if (Number(sp.min)) q = q.gte('advertised_price', Number(sp.min))
  const sort = sp.sort === 'low' ? ['advertised_price', true] : sp.sort === 'high' ? ['advertised_price', false] : sp.sort === 'area' ? ['area_sqft', false] : ['created_at', false]
  const { data } = await q.order(sort[0] as string, { ascending: sort[1] as boolean }).limit(60)
  const sel = (n: string, label: string, opts: any[]) => <div><label>{label}</label><select name={n} defaultValue={sp[n] || ''}><option value="">Any</option>{opts.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select></div>
  return <main className="wrap"><BackButton href="/" label="Home" /><h2>Find a property</h2>
    <form className="search" action="/search" style={{ border: '1px solid var(--line)' }}>
      {sel('purpose', 'Buy or rent', [['sale', 'Buy'], ['rent', 'Rent']])}{sel('category', 'Category', [['residential', 'Residential'], ['commercial', 'Commercial']])}
      {sel('type', 'Property type', [...RES, ...COM].map(t => [t, t]))}{sel('society', 'Society', (socs || []).map((s: any) => [s.id, s.name]))}
      {sel('bhk', 'BHK', [1, 2, 3, 4, 5].map(n => [n, `${n} BHK`]))}
      <div><label>Min price (₹)</label><input name="min" inputMode="numeric" defaultValue={sp.min || ''} /></div><div><label>Max price (₹)</label><input name="max" inputMode="numeric" defaultValue={sp.max || ''} /></div>
      {sel('sort', 'Sort by', [['new', 'Newest'], ['low', 'Price low to high'], ['high', 'Price high to low'], ['area', 'Area']])}
      <button className="btn">Search</button></form>
    <p className="mut">{data?.length || 0} properties</p>
    {!data?.length && <p className="mut">No properties match. Try different filters or ask us on WhatsApp.</p>}
    <div className="grid">{data?.map((p: any) => <PropertyCard key={p.code} p={p} />)}</div></main>
}
