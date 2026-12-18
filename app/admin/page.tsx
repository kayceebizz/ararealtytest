'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
export default function Admin() {
  const [user, setUser] = useState<any>(null), [msg, setMsg] = useState(''), [socs, setSocs] = useState<any[]>([]), [props, setProps] = useState<any[]>([])
  const load = async () => {
    const { data: s } = await supabase.from('societies').select('id,name').eq('active', true).order('name'); setSocs(s || [])
    const { data: p } = await supabase.from('properties').select('code,title,status').is('deleted_at', null).order('id', { ascending: false }).limit(50); setProps(p || [])
  }
  useEffect(() => { supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); if (data.session) load() }) }, [])
  async function login(e: any) {
    e.preventDefault(); const f = new FormData(e.target)
    const { error } = await supabase.auth.signInWithPassword({ email: f.get('email') as string, password: f.get('password') as string })
    if (error) return setMsg(error.message)
    const { data } = await supabase.auth.getUser(); setUser(data.user); setMsg(''); load()
  }
  async function add(e: any) {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)) as any
    const { error } = await supabase.from('properties').insert({
      title: f.title, purpose: f.purpose, category: f.category, property_type: f.property_type, society_id: Number(f.society_id),
      advertised_price: Number(f.price) || null, bhk: f.bhk ? Number(f.bhk) : null, area_sqft: f.area ? Number(f.area) : null,
      description: f.description, manager_name: f.manager_name, status: f.status, created_by: user.id })
    if (error) return setMsg('Could not save: ' + error.message)
    setMsg('Saved.'); e.target.reset(); load()
  }
  if (!user) return <main className="wrap"><h1>Staff login</h1><form onSubmit={login} style={{ maxWidth: 360 }}>
    <input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required />
    <button className="btn">Log in</button><p>{msg}</p></form></main>
  return <main className="wrap"><h1>Add property</h1>
    <button className="btn" onClick={async () => { await supabase.auth.signOut(); setUser(null) }}>Log out</button>
    <form onSubmit={add} style={{ maxWidth: 560, marginTop: 16 }}>
      <input name="title" placeholder="Title, e.g. 3 BHK Apartment" required />
      <select name="society_id" required><option value="">Society</option>{socs.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      <select name="purpose"><option value="sale">For sale</option><option value="rent">For rent</option></select>
      <select name="category"><option value="residential">Residential</option><option value="commercial">Commercial</option></select>
      <input name="property_type" placeholder="Type, e.g. Apartment, Builder Floor, Office" required />
      <input name="price" type="number" placeholder="Advertised price (₹)" />
      <input name="bhk" type="number" placeholder="BHK (if relevant)" /><input name="area" type="number" placeholder="Area (sq ft)" />
      <input name="manager_name" placeholder="Assigned relationship manager" />
      <textarea name="description" placeholder="Description" rows={4} />
      <select name="status"><option value="draft">Save as draft</option><option value="published">Publish now</option></select>
      <button className="btn">Save property</button> <span>{msg}</span></form>
    <h2>Properties you can access</h2>{props.map(p => <p key={p.code}>{p.code} · {p.title} · {p.status}</p>)}</main>
}
