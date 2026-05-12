'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { RefreshCw } from 'lucide-react'

export function RefreshButton() {
  const router = useRouter()
  const [spinning, setSpinning] = useState(false)

  function handleRefresh() {
    setSpinning(true)
    router.refresh()
    setTimeout(() => setSpinning(false), 1200)
  }

  return (
    <button
      className="btn-ghost"
      onClick={handleRefresh}
      style={{ display: 'flex', alignItems: 'center', gap: 6 }}
    >
      <RefreshCw size={13} style={{ transition: 'transform 0.6s', transform: spinning ? 'rotate(360deg)' : 'rotate(0deg)' }} />
      Refresh
    </button>
  )
}
