import { createClient } from '@supabase/supabase-js'
export const dynamic = 'force-dynamic'
export async function POST(req: Request) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) return Response.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is not set in Vercel.' }, { status: 500 })
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key)
  const token = (req.headers.get('authorization') || '').replace('Bearer ', '')
  const { data: u } = await admin.auth.getUser(token)
  if (!u?.user) return Response.json({ error: 'Not logged in.' }, { status: 401 })
  const { data: me } = await admin.from('profiles').select('role,active').eq('id', u.user.id).maybeSingle()
  if (me?.role !== 'super_admin' || !me.active) return Response.json({ error: 'Only the Super Admin can create staff.' }, { status: 403 })
  const { email, password, full_name } = await req.json()
  if (!email || !password || password.length < 8) return Response.json({ error: 'Enter an email and a password of 8+ characters.' }, { status: 400 })
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } })
  if (error) return Response.json({ error: error.message }, { status: 400 })
  await admin.from('profiles').upsert({ id: data.user.id, full_name: full_name || email, role: 'staff' })
  return Response.json({ ok: true })
}
