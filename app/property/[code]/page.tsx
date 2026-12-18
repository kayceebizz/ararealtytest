import { imgUrl } from '@/lib/images'
import BackButton from '@/components/BackButton'
import { notFound } from 'next/navigation'
import { FIELDS } from '@/lib/config'
import { supabase, rupees, waLink } from '@/lib/supabase'
export const dynamic = 'force-dynamic'
export async function generateMetadata({ params }: any) {
  const { data: p } = await supabase.from('properties').select('title,status,purpose,societies(name)').eq('code', params.code.toUpperCase()).maybeSingle()
  if (!p) return { title: 'Property not found' }
  return { title: `${p.title} in ${(p as any).societies?.name}, Gurgaon | ARA Realty`, robots: p.status === 'published' ? undefined : { index: false } }
}
export default async function Property({ params }: any) {
  const { data: p } = await supabase.from('properties').select('*,societies(name),property_images(path,is_cover,position)').eq('code', params.code.toUpperCase()).maybeSingle()
  if (!p) notFound()
  const imgs = (p.property_images || []).slice().sort((a: any, b: any) => (b.is_cover ? 1 : 0) - (a.is_cover ? 1 : 0) || a.position - b.position)
  const msg = `Hello ARA Realty,\n\nI am interested in the following property:\n\nProperty: ${p.title}\nSociety: ${p.societies?.name}\nProperty ID: ${p.code}\nPrice: ${rupees(p.advertised_price)}\nAssigned Relationship Manager: ${p.manager_name || 'ARA Realty team'}\n\nPlease share more details and arrange a site visit.`
  return <main className="wrap">
    <BackButton href="/" label="Back to listings" />
    {imgs.length > 0 && <><div className="gallery"><img className="main" src={imgUrl(imgs[0].path)} alt={p.title} />{imgs.slice(1, 3).map((i: any) => <img key={i.path} src={imgUrl(i.path)} alt="" loading="lazy" />)}</div>
      {imgs.length > 3 && <div className="thumbs">{imgs.slice(3).map((i: any) => <img key={i.path} src={imgUrl(i.path)} alt="" loading="lazy" />)}</div>}</>}
    <h1>{p.title}</h1>
    <p className="mut">{p.code} · {p.societies?.name} · {p.purpose === 'rent' ? 'For rent' : 'For sale'}{p.status !== 'published' && ` · ${p.status.toUpperCase()}`}</p>
    <h2>{rupees(p.advertised_price)}</h2>
    <p>{[p.bhk && `${p.bhk} BHK`, p.area_sqft && `${p.area_sqft} sq ft`, p.property_type].filter(Boolean).join(' · ')}</p>
    <div className="specs">{Object.entries(p.specs || {}).map(([k, v]: any) => <div key={k}><span className="mut">{FIELDS[k]?.l || k}</span><b>{String(v)}</b></div>)}</div>
    <p>{p.description}</p>
    {p.status === 'published' && <a className="btn wa" href={waLink(msg)}>Enquire on WhatsApp</a>}
  </main>
}
