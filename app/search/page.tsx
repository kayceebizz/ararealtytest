import { supabase } from '@/lib/supabase'
import PropertyCard from '@/components/PropertyCard'
export const dynamic = 'force-dynamic'
export default async function Search({ searchParams }: any) {
  let q = supabase.from('properties').select('code,title,purpose,advertised_price,societies(name),property_images(path,is_cover,position)').eq('status', 'published')
  if (searchParams.purpose) q = q.eq('purpose', searchParams.purpose)
  if (searchParams.category) q = q.eq('category', searchParams.category)
  if (searchParams.society) q = q.eq('society_id', Number(searchParams.society))
  if (Number(searchParams.max)) q = q.lte('advertised_price', Number(searchParams.max))
  const { data } = await q.order('created_at', { ascending: false }).limit(60)
  return <main className="wrap"><h2>Search results</h2>
    {!data?.length && <p className="mut">No properties match. Try different filters or ask us on WhatsApp.</p>}
    <div className="grid">{data?.map((p: any) => <PropertyCard key={p.code} p={p} />)}</div></main>
}
