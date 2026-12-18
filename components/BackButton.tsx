'use client'
import { useRouter } from 'next/navigation'
export default function BackButton({ href = '/', label = 'Back' }: { href?: string; label?: string }) {
  const router = useRouter()
  return <button type="button" className="back" onClick={() => (window.history.length > 1 ? router.back() : router.push(href))}>← {label}</button>
}
