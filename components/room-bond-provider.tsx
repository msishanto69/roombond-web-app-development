'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'

type Profile = { id: string; full_name: string; email: string; student_id: string | null; role: 'student' | 'admin'; trust_score: number }
type RoomBondContextValue = { supabase: ReturnType<typeof createClient>; user: User | null; profile: Profile | null; loading: boolean; refreshProfile: () => Promise<void> }
const RoomBondContext = createContext<RoomBondContextValue | null>(null)

export function RoomBondProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), [])
  const pathname = usePathname()
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const refreshProfile = async () => {
    const { data } = await supabase.auth.getUser()
    setUser(data.user)
    if (data.user) {
      await supabase.rpc('complete_expired_room_bookings')
      const { data: record } = await supabase.from('profiles').select('id,full_name,email,student_id,role,trust_score').eq('id', data.user.id).maybeSingle()
      setProfile(record as Profile | null)
    } else setProfile(null)
  }
  useEffect(() => {
    let active = true
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return
      setUser(data.user)
      if (data.user) {
        await supabase.rpc('complete_expired_room_bookings')
        const { data: record } = await supabase.from('profiles').select('id,full_name,email,student_id,role,trust_score').eq('id', data.user.id).maybeSingle()
        if (active) setProfile(record as Profile | null)
      }
      if (active) setLoading(false)
    })
    const { data: auth } = supabase.auth.onAuthStateChange((_event, session) => {
      setLoading(true)
      setUser(session?.user ?? null)
      if (!session?.user) {
        setProfile(null)
        setLoading(false)
      } else {
        queueMicrotask(() => {
          void refreshProfile().finally(() => setLoading(false))
        })
      }
    })
    return () => { active = false; auth.subscription.unsubscribe() }
  }, [supabase])
  useEffect(() => {
    if (user) void supabase.rpc('complete_expired_room_bookings')
  }, [pathname, supabase, user])

  return <RoomBondContext.Provider value={{ supabase, user, profile, loading, refreshProfile }}>{children}</RoomBondContext.Provider>
}

export function useRoomBond() {
  const context = useContext(RoomBondContext)
  if (!context) throw new Error('useRoomBond must be used inside RoomBondProvider')
  return context
}
