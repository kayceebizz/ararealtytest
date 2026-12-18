'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { compress } from '@/lib/images'
import { FIELDS, TYPES, RES, COM } from '@/lib/config'
const STATUSES = ['draft', 'published', 'sold', 'rented', 'on_hold', 'withdrawn', 'archived']
const LSTAT = ['new', 'forwarded', 'contacted', 'interested', 'site_visit', 'negotiation', 'converted', 'lost']
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const group = (arr: any[], k: (x: any) => string) => Object.entries(arr.reduce((a: any, x) => { const n = k(x) || '-'; a[n] = (a[n] || 0) + 1; return a }, {})).sort((a: any, b: any) => b[1] - a[1]) as [string, number][]
function Bars({ title, data }: { title: string; data: [string, number][] }) {
  const max = Math.max(1, ...data.map(d => d[1]))
  return <div><h2>{title}</h2>{!data.length && <p className="mut">No data yet.</p>}{data.map(([k, v]) => <div className="barrow" key={k}><span>{k}</span><div className="bar" style={{ width: (v / max * 100) + '%' }} /><b>{v}</b></div>)}</div>
}

export default function Admin() {
  const [user, setUser] = useState<any>(null), [me, setMe] = useState<any>(null), [tab, setTab] = useState('dashboard'), [msg, setMsg] = useState('')
  const [socs, setSocs] = useState<any[]>([]), [props, setProps] = useState<any[]>([]), [staff, setStaff] = useState<any[]>([]), [assign, setAssign] = useState<any[]>([])
  const [leads, setLeads] = useState<any[]>([]), [q, setQ] = useState(''), [hits, setHits] = useState<Set<number>>(new Set()), [cat, setCat] = useState('residential'), [type, setType] = useState('Apartment')
  const [ed, setEd] = useState<any>(null), [loaded, setLoaded] = useState(false)
  const isAdmin = me?.role === 'super_admin'

  async function load(u: any) {
    let { data: prof, error: pe } = await supabase.from('profiles').select('*').eq('id', u.id).maybeSingle()
    if (!prof) { const r = await supabase.rpc('my_profile'); prof = (r.data || [])[0] ?? null; if (!prof) setMsg(pe ? 'Profile read error: ' + pe.message : r.error ? 'Profile read error: ' + r.error.message : '') }
    setMe(prof)
    const admin = prof?.role === 'super_admin'
    let s: any[] = []
    if (admin) { const r = await supabase.from('societies').select('*').order('name'); s = r.data || []; if (r.error) setMsg(r.error.message) }
    else if (prof) { const r = await supabase.from('staff_societies').select('societies(id,name,slug,active)').eq('staff_id', u.id); s = (r.data || []).map((x: any) => x.societies).filter((x: any) => x?.active) }
    setSocs(s)
    setProps((await supabase.from('properties').select('id,code,title,status,purpose,category,property_type,advertised_price,societies(name)').is('deleted_at', null).order('id', { ascending: false }).limit(1000)).data || [])
    if (admin) {
      setStaff((await supabase.from('profiles').select('*').eq('role', 'staff').order('full_name')).data || [])
      setAssign((await supabase.from('staff_societies').select('*')).data || [])
      setLeads((await supabase.from('leads').select('*').order('id', { ascending: false }).limit(500)).data || [])
    }
    setLoaded(true)
  }
  useEffect(() => { supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); if (data.session) load(data.session.user) }) }, [])
  useEffect(() => {
    const t = q.replace(/[,()%]/g, '').trim(); if (t.length < 3 || !me) return setHits(new Set())
    Promise.all([supabase.from('property_private').select('property_id').or(`owner_name.ilike.%${t}%,owner_phone.ilike.%${t}%`),
      supabase.from('tenancies').select('property_id').or(`tenant_name.ilike.%${t}%,phone.ilike.%${t}%`)]).then(r => setHits(new Set(r.flatMap(x => (x.data || []).map((y: any) => y.property_id)))))
  }, [q, me])
  const done = (m: string) => { setMsg(m); if (user) load(user) }

  async function login(e: any) {
    e.preventDefault(); const f = new FormData(e.target)
    const { data, error } = await supabase.auth.signInWithPassword({ email: f.get('email') as string, password: f.get('password') as string })
    if (error) return setMsg(error.message)
    setUser(data.user); setMsg(''); load(data.user)
  }
  async function claim() { const { data, error } = await supabase.rpc('claim_super_admin'); done(error ? error.message : data) }
  async function addProperty(e: any) {
    e.preventDefault(); const form = e.target; const files = Array.from((form.elements.photos as HTMLInputElement).files || [])
    const f: any = {}; new FormData(form).forEach((v, k) => { f[k] = v }); setMsg('Saving...')
    const specs: any = {}; (TYPES[type] || []).forEach((k: string) => { const v = f['s_' + k]; if (v !== undefined && v !== '') specs[k] = FIELDS[k].t === 'number' ? Number(v) : v })
    const { data: row, error } = await supabase.from('properties').insert({ title: f.title, purpose: f.purpose, category: cat, property_type: type, society_id: Number(f.society_id),
      advertised_price: Number(f.price) || null, bhk: specs.bhk ?? null, area_sqft: specs.area_sqft ?? specs.builtup_area ?? specs.super_area ?? specs.plot_area ?? null, specs,
      description: f.description, manager_name: f.manager_name, status: f.status, created_by: user.id }).select('id').single()
    if (error) return setMsg('Could not save: ' + error.message)
    let failed = 0
    for (let i = 0; i < files.length; i++) {
      setMsg(`Uploading photo ${i + 1} of ${files.length}...`)
      const path = `${row.id}/${Date.now()}-${i}.jpg`
      const up = await supabase.storage.from('property-images').upload(path, await compress(files[i] as File), { contentType: 'image/jpeg' })
      if (up.error) { failed++; continue }
      await supabase.from('property_images').insert({ property_id: row.id, path, position: i, is_cover: i === 0 })
    }
    form.reset(); done(failed ? `Saved, but ${failed} photo(s) failed.` : 'Property saved.')
  }
  async function setStatus(id: number, status: string) { const { error } = await supabase.from('properties').update({ status }).eq('id', id); done(error ? error.message : 'Status updated.') }
  async function addSociety(e: any) {
    e.preventDefault(); const f = new FormData(e.target), name = (f.get('name') as string).trim()
    const { error } = await supabase.from('societies').insert({ name, slug: slugify(name), overview: f.get('overview') || null, location: f.get('location') || null })
    if (!error) e.target.reset(); done(error ? 'Could not add society: ' + error.message : 'Society added.')
  }
  async function saveSociety(e: any) {
    e.preventDefault(); const f = new FormData(e.target)
    const { error } = await supabase.from('societies').update({ name: f.get('name'), overview: f.get('overview') || null, location: f.get('location') || null }).eq('id', ed.id)
    setEd(null); done(error ? error.message : 'Society saved.')
  }
  async function toggleSociety(s: any) { const { error } = await supabase.from('societies').update({ active: !s.active }).eq('id', s.id); done(error ? error.message : 'Society updated.') }
  async function addStaff(e: any) {
    e.preventDefault(); const form = e.target, f = new FormData(form); const { data: ses } = await supabase.auth.getSession()
    const r = await fetch('/api/staff', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + ses.session?.access_token },
      body: JSON.stringify({ full_name: f.get('name'), email: f.get('email'), password: f.get('password') }) })
    const j = await r.json(); if (r.ok) form.reset(); done(r.ok ? 'Staff account created.' : j.error)
  }
  async function toggleStaff(s: any) { await supabase.from('profiles').update({ active: !s.active }).eq('id', s.id); done('Staff updated.') }
  async function toggleAssign(sid: string, socId: number, on: boolean) {
    const { error } = on ? await supabase.from('staff_societies').delete().eq('staff_id', sid).eq('society_id', socId) : await supabase.from('staff_societies').insert({ staff_id: sid, society_id: socId })
    done(error ? error.message : 'Assignment saved.')
  }
  async function addLead(e: any) {
    e.preventDefault(); const form = e.target, f = new FormData(form); let pid = null
    if (f.get('code')) { const { data } = await supabase.from('properties').select('id').eq('code', (f.get('code') as string).toUpperCase()).maybeSingle(); if (!data) return setMsg('No property with that ID.'); pid = data.id }
    const { error } = await supabase.from('leads').insert({ customer_name: f.get('name'), phone: f.get('phone'), property_id: pid, assigned_to: f.get('staff') || null, notes: f.get('notes'), follow_up: f.get('follow') || null })
    if (!error) form.reset(); done(error ? error.message : 'Lead added.')
  }
  async function updateLead(id: number, patch: any) { const { error } = await supabase.from('leads').update(patch).eq('id', id); done(error ? error.message : 'Lead updated.') }
  const shown = props.filter(p => { const t = q.trim().toLowerCase(); return !t || `${p.code} ${p.title} ${p.societies?.name} ${p.property_type}`.toLowerCase().includes(t) || hits.has(p.id) })
  function exportCsv() {
    const rows = [['Property ID', 'Title', 'Society', 'Type', 'Purpose', 'Status', 'Advertised price'], ...shown.map(p => [p.code, p.title, p.societies?.name, p.property_type, p.purpose, p.status, p.advertised_price ?? ''])]
    const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'ara-properties.csv'; a.click()
  }

  if (!user) return <main className="wrap"><h1>Staff login</h1><form onSubmit={login} style={{ maxWidth: 360 }}>
    <input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required />
    <button className="btn">Log in</button><p>{msg}</p></form></main>

  const tabs = ['dashboard', 'properties', ...(isAdmin ? ['societies', 'staff', 'leads'] : [])]
  const T = (k: string) => type && (TYPES[type] || []).includes(k)
  return <main className="wrap">
    <h1>ARA Realty admin</h1>
    <p className="mut">{user.email} (login id {user.id.slice(0, 8)}) · {me ? (isAdmin ? 'Super Admin' : 'Staff') : 'No profile'} · <a href="#" onClick={async (e) => { e.preventDefault(); await supabase.auth.signOut(); setUser(null); setMe(null) }}>Log out</a> · <a href="/">View website</a></p>
    {loaded && !isAdmin && <div className="note"><b>{me ? 'You are logged in as Staff.' : 'This login has no profile yet.'}</b> Only the Super Admin can add societies and staff.
      If you are the company owner and no Super Admin exists yet, <button className="btn sm" onClick={claim}>Make me Super Admin</button></div>}
    <div className="tabs">{tabs.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
    {msg && <div className="note">{msg}</div>}

    {tab === 'dashboard' && <>
      <div className="stats">{[['Total properties', props.length], ['Published', props.filter(p => p.status === 'published').length], ['Sold', props.filter(p => p.status === 'sold').length], ['Rented', props.filter(p => p.status === 'rented').length],
        ...(isAdmin ? [['Societies', socs.filter(s => s.active).length], ['Staff', staff.filter(s => s.active).length], ['New leads', leads.filter(l => l.status === 'new').length], ['Converted leads', leads.filter(l => l.status === 'converted').length]] : [])]
        .map(([l, v]: any) => <div className="stat" key={l}><b>{v}</b>{l}</div>)}</div>
      <Bars title="Inventory by society" data={group(props, p => p.societies?.name)} /><Bars title="Availability" data={group(props, p => p.status)} />
      <Bars title="Sale and rent" data={group(props, p => p.purpose === 'rent' ? 'For rent' : 'For sale')} /><Bars title="Residential and commercial" data={group(props, p => p.category)} />
      {isAdmin && <Bars title="Leads by status" data={group(leads, l => l.status)} />}</>}

    {tab === 'properties' && <>
      <h2>Add property</h2>
      {!socs.length && <div className="note">{isAdmin ? 'No societies yet. Add one in the Societies tab.' : 'No society is assigned to you yet. Ask the administrator to assign one.'}</div>}
      <form onSubmit={addProperty} style={{ maxWidth: 560 }}>
        <input name="title" placeholder="Title, e.g. 3 BHK Apartment" required />
        <select name="society_id" required><option value="">Society</option>{socs.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <select name="purpose"><option value="sale">For sale</option><option value="rent">For rent</option></select>
        <select value={cat} onChange={e => { setCat(e.target.value); setType(e.target.value === 'residential' ? RES[0] : COM[0]) }}><option value="residential">Residential</option><option value="commercial">Commercial</option></select>
        <select value={type} onChange={e => setType(e.target.value)}>{(cat === 'residential' ? RES : COM).map(t => <option key={t}>{t}</option>)}</select>
        <input name="price" type="number" placeholder="Advertised price (₹)" />
        {(TYPES[type] || []).map((k: string) => { const f = FIELDS[k]; return f.t === 'select'
          ? <select key={type + k} name={'s_' + k} defaultValue=""><option value="">{f.l}</option>{f.o.map((o: string) => <option key={o}>{o}</option>)}</select>
          : <input key={type + k} name={'s_' + k} type={f.t} placeholder={f.l} /> })}
        <input name="manager_name" placeholder="Assigned relationship manager" /><textarea name="description" placeholder="Description" rows={4} />
        <label>Photos (first one becomes the cover)</label><input name="photos" type="file" accept="image/*" multiple />
        <select name="status"><option value="draft">Save as draft</option><option value="published">Publish now</option></select>
        <button className="btn">Save property</button></form>
      <h2>Inventory</h2>
      <div className="row"><input style={{ maxWidth: 340 }} placeholder="Search ID, title, society, owner or tenant name/phone" value={q} onChange={e => setQ(e.target.value)} /><button className="btn" onClick={exportCsv}>Export CSV</button><span className="mut">{shown.length} shown</span></div>
      {shown.map(p => <div className="row" key={p.id}><a href={'/admin/property/' + p.id}><b>{p.code}</b></a><span>{p.title}</span><span className="mut">{p.societies?.name}</span>
        <select value={p.status} onChange={e => setStatus(p.id, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div>)}</>}

    {tab === 'societies' && isAdmin && <>
      <h2>Add society</h2><form onSubmit={addSociety} style={{ maxWidth: 560 }}><input name="name" placeholder="Society name" required /><input name="location" placeholder="Location / sector (optional)" /><textarea name="overview" placeholder="Overview (optional)" rows={3} /><button className="btn">Add society</button></form>
      {ed && <form key={ed.id} onSubmit={saveSociety} style={{ maxWidth: 560 }}><h2>Edit {ed.name}</h2><input name="name" defaultValue={ed.name} required /><input name="location" defaultValue={ed.location || ''} placeholder="Location" /><textarea name="overview" defaultValue={ed.overview || ''} rows={3} /><button className="btn">Save</button> <button type="button" className="btn" onClick={() => setEd(null)}>Cancel</button></form>}
      <h2>All societies</h2>{socs.map(s => <div className="row" key={s.id}><span>{s.name}</span><span className="mut">{s.active ? 'Active' : 'Inactive'}</span><button className="btn sm" onClick={() => setEd(s)}>Edit</button><button className="btn sm" onClick={() => toggleSociety(s)}>{s.active ? 'Deactivate' : 'Activate'}</button></div>)}</>}

    {tab === 'staff' && isAdmin && <>
      <h2>Create staff account</h2><form onSubmit={addStaff} style={{ maxWidth: 560 }}><input name="name" placeholder="Full name" required /><input name="email" type="email" placeholder="Email" required /><input name="password" type="text" placeholder="Temporary password (8+ characters)" required /><button className="btn">Create staff</button></form>
      <h2>Staff and their societies</h2>{!staff.length && <p className="mut">No staff yet.</p>}
      {staff.map(s => <div key={s.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
        <div className="row" style={{ border: 0 }}><b>{s.full_name}</b><span className="mut">{s.active ? 'Active' : 'Deactivated'}</span><button className="btn sm" onClick={() => toggleStaff(s)}>{s.active ? 'Deactivate' : 'Reactivate'}</button></div>
        <div className="mut" style={{ fontSize: 14 }}>Can view: {[['can_view_owner', 'Owner details and documents'], ['can_view_tenant', 'Tenant details'], ['can_view_financials', 'Financials']].map(([c, l]) => <label className="chk" key={c}><input type="checkbox" checked={!!s[c]} onChange={async () => { await supabase.from('profiles').update({ [c]: !s[c] }).eq('id', s.id); done('Permission updated.') }} />{l}</label>)}</div>
        <div>{socs.filter(x => x.active).map(x => { const on = assign.some(a => a.staff_id === s.id && a.society_id === x.id); return <label className="chk" key={x.id}><input type="checkbox" checked={on} onChange={() => toggleAssign(s.id, x.id, on)} />{x.name}</label> })}</div></div>)}</>}

    {tab === 'leads' && isAdmin && <>
      <h2>Add lead</h2><form onSubmit={addLead} style={{ maxWidth: 560 }}><input name="name" placeholder="Customer name" required /><input name="phone" placeholder="Phone" required /><input name="code" placeholder="Property ID, e.g. ARA-00001 (optional)" />
        <select name="staff"><option value="">Assign to staff (optional)</option>{staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select>
        <label>Follow-up date</label><input name="follow" type="date" /><textarea name="notes" placeholder="Notes" rows={2} /><button className="btn">Add lead</button></form>
      <h2>All leads</h2>{!leads.length && <p className="mut">No leads yet.</p>}
      {leads.map(l => <div className="row" key={l.id}><b>{l.customer_name}</b><span>{l.phone}</span>
        <select value={l.status} onChange={e => updateLead(l.id, { status: e.target.value })}>{LSTAT.map(s => <option key={s}>{s}</option>)}</select>
        <select value={l.assigned_to || ''} onChange={e => updateLead(l.id, { assigned_to: e.target.value || null })}><option value="">Unassigned</option>{staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}</select></div>)}</>}
  </main>
}
