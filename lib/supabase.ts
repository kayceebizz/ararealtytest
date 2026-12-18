import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { global: { fetch: (u: any, o: any) => fetch(u, { ...o, cache: 'no-store' }) } })
export const WA = process.env.NEXT_PUBLIC_WHATSAPP || '918619577564'
export const rupees = (n: number) => !n ? 'Price on request' : n >= 1e7 ? `₹${(n/1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n/1e5).toFixed(2)} Lac` : `₹${n.toLocaleString('en-IN')}`
export const waLink = (t: string) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`
