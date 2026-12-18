'use client'
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { supabase, rupees } from '@/lib/supabase'
import { compress, imgUrl } from '@/lib/images'
const today = () => new Date().toISOString().slice(0, 10)
function Fields({ fields, v, onSave, label }: any) {
  const [vals, setVals] = useState<any>(v || {}); useEffect(() => setVals(v || {}), [v])
  const set = (n: string, x: any) => setVals({ ...vals, [n]: x })
  return <form style={{ maxWidth: 560 }} onSubmit={e => { e.preventDefault(); const o: any = {}
    fields.forEach((f: any) => { const x = vals[f.n]; o[f.n] = f.t === 'number' ? (x === '' || x == null ? null : Number(x)) : f.t === 'check' ? !!x : (x || null) }); onSave(o) }}>
    {fields.map((f: any) => f.t === 'check' ? <label className="chk" key={f.n}><input type="checkbox" checked={!!vals[f.n]} onChange={e => set(f.n, e.target.checked)} />{f.l}</label>
      : <div key={f.n}><label>{f.l}</label>{f.t === 'area' ? <textarea rows={3} value={vals[f.n] ?? ''} onChange={e => set(f.n, e.target.value)} />
        : <input type={f.t === 'number' ? 'number' : f.t === 'date' ? 'date' : 'text'} required={!!f.r} value={vals[f.n] ?? ''} onChange={e => set(f.n, e.target.value)} />}</div>)}
    <button className="btn">{label || 'Save'}</button></form>
}
const F = (n: string, l: string, t = 'text', r = false) => ({ n, l, t, r })
const DETAILS = [F('title', 'Title', 'text', true), F('advertised_price', 'Advertised price (₹)', 'number'), F('manager_name', 'Relationship manager'), F('description', 'Description', 'area')]
const OWNER = [F('owner_name', 'Owner name'), F('owner_phone', 'Phone'), F('alt_phone', 'Alternate phone'), F('whatsapp', 'WhatsApp number'), F('email', 'Email'),
  F('owner_asking_price', 'Owner asking price (₹)', 'number'), F('ownership_verified', 'Ownership verified', 'check'), F('internal_notes', 'Internal notes', 'area')]
const TENANT = [F('tenant_name', 'Tenant name', 'text', true), F('phone', 'Phone'), F('email', 'Email'), F('move_in', 'Move-in date', 'date'), F('lease_start', 'Lease start', 'date'),
  F('lease_end', 'Lease expiry', 'date'), F('monthly_rent', 'Monthly rent (₹)', 'number'), F('security_deposit', 'Security deposit (₹)', 'number'), F('notes', 'Notes', 'area')]
const FIN = [F('final_value', 'Final transaction value (₹)', 'number'), F('rent_amount', 'Rental amount (₹)', 'number'), F('security_deposit', 'Security deposit (₹)', 'number'), F('maintenance', 'Maintenance (₹)', 'number'),
  F('brokerage', 'Brokerage (₹)', 'number'), F('commission_agreed', 'Commission agreed (₹)', 'number'), F('commission_received', 'Commission received (₹)', 'number'), F('notes', 'Internal financial notes', 'area')]

export default function PropertyRecord() {
  const pid = Number((useParams() as any).id)
  const [me, setMe] = useState<any>(null), [p, setP] = useState<any>(null), [tab, setTab] = useState('details'), [msg, setMsg] = useState(''), [ready, setReady] = useState(false)
  const [owner, setOwner] = useState<any>(null), [tenants, setTenants] = useState<any[]>([]), [fin, setFin] = useState<any>(null), [log, setLog] = useState<any[]>([]), [images, setImages] = useState<any[]>([]), [docs, setDocs] = useState<any[]>([])
  const admin = me?.role === 'super_admin'
  async function load() {
    const { data: s } = await supabase.auth.getSession(); if (!s.session) { setReady(true); return }
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', s.session.user.id).maybeSingle(); setMe(prof)
    setP((await supabase.from('properties').select('*,societies(name)').eq('id', pid).maybeSingle()).data)
    setOwner((await supabase.from('property_private').select('*').eq('property_id', pid).maybeSingle()).data)
    setTenants((await supabase.from('tenancies').select('*').eq('property_id', pid).order('id', { ascending: false })).data || [])
    setFin((await supabase.from('property_financials').select('*').eq('property_id', pid).maybeSingle()).data)
    setImages((await supabase.from('property_images').select('*').eq('property_id', pid).order('position')).data || [])
    setDocs((await supabase.from('property_documents').select('*').eq('property_id', pid).order('id', { ascending: false })).data || [])
    if (prof?.role === 'super_admin') setLog((await supabase.from('activity_log').select('*').eq('entity_id', String(pid)).order('id', { ascending: false }).limit(100)).data || [])
    setReady(true)
  }
  useEffect(() => { load() }, [])
  const saved = (e: any, ok = 'Saved.') => { setMsg(e ? 'Could not save: ' + e.message : ok); load() }
  const can = (c: string) => admin || !!me?.[c]
  if (!ready) return <main className="wrap"><p>Loading...</p></main>
  if (!me) return <main className="wrap"><p>Please <a href="/admin">log in</a>.</p></main>
  if (!p) return <main className="wrap"><p>Property not found, or it is not in your societies. <a href="/admin">Back</a></p></main>
  const tabs = ['details', 'photos', 'owner', 'tenants', 'financial', 'documents', ...(admin ? ['history'] : [])]
  const deny = <div className="note">You do not have permission to see this. Ask the administrator.</div>
  return <main className="wrap">
    <p><a href="/admin">Back to admin</a></p><h1>{p.code}: {p.title}</h1>
    <p className="mut">{p.societies?.name} · {p.status} · {rupees(p.advertised_price)}</p>
    <div className="tabs">{tabs.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
    {msg && <div className="note">{msg}</div>}
    {tab === 'details' && <Fields fields={DETAILS} v={p} onSave={async (o: any) => saved((await supabase.from('properties').update(o).eq('id', pid)).error)} />}
    {tab === 'photos' && <>
      <label>Add photos</label><input type="file" accept="image/*" multiple onChange={async e => { const fs = Array.from(e.target.files || []); setMsg('Uploading...')
        for (let i = 0; i < fs.length; i++) { const path = `${pid}/${Date.now()}-${i}.jpg`; const up = await supabase.storage.from('property-images').upload(path, await compress(fs[i]), { contentType: 'image/jpeg' })
          if (!up.error) await supabase.from('property_images').insert({ property_id: pid, path, position: images.length + i, is_cover: !images.length && i === 0 }) }
        saved(null, 'Photos uploaded.') }} />
      {!images.length && <p className="mut">No photos yet.</p>}
      <div className="thumbs" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))' }}>{images.map(i => <div key={i.id}><img src={imgUrl(i.path)} alt="" />
        {i.is_cover ? <b>Cover photo</b> : <button className="btn sm" onClick={async () => { await supabase.from('property_images').update({ is_cover: false }).eq('property_id', pid); saved((await supabase.from('property_images').update({ is_cover: true }).eq('id', i.id)).error, 'Cover changed.') }}>Make cover</button>}
        <button className="btn sm" onClick={async () => { await supabase.storage.from('property-images').remove([i.path]); saved((await supabase.from('property_images').delete().eq('id', i.id)).error, 'Photo deleted.') }}>Delete</button></div>)}</div></>}
    {tab === 'documents' && (can('can_view_owner') ? <>
      <label>Upload a document (agreement, ownership papers, ID)</label>
      <input type="file" onChange={async e => { const f = e.target.files?.[0]; if (!f) return; setMsg('Uploading...'); const path = `${pid}/${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
        const up = await supabase.storage.from('property-docs').upload(path, f); if (up.error) return setMsg('Upload failed: ' + up.error.message)
        saved((await supabase.from('property_documents').insert({ property_id: pid, path, name: f.name })).error, 'Document uploaded.') }} />
      <p className="mut">Documents are private. Only people with permission can open them, through a link that expires in 2 minutes.</p>
      {!docs.length && <p className="mut">No documents yet.</p>}
      {docs.map(d => <div className="row" key={d.id}><span>{d.name}</span><button className="btn sm" onClick={async () => { const { data } = await supabase.storage.from('property-docs').createSignedUrl(d.path, 120); if (data) window.open(data.signedUrl) }}>Open</button>
        {admin && <button className="btn sm" onClick={async () => { await supabase.storage.from('property-docs').remove([d.path]); saved((await supabase.from('property_documents').delete().eq('id', d.id)).error, 'Document deleted.') }}>Delete</button>}</div>)}</> : deny)}
    {tab === 'owner' && (can('can_view_owner') ? <Fields fields={OWNER} v={owner} onSave={async (o: any) => saved((await supabase.from('property_private').upsert({ ...o, property_id: pid })).error)} /> : deny)}
    {tab === 'financial' && (can('can_view_financials') ? <>
      <Fields fields={FIN} v={fin} onSave={async (o: any) => saved((await supabase.from('property_financials').upsert({ ...o, property_id: pid })).error)} />
      <p><b>Outstanding commission:</b> {rupees((fin?.commission_agreed || 0) - (fin?.commission_received || 0))}</p></> : deny)}
    {tab === 'tenants' && (can('can_view_tenant') ? <>
      <h2>New tenant</h2><p className="mut">Adding a tenant moves the current tenant into history. Nothing is deleted.</p>
      <Fields fields={TENANT} v={{}} label="Add tenant" onSave={async (o: any) => {
        await supabase.from('tenancies').update({ is_current: false, move_out: today() }).eq('property_id', pid).eq('is_current', true)
        saved((await supabase.from('tenancies').insert({ ...o, property_id: pid, is_current: true })).error, 'Tenant added.') }} />
      <h2>Tenant history</h2>{!tenants.length && <p className="mut">No tenants recorded.</p>}
      {tenants.map(t => <div className="row" key={t.id}><b>{t.tenant_name}</b><span>{t.phone}</span><span className="mut">{t.lease_start || '?'} to {t.lease_end || '?'} · {rupees(t.monthly_rent)}/month</span>
        <span>{t.is_current ? 'Current' : `Moved out ${t.move_out || ''}`}</span>
        {t.is_current && <button className="btn" onClick={async () => saved((await supabase.from('tenancies').update({ is_current: false, move_out: today() }).eq('id', t.id)).error, 'Marked as moved out.')}>Mark moved out</button>}</div>)}</> : deny)}
    {tab === 'history' && admin && <>{!log.length && <p className="mut">No history yet.</p>}
      {log.map(l => <div className="row" key={l.id}><span className="mut">{new Date(l.at).toLocaleString('en-IN')}</span><b>{l.action} {l.entity}</b><span className="mut">{l.detail && Object.keys(l.detail).length ? JSON.stringify(l.detail) : ''}</span></div>)}</>}
  </main>
}
