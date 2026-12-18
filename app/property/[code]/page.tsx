import { notFound } from 'next/navigation'
import { supabase, rupees, waLink } from '@/lib/supabase'
export const dynamic = 'force-dynamic'
export default async function Property({ params }: any) {
  const { data: p } = await supabase.from('properties').select('*,societies(name)').eq('code', params.code.toUpperCase()).maybeSingle()
  if (!p) notFound()
  const msg = `Hello ARA Realty,\n\nI am interested in the following property:\n\nProperty: ${p.title}\nSociety: ${p.societies?.name}\nProperty ID: ${p.code}\nPrice: ${rupees(p.advertised_price)}\nAssigned Relationship Manager: ${p.manager_name || 'ARA Realty team'}\n\nPlease share more details and arrange a site visit.`
  return <main className="wrap">
    <h1>{p.title}</h1>
    <p className="mut">{p.code} · {p.societies?.name} · {p.purpose === 'rent' ? 'For rent' : 'For sale'}{p.status !== 'published' && ` · ${p.status.toUpperCase()}`}</p>
    <h2>{rupees(p.advertised_price)}</h2>
    <p>{[p.bhk && `${p.bhk} BHK`, p.area_sqft && `${p.area_sqft} sq ft`, p.property_type].filter(Boolean).join(' · ')}</p>
    <p>{p.description}</p>
    {p.status === 'published' && <a className="btn wa" href={waLink(msg)}>Enquire on WhatsApp</a>}
  </main>
}
