'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { photoObjectPosition } from '@/lib/faceDetection'
import type { DbPhoto } from '@/lib/types/database'

// פס דק ודביק: שורה אחת עם שם, גיל, מיקום וסטטוס, והתמונה בצד.
// הקומפוננטה מרנדרת "חיישן" (sentinel) שיש למקם מתחת לשם שבעמוד —
// כשהוא עובר מעל קצה המסך, הפס נשלף מלמעלה.
export function StickyNameBar({
  text,
  photo,
  onBack,
}: {
  text: string
  photo?: DbPhoto | null
  onBack?: () => void
}) {
  const { isRTL } = useTranslation()
  const BackChevron = isRTL ? ChevronRight : ChevronLeft
  const sentinelRef = useRef<HTMLDivElement>(null)
  const [show, setShow] = useState(false)

  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => setShow(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <div ref={sentinelRef} aria-hidden className="h-px -mt-px" />
      <div
        inert={!show}
        className={cn(
          'fixed top-0 inset-x-0 md:ms-64 z-40 transition-all duration-200 bg-[#0A1233] border-b border-[#2E4380]/70 pt-[env(safe-area-inset-top)]',
          show ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
        )}
      >
        <div className="max-w-2xl mx-auto px-4 h-10 flex items-center gap-2">
          {onBack && (
            <button onClick={onBack} aria-label="חזרה" className="-ms-2 w-9 h-10 flex items-center justify-center shrink-0 text-white">
              <BackChevron className="w-5 h-5" />
            </button>
          )}
          <span className="flex-1 min-w-0 truncate text-sm font-bold text-white">{text}</span>
          {photo && (
            <img
              src={photo.url}
              alt=""
              className="w-8 h-8 rounded-full object-cover border border-[#F2C76A] shrink-0"
              style={{ objectPosition: photoObjectPosition(photo) }}
            />
          )}
        </div>
      </div>
    </>
  )
}
