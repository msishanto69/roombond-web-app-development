import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY!

export async function POST(request: NextRequest) {
  let identifier = ''
  let password = ''

  try {
    const body = await request.json()
    identifier = typeof body.identifier === 'string' ? body.identifier.trim() : ''
    password = typeof body.password === 'string' ? body.password : ''
  } catch {
    return NextResponse.json({ error: 'Enter your Student ID or email and password.' }, { status: 400 })
  }

  if (!identifier || !password || identifier.length > 254 || password.length > 128) {
    return NextResponse.json({ error: 'Enter your Student ID or email and password.' }, { status: 400 })
  }

  const admin = createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const isEmail = identifier.includes('@')
  const lookupField = isEmail ? 'email' : 'student_id'
  const lookupValue = isEmail ? identifier.toLowerCase() : identifier
  const { data: profile, error: profileError } = await admin.from('profiles')
    .select('email,provisioned_by_admin')
    .eq(lookupField, lookupValue)
    .maybeSingle()

  if (profileError || !profile?.email || !profile.provisioned_by_admin) {
    return NextResponse.json({ error: 'Student ID/email or password is incorrect.' }, { status: 401 })
  }

  const email = profile.email

  const cookieStore = await cookies()
  const supabase = createServerClient(supabaseUrl, publishableKey, {
    cookieOptions: { secure: process.env.NODE_ENV === 'production' },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values) => values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)),
    },
  })

  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) {
    return NextResponse.json({ error: 'Student ID/email or password is incorrect.' }, { status: 401 })
  }

  return NextResponse.json({ success: true })
}
