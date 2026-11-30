import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY!
const adminClient = () => createSupabaseClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })

async function getAdminClient() {
  const sessionClient = await createClient()
  const { data: { user } } = await sessionClient.auth.getUser()
  if (!user) return null
  const { data: authorized, error: authorizationError } = await sessionClient.rpc('is_roombond_authorized_password_session')
  if (authorizationError || authorized !== true) return null

  const admin = adminClient()
  const { data: profile } = await admin.from('profiles')
    .select('role,provisioned_by_admin')
    .eq('id', user.id)
    .maybeSingle()
  return profile?.role === 'admin' && profile.provisioned_by_admin ? admin : null
}

export async function GET() {
  const admin = await getAdminClient()
  if (!admin) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })

  const { data, error } = await admin.from('profiles')
    .select('id,student_id,full_name,email,role')
    .order('role').order('student_id')
  if (error) return NextResponse.json({ error: 'Could not load users.' }, { status: 500 })
  return NextResponse.json({ users: data || [] })
}

export async function POST(request: NextRequest) {
  const admin = await getAdminClient()
  if (!admin) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })

  let input: { studentId?: unknown; fullName?: unknown; password?: unknown; role?: unknown }
  try {
    input = await request.json()
  } catch {
    return NextResponse.json({ error: 'Enter all required user details.' }, { status: 400 })
  }

  const studentId = typeof input.studentId === 'string' ? input.studentId.trim() : ''
  const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : ''
  const password = typeof input.password === 'string' ? input.password : ''
  const role = input.role === 'admin' ? 'admin' : input.role === 'student' ? 'student' : null

  if (!/^[A-Za-z0-9_-]{3,32}$/.test(studentId) || fullName.length < 2 || fullName.length > 120 || password.length < 6 || password.length > 128 || !role) {
    return NextResponse.json({ error: 'Use a 3–32 character Student ID, full name, and password of at least 6 characters.' }, { status: 400 })
  }

  const email = `${studentId.toLowerCase()}@roombond.test`
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { roombond_admin_created: true },
    user_metadata: { full_name: fullName, student_id: studentId },
  })

  if (createError || !created.user) {
    return NextResponse.json({ error: createError?.code === 'email_exists' ? 'That Student ID is already in use.' : 'Could not create the user. Check that the Student ID is unique.' }, { status: 409 })
  }

  const { error: profileError } = await admin.from('profiles').upsert({
    id: created.user.id,
    student_id: studentId,
    full_name: fullName,
    email,
    role,
    provisioned_by_admin: true,
  }, { onConflict: 'id' })

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id)
    return NextResponse.json({ error: 'Could not save the user profile.' }, { status: 500 })
  }

  return NextResponse.json({ user: { id: created.user.id, student_id: studentId, full_name: fullName, email, role } }, { status: 201 })
}
