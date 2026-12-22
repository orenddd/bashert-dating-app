'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { fetchProfile, setProfileApproval, deleteUserAccount, incrementProfileViews } from '@/lib/api/profiles'
import { SendMessageDialog } from '@/components/profile/SendMessageDialog'
import { ProfileStory, PROFILE_BG } from '@/components/profile/ProfileStory'
import { X, CheckCircle2, Trash2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAuth } from '@/components/shared/AuthProvider'
import type { DbProfile, DbPhoto } from '@/lib/types/database'

const APPROVAL_LABELS: Record<string, { label: string; className: string }> = {
  pending: { label: 'ממתין לאישור', className: 'bg-yellow-100 text-yellow-800' },
  approved: { label: 'מאושר', className: 'bg-emerald-100 text-emerald-800' },
  rejected: { label: 'נדחה', className: 'bg-red-100 text-red-700' },
}

export default function ProfilePage() {
  const { user } = useAuth()
  const params = useParams()
  const router = useRouter()
  const userId = params.userId as string

  const isOwnProfile = !!user && userId === user.id
  const isAdmin = (user?.profile as unknown as Record<string, unknown>)?.is_admin === true
  const me = user?.profile as unknown as DbProfile | undefined

  const [profile, setProfile] = useState<DbProfile | null>(null)
  const [photos, setPhotos] = useState<DbPhoto[]>([])
  const [loading, setLoading] = useState(true)
  const [messagingOpen, setMessagingOpen] = useState(false)
  const [adminBusy, setAdminBusy] = useState(false)

  useEffect(() => {
    fetchProfile(userId).then(data => {
      if (data) {
        setProfile(data.profile)
        setPhotos(data.photos)
      }
      setLoading(false)
    })
  }, [userId])

  // ספירת צפייה; השרת מתעלם מצפייה עצמית ומצפיות של מנהלים
  const viewerId = user?.id
  useEffect(() => {
    if (viewerId && viewerId !== userId) void incrementProfileViews(userId).catch(() => {})
  }, [viewerId, userId])

  // הגילוי פתוח כרגע למנהלים בלבד — משתמש רגיל מגיע לכאן מההודעות
  const exitHref = isOwnProfile ? '/profile/me' : isAdmin ? '/discover' : '/messages'

  if (loading) {
    return (
      <div className={cn(PROFILE_BG, 'min-h-screen animate-pulse')}>
        <div className="max-w-2xl mx-auto">
          <div className="h-16 bg-[#0A1233]" />
          <div className="m-4 aspect-[3/4] bg-[#16244F] rounded-3xl" />
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="p-8 text-center">
        <p className="text-[#171411] mb-4">פרופיל לא נמצא</p>
        <Button asChild variant="outline" className="rounded-2xl">
          <Link href="/profile/me">חזור לפרופיל שלי</Link>
        </Button>
      </div>
    )
  }

  const handleAdminApproval = async (status: 'approved' | 'rejected') => {
    setAdminBusy(true)
    const ok = await setProfileApproval(profile.user_id, status)
    setAdminBusy(false)
    if (ok) {
      setProfile(prev => prev ? { ...prev, approval_status: status } : prev)
      toast.success(status === 'approved' ? '✅ הפרופיל אושר' : 'הפרופיל נדחה')
    } else {
      toast.error('שגיאה בעדכון סטטוס האישור')
    }
  }

  const handleAdminDelete = async () => {
    const name = `${profile.first_name} ${profile.last_name}`.trim()
    if (!window.confirm(`למחוק לצמיתות את המשתמש ${name}? כל הנתונים, ההודעות והתמונות יימחקו. אין דרך לשחזר.`)) return
    setAdminBusy(true)
    const res = await deleteUserAccount(profile.user_id)
    setAdminBusy(false)
    if (res.ok) {
      toast.success('המשתמש נמחק לצמיתות')
      router.replace('/admin')
    } else {
      toast.error(res.error ?? 'שגיאה במחיקת המשתמש')
    }
  }

  return (
    <div className={cn(PROFILE_BG, 'min-h-screen -mb-20 pb-24 md:mb-0 md:pb-6')}>
      <ProfileStory
        profile={profile}
        photos={photos}
        viewer={me}
        isOwnProfile={isOwnProfile}
        onBack={() => router.push(exitHref)}
        onMessage={isOwnProfile ? undefined : () => setMessagingOpen(true)}
        onSkip={isOwnProfile ? undefined : () => router.push(exitHref)}
      >
        {/* Admin bar */}
        {isAdmin && !isOwnProfile && (
          <div className="bg-white border border-[#E5E5E5] rounded-2xl p-3 flex items-center gap-2 flex-wrap text-[#171411]">
            <div className="flex items-center gap-2 me-auto">
              <ShieldCheck className="w-4 h-4 text-[#7C3AED]" />
              <span className="text-sm font-bold">ניהול</span>
              <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium',
                APPROVAL_LABELS[profile.approval_status]?.className ?? 'bg-gray-100 text-gray-600')}>
                {APPROVAL_LABELS[profile.approval_status]?.label ?? profile.approval_status}
              </span>
            </div>
            {profile.approval_status !== 'approved' && (
              <button
                onClick={() => handleAdminApproval('approved')}
                disabled={adminBusy}
                className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />אשר
              </button>
            )}
            {profile.approval_status !== 'rejected' && (
              <button
                onClick={() => handleAdminApproval('rejected')}
                disabled={adminBusy}
                className="h-9 px-4 rounded-xl border border-[#E5E5E5] text-[#B8472A] hover:bg-red-50 text-sm font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <X className="w-4 h-4" />דחה
              </button>
            )}
            <button
              onClick={handleAdminDelete}
              disabled={adminBusy}
              className="h-9 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />מחק משתמש
            </button>
          </div>
        )}
      </ProfileStory>

      <SendMessageDialog
        open={messagingOpen}
        onClose={() => setMessagingOpen(false)}
        profile={profile}
        photos={photos}
      />
    </div>
  )
}
