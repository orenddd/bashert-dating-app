'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { fetchDiscoverProfiles } from '@/lib/api/profiles'
import { fetchSentRequestsMap, type SentStatusMap } from '@/lib/api/messages'
import { SendMessageDialog } from '@/components/profile/SendMessageDialog'
import { ProfileStory, PROFILE_BG } from '@/components/profile/ProfileStory'
import { ShieldCheck, X, SlidersHorizontal, Search, RefreshCw, PartyPopper } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import type { DbProfile, DbPhoto } from '@/lib/types/database'
import type { SearchFilters } from '@/lib/types/forms'
import { useAuth } from '@/components/shared/AuthProvider'

// ─── Filters ────────────────────────────────────────────────────────────────────

const DEFAULT_FILTERS: Partial<SearchFilters> = {
  age_min: 18, age_max: 70, religious_levels: [], community_backgrounds: [],
  shomer_shabbat_only: false, verified_only: false, has_photos_only: false,
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function DiscoverPage() {
  const { user } = useAuth()
  const router = useRouter()
  const viewerId = user?.id
  const [items, setItems] = useState<{ profile: DbProfile; photos: DbPhoto[] }[]>([])
  const [index, setIndex] = useState(0)
  const [sentMap, setSentMap] = useState<SentStatusMap>({})
  const [loading, setLoading] = useState(true)
  const [filterOpen, setFilterOpen] = useState(false)
  const [filters, setFilters] = useState<Partial<SearchFilters>>(DEFAULT_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState<Partial<SearchFilters>>(DEFAULT_FILTERS)

  // dialog state
  const [dialogOpen, setDialogOpen] = useState(false)

  const loadProfiles = useCallback(async (f: Partial<SearchFilters>) => {
    if (!viewerId) return
    setLoading(true)
    const [data, map] = await Promise.all([fetchDiscoverProfiles(viewerId, f), fetchSentRequestsMap(viewerId)])
    setSentMap(map)
    setItems(data)
    setIndex(0)
    setLoading(false)
  }, [viewerId])

  useEffect(() => { loadProfiles(appliedFilters) }, [loadProfiles, appliedFilters])

  const applyFilters = () => { setAppliedFilters(filters); setFilterOpen(false) }
  const clearFilters = () => { setFilters(DEFAULT_FILTERS); setAppliedFilters(DEFAULT_FILTERS); setFilterOpen(false) }

  const activeFilterCount = [
    appliedFilters.shomer_shabbat_only, appliedFilters.verified_only,
    (appliedFilters.religious_levels?.length ?? 0) > 0,
    (appliedFilters.community_backgrounds?.length ?? 0) > 0,
  ].filter(Boolean).length

  const current = items[index]
  const sent = current ? sentMap[current.profile.user_id] : undefined
  const conversationId = sent?.status === 'accepted' ? sent.conversation_id : null

  const goNext = () => {
    setDialogOpen(false)
    window.scrollTo({ top: 0 })
    setIndex(i => i + 1)
  }

  const handleMessage = () => {
    if (conversationId) router.push(`/messages/${conversationId}`)
    else setDialogOpen(true)
  }

  const headerButton = 'relative gap-1.5 rounded-xl bg-[#16244F] border-[#2E4380] text-white hover:bg-[#1B2B5E] hover:text-white'

  return (
    <div className={cn(PROFILE_BG, 'min-h-screen -mb-20 pb-24 md:mb-0 md:pb-6 text-white')}>
      {/* Header */}
      <div className="max-w-2xl mx-auto px-4 pt-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold">גילוי</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" aria-label="רענון" onClick={() => loadProfiles(appliedFilters)} className={headerButton}>
            <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
          </Button>
          <Button variant="outline" size="sm" onClick={() => setFilterOpen(true)} className={headerButton}>
            <SlidersHorizontal className="w-4 h-4" />מסננים
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -end-1.5 w-4 h-4 bg-[#F2C76A] text-[#16244F] text-[10px] rounded-full flex items-center justify-center font-bold">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="max-w-2xl mx-auto p-4 animate-pulse">
          <div className="aspect-[3/4] bg-[#16244F] rounded-3xl" />
        </div>
      ) : !items.length ? (
        <div className="text-center py-24 px-4">
          <p className="text-4xl mb-4">🔍</p>
          <p className="font-bold text-lg">לא נמצאו פרופילים</p>
          <p className="text-[#B8C4E6] text-sm mt-2 max-w-xs mx-auto">
            כרגע אין פרופילים מאושרים שתואמים אותך. נסה/י לשנות את הסינון או לחזור מאוחר יותר.
          </p>
          <Button variant="outline" onClick={clearFilters} className={cn(headerButton, 'mt-4')}>נקה מסננים</Button>
        </div>
      ) : !current ? (
        <div className="text-center py-24 px-4">
          <PartyPopper className="w-12 h-12 mx-auto text-[#F2C76A] mb-4" />
          <p className="font-bold text-lg">עברת על כל הפרופילים 🎉</p>
          <p className="text-[#B8C4E6] text-sm mt-2">בדוק/י שוב מאוחר יותר — כל הזמן מצטרפים חדשים.</p>
          <Button onClick={() => loadProfiles(appliedFilters)} className="mt-5 rounded-2xl bg-[#F2C76A] hover:bg-[#E5B955] text-[#16244F] font-bold gap-2">
            <RefreshCw className="w-4 h-4" />התחל/י מחדש
          </Button>
        </div>
      ) : (
        <>
          <ProfileStory
            key={current.profile.user_id}
            profile={current.profile}
            photos={current.photos}
            viewer={user?.profile as unknown as DbProfile | undefined}
            onMessage={handleMessage}
            onSkip={goNext}
            messageLabel={conversationId ? 'לשיחה שלכם' : sent?.status === 'pending' ? 'הודעה נשלחה' : undefined}
          />
          {/* הגילוי פתוח למנהלים בלבד — קיצור לאישור/דחייה/מחיקה */}
          <Link
            href={`/profile/${current.profile.user_id}`}
            className="flex items-center justify-center gap-1.5 pb-4 text-sm text-[#B8C4E6] hover:text-white"
          >
            <ShieldCheck className="w-4 h-4" />ניהול הפרופיל
          </Link>
          <SendMessageDialog
            open={dialogOpen}
            onClose={() => setDialogOpen(false)}
            onSent={goNext}
            profile={current.profile}
            photos={current.photos}
          />
        </>
      )}

      {/* Filter Sheet */}
      <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl max-h-[85vh] overflow-y-auto px-4 pb-6">
          <div className="max-w-lg mx-auto">
            <SheetHeader className="mb-4">
              <SheetTitle className="text-center text-base font-bold text-[#0A0A0A]">סינון פרופילים</SheetTitle>
            </SheetHeader>
            <div className="space-y-5">
              <div>
                <Label className="text-sm font-semibold text-[#0A0A0A] mb-2 block">טווח גיל</Label>
                <div className="flex items-center gap-3" dir="ltr">
                  {(['age_min', 'age_max'] as const).map((key, ki) => (
                    <div key={key} className="flex-1 space-y-1">
                      <span className="text-xs text-[#A3A3A3]">{ki === 0 ? 'מ-' : 'עד'}</span>
                      <Select value={String(filters[key])} onValueChange={v => setFilters(f => ({ ...f, [key]: Number(v) }))}>
                        <SelectTrigger className="h-9 rounded-xl border-[#E5E5E5]"><SelectValue /></SelectTrigger>
                        <SelectContent>{Array.from({ length: 53 }, (_, i) => i + 18).map(a => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              </div>
              {[
                { label: 'רמה דתית', key: 'religious_levels' as const, opts: ['hiloni', 'masorti', 'dati_light', 'dati', 'haredi'], labels: { hiloni: 'חילוני', masorti: 'מסורתי', dati_light: 'דתי-לייט', dati: 'דתי', haredi: 'חרדי' } },
                { label: 'רקע קהילתי', key: 'community_backgrounds' as const, opts: ['ashkenazi', 'sephardic', 'mizrahi', 'yemenite', 'mixed'], labels: { ashkenazi: 'אשכנזי', sephardic: 'ספרדי', mizrahi: 'מזרחי', yemenite: 'תימני', mixed: 'מעורב' } },
              ].map(({ label, key, opts, labels }) => (
                <div key={key}>
                  <Label className="text-sm font-semibold text-[#0A0A0A] mb-2 block">{label}</Label>
                  <div className="flex flex-wrap gap-2">
                    {opts.map(o => {
                      const sel = (filters[key] as string[] | undefined)?.includes(o)
                      return (
                        <button key={o} onClick={() => setFilters(f => ({ ...f, [key]: sel ? (f[key] as string[]).filter(x => x !== o) : [...(f[key] as string[] || []), o] }))}
                          className={`px-3 py-1.5 rounded-full text-sm border transition-all ${sel ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]' : 'border-[#E5E5E5] text-[#0A0A0A] hover:border-[#0A0A0A]'}`}>
                          {(labels as unknown as Record<string, string>)[o]}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
              <div className="space-y-3 bg-[#F5F5F5] rounded-2xl p-4">
                {[{ k: 'shomer_shabbat_only', l: 'שומר/ת שבת בלבד' }, { k: 'verified_only', l: 'מאומתים בלבד' }].map(({ k, l }, i, arr) => (
                  <div key={k}>
                    <div className="flex items-center justify-between" dir="ltr">
                      <Switch checked={!!(filters as Record<string, unknown>)[k]} onCheckedChange={v => setFilters(f => ({ ...f, [k]: v }))} />
                      <Label className="text-sm text-[#0A0A0A]">{l}</Label>
                    </div>
                    {i < arr.length - 1 && <div className="h-px bg-[#E5E5E5] mt-3" />}
                  </div>
                ))}
              </div>
              <div className="flex gap-3 pt-1">
                <Button variant="outline" onClick={clearFilters} className="flex-1 rounded-2xl border-[#E5E5E5]"><X className="w-4 h-4 me-1.5" />נקה</Button>
                <Button onClick={applyFilters} className="flex-1 bg-[#0A0A0A] hover:bg-[#222] text-white rounded-2xl"><Search className="w-4 h-4 me-1.5" />הצג תוצאות</Button>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
