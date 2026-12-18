import { supabase } from '@/lib/supabase'
export const dynamic = 'force-dynamic'
export default async function sitemap() {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com'
  const { data: s } = await supabase.from('societies').select('slug').eq('active', true)
  const { data: p } = await supabase.from('properties').select('code').eq('status', 'published')
  return [{ url: base }, ...(s || []).map((x: any) => ({ url: `${base}/societies/${x.slug}` })), ...(p || []).map((x: any) => ({ url: `${base}/property/${x.code}` }))]
}
