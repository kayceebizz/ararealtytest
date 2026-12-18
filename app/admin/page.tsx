'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { compress } from '@/lib/images'
const STATUSES = ['draft', 'published', 'sold', 'rented', 'on_hold', 'withdrawn', 'archived']
const LSTAT = ['new', 'forwarded', 'contacted', 'interested', 'site_visit', 'negotiation', 'converted', 'lost']
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const count = async (t: string, f?: (q: any) => any) => { let q: any = supabase.from(t).select('id', { count: 'exact', head: true }); if (f) q = f(q); return (await q).count || 0 }

export default function Admin() {
  const [user, setUser] = useState<any>(null), [me, setMe] = useState<any>(null), [tab, setTab] = useState('dashboard'), [msg, setMsg] = useState('')
  const [socs, setSocs] = useState<any[]>([]), [props, setProps] = useState<any[]>([]), [staff, setStaff] = useState<any[]>([]), [assign, setAssign] = useState<any[]>([])
  const [leads, setLeads] = useState<any[]>([]), [stats, setStats] = useState<any>({})
  const isAdmin = me?.role === 'super_admin'

  async function load(u: any) {
    const { data: prof } = await supabase.from('profiles').select('*').eq('id', u.id).maybeSingle(); setMe(prof)
    if (!prof) return setMsg('Your login has no staff profile. Run supabase/setup.sql again, then log in again.')
    const admin = prof.role === 'super_admin'
    let s: any[] = []
    if (admin) { const r = await supabase.from('societies').select('*').order('name'); s = r.data || []; if (r.error) setMsg(r.error.message) }
    else { const r = await supabase.from('staff_societies').select('societies(id,name,slug,active)').eq('staff_id', u.id); s = (r.data || []).map((x: any) => x.societies).filter((x: any) => x?.active) }
    setSocs(s)
    const p = await supabase.from('properties').select('id,code,title,status,societies(name)').is('deleted_at', null).order('id', { ascending: false }).limit(100); setProps(p.data || [])
    const st: any = { total: await count('properties'), live: await count('properties', q => q.eq('status', 'published')), sold: await count('properties', q => q.eq('status', 'sold')), rented: await count('properties', q => q.eq('status', 'rented')) }
    if (admin) {
      st.societies = await count('societies', q => q.eq('active', true)); st.staff = await count('profiles', q => q.eq('role', 'staff').eq('active', true))
      st.newLeads = await count('leads', q => q.eq('status', 'new')); st.converted = await count('leads', q => q.eq('status', 'converted'))
      setStaff((await supabase.from('profiles').select('*').eq('role', 'staff').order('full_name')).data || [])
      setAssign((await supabase.from('staff_societies').select('*')).data || [])
      setLeads((await supabase.from('leads').select('*').order('id', { ascending: false }).limit(100)).data || [])
    }
    setStats(st)
  }
  useEffect(() => { supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); if (data.session) load(data.session.user) }) }, [])
  const done = (m: string) => { setMsg(m); if (user) load(user) }

  async function login(e: any) {
    e.preventDefault(); const f = new FormData(e.target)
    const { data, error } = await supabase.auth.signInWithPassword({ email: f.get('email') as string, password: f.get('password') as string })
    if (error) return setMsg(error.message)
    setUser(data.user); setMsg(''); load(data.user)
  }
  async function addProperty(e: any) {
    e.preventDefault(); const form = e.target; const files = Array.from((form.elements.photos as HTMLInputElement).files || [])
    const f: any = {}; new FormData(form).forEach((v, k) => { f[k] = v }); setMsg('Saving...')
    const { data: row, error } = await supabase.from('properties').insert({ title: f.title, purpose: f.purpose, category: f.category, property_type: f.property_type, society_id: Number(f.society_id),
      advertised_price: Number(f.price) || null, bhk: f.bhk ? Number(f.bhk) : null, area_sqft: f.area ? Number(f.area) : null, description: f.description, manager_name: f.manager_name,
      status: f.status, created_by: user.id }).select('id').single()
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
    const { error } = await supabase.from('societies').insert({ name, slug: slugify(name), overview: f.get('overview') }); if (!error) e.target.reset(); done(error ? error.message : 'Society added.')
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

  if (!user) return <main className="wrap"><h1>Staff login</h1><form onSubmit={login} style={{ maxWidth: 360 }}>
    <input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required />
    <button className="btn">Log in</button><p>{msg}</p></form></main>

  const tabs = ['dashboard', 'properties', ...(isAdmin ? ['societies', 'staff', 'leads'] : [])]
  return <main className="wrap">
    <h1>ARA Realty admin</h1>
    <p className="mut">{me?.full_name} · {isAdmin ? 'Super Admin' : 'Staff'} · <a href="#" onClick={async (e) => { e.preventDefault(); await supabase.auth.signOut(); setUser(null); setMe(null) }}>Log out</a></p>
    <div className="tabs">{tabs.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
    {msg && <div className="note">{msg}</div>}

    {tab === 'dashboard' && <div className="stats">
      {[['Total properties', stats.total], ['Published', stats.live], ['Sold', stats.sold], ['Rented', stats.rented], ...(isAdmin ? [['Societies', stats.societies], ['Staff', stats.staff], ['New leads', stats.newLeads], ['Converted leads', stats.converted]] : [])]
        .map(([l, v]: any) => <div className="stat" key={l}><b>{v ?? 0}</b>{l}</div>)}</div>}

    {tab === 'properties' && <>
      <h2>Add property</h2>
      {!socs.length && <div className="note">{isAdmin ? 'No societies yet. Add one in the Societies tab.' : 'No society is assigned to you yet. Ask the administrator to assign one.'}</div>}
      <form onSubmit={addProperty} style={{ maxWidth: 560 }}>
        <input name="title" placeholder="Title, e.g. 3 BHK Apartment" required />
        <select name="society_id" required><option value="">Society</option>{socs.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <select name="purpose"><option value="sale">For sale</option><option value="rent">For rent</option></select>
        <select name="category"><option value="residential">Residential</option><option value="commercial">Commercial</option></select>
        <input name="property_type" placeholder="Type, e.g. Apartment, Builder Floor, Office" required />
        <input name="price" type="number" placeholder="Advertised price (₹)" /><input name="bhk" type="number" placeholder="BHK (if relevant)" /><input name="area" type="number" placeholder="Area (sq ft)" />
        <input name="manager_name" placeholder="Assigned relationship manager" /><textarea name="description" placeholder="Description" rows={4} />
        <label>Photos (first one becomes the cover)</label><input name="photos" type="file" accept="image/*" multiple />
        <select name="status"><option value="draft">Save as draft</option><option value="published">Publish now</option></select>
        <button className="btn">Save property</button></form>
      <h2>Your properties</h2>
      {props.map(p => <div className="row" key={p.id}><a href={'/admin/property/' + p.id}><b>{p.code}</b></a><span>{p.title}</span><span className="mut">{p.societies?.name}</span>
        <select value={p.status} onChange={e => setStatus(p.id, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></div>)}</>}

    {tab === 'societies' && isAdmin && <>
      <h2>Add society</h2><form onSubmit={addSociety} style={{ maxWidth: 560 }}><input name="name" placeholder="Society name" required /><textarea name="overview" placeholder="Overview (optional)" rows={3} /><button className="btn">Add society</button></form>
      <h2>All societies</h2>{socs.map(s => <div className="row" key={s.id}><span>{s.name}</span><span className="mut">{s.active ? 'Active' : 'Inactive'}</span><button className="btn" onClick={() => toggleSociety(s)}>{s.active ? 'Deactivate' : 'Activate'}</button></div>)}</>}

    {tab === 'staff' && isAdmin && <>
      <h2>Create staff account</h2><form onSubmit={addStaff} style={{ maxWidth: 560 }}><input name="name" placeholder="Full name" required /><input name="email" type="email" placeholder="Email" required /><input name="password" type="text" placeholder="Temporary password (8+ characters)" required /><button className="btn">Create staff</button></form>
      <h2>Staff and their societies</h2>{!staff.length && <p className="mut">No staff yet.</p>}
      {staff.map(s => <div key={s.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
        <div className="row" style={{ border: 0 }}><b>{s.full_name}</b><span className="mut">{s.active ? 'Active' : 'Deactivated'}</span><button className="btn" onClick={() => toggleStaff(s)}>{s.active ? 'Deactivate' : 'Reactivate'}</button></div>
        <div className="mut" style={{ fontSize: 14 }}>Can view: {[['can_view_owner', 'Owner details'], ['can_view_tenant', 'Tenant details'], ['can_view_financials', 'Financials']].map(([c, l]) => <label className="chk" key={c}><input type="checkbox" checked={!!s[c]} onChange={async () => { await supabase.from('profiles').update({ [c]: !s[c] }).eq('id', s.id); done('Permission updated.') }} />{l}</label>)}</div>
        {socs.filter(x => x.active).map(x => { const on = assign.some(a => a.staff_id === s.id && a.society_id === x.id); return <label className="chk" key={x.id}><input type="checkbox" checked={on} onChange={() => toggleAssign(s.id, x.id, on)} />{x.name}</label> })}</div>)}</>}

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
