import BackButton from '@/components/BackButton'
import PropertyCard from '@/components/PropertyCard'
import { notFound } from 'next/navigation'
import { supabase, rupees, waLink } from '@/lib/supabase'
export const dynamic = 'force-dynamic'
export async function generateMetadata({ params }: any) {
  const { data } = await supabase.from('societies').select('name').eq('slug', params.slug).maybeSingle()
  return { title: data ? `Properties in ${data.name}, Gurgaon | ARA Realty` : 'Society' }
}
export default async function Society({ params }: any) {
  const { data: s } = await supabase.from('societies').select('*').eq('slug', params.slug).eq('active', true).maybeSingle()
  if (!s) notFound()
  const { data: props } = await supabase.from('properties').select('code,title,purpose,advertised_price,societies(name),property_images(path,is_cover,position)').eq('society_id', s.id).eq('status', 'published').order('created_at', { ascending: false })
  return <main className="wrap">
    <BackButton href="/#societies" label="All societies" />
    <h1>{s.name}</h1><p className="mut">{s.overview || 'Overview to be added by ARA Realty.'}</p>
    {!props?.length && <p className="mut">No properties listed here right now.</p>}
    <div className="grid">{props?.map((p: any) => <PropertyCard key={p.code} p={p} />)}</div>
    <p><a className="btn wa" href={waLink(`Hello ARA Realty, I am interested in properties in ${s.name}.`)}>Ask on WhatsApp</a></p>
  </main>
}
