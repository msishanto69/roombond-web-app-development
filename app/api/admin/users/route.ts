import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY!
const adminClient = () => createSupabaseClient(supabaseUrl, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })
const isDuplicateStudentIdError = (error: { code?: string; message?: string } | null | undefined) => {
  const code = error?.code?.toLowerCase()
  const message = error?.message || ''
  return ['email_exists', 'user_already_exists', '23505', 'unique_violation'].includes(code || '')
    || /already\s+(?:been\s+)?(?:registered|exists|in use)|duplicate(?: key)?|unique constraint/i.test(message)
}
const duplicateStudentIdMessage = 'This Student ID already exists. Search Manage Users for it instead of creating a new one.'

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

export async function DELETE(request: NextRequest) {
  const admin = await getAdminClient()
  if (!admin) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })

  const sessionClient = await createClient()
  const { data: { user: actor } } = await sessionClient.auth.getUser()
  if (!actor) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })

  let input: { userId?: unknown }
  try {
    input = await request.json()
  } catch {
    return NextResponse.json({ error: 'Select a user to delete.' }, { status: 400 })
  }

  const targetId = typeof input.userId === 'string' ? input.userId : ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetId)) {
    return NextResponse.json({ error: 'Select a valid user.' }, { status: 400 })
  }
  if (targetId === actor.id) {
    return NextResponse.json({ error: 'You cannot delete your own admin account.' }, { status: 409 })
  }

  const { data: target, error: targetError } = await admin.from('profiles')
    .select('id,full_name,email,student_id,role')
    .eq('id', targetId)
    .maybeSingle()
  if (targetError) return NextResponse.json({ error: 'Could not verify the selected user.' }, { status: 500 })
  if (!target) return NextResponse.json({ error: 'This user no longer exists.' }, { status: 404 })

  const { count: activeBookingCount, error: bookingError } = await admin.from('bookings')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', targetId)
    .in('status', ['requested', 'confirmed', 'checked-in'])
  if (bookingError) return NextResponse.json({ error: 'Could not verify this user’s bookings.' }, { status: 500 })
  if ((activeBookingCount ?? 0) > 0) {
    return NextResponse.json({ error: 'This user has active bookings and cannot be deleted.' }, { status: 409 })
  }

  if (target.role === 'admin') {
    const { count: adminCount, error: adminCountError } = await admin.from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'admin')
    if (adminCountError) return NextResponse.json({ error: 'Could not verify administrator accounts.' }, { status: 500 })
    if ((adminCount ?? 0) <= 1) {
      return NextResponse.json({ error: 'The last remaining admin account cannot be deleted.' }, { status: 409 })
    }
  }

  const { data: audit, error: auditError } = await admin.from('audit_logs').insert({
    user_id: actor.id,
    action: 'user-deleted',
    details: {
      target_user_id: target.id,
      target_full_name: target.full_name,
      target_email: target.email,
      target_student_id: target.student_id,
      target_role: target.role,
    },
  }).select('id').single()
  if (auditError || !audit) return NextResponse.json({ error: 'Could not record this action in the audit log.' }, { status: 500 })

  const { error: deleteError } = await admin.auth.admin.deleteUser(targetId)
  if (deleteError) {
    await admin.from('audit_logs').delete().eq('id', audit.id)
    return NextResponse.json({ error: 'Could not delete this user.' }, { status: 500 })
  }

  return NextResponse.json({ deletedUserId: targetId })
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
  const { data: existingProfile, error: lookupError } = await admin.from('profiles')
    .select('id')
    .eq('student_id', studentId)
    .maybeSingle()
  if (lookupError) return NextResponse.json({ error: 'Could not verify the Student ID.' }, { status: 500 })
  if (existingProfile) return NextResponse.json({ error: duplicateStudentIdMessage }, { status: 409 })

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { roombond_admin_created: true },
    user_metadata: { full_name: fullName, student_id: studentId },
  })

  if (createError || !created.user) {
    return NextResponse.json({
      error: isDuplicateStudentIdError(createError)
        ? duplicateStudentIdMessage
        : 'Could not create the user. Check that the Student ID is unique.',
    }, { status: 409 })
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
    if (isDuplicateStudentIdError(profileError)) {
      return NextResponse.json({ error: duplicateStudentIdMessage }, { status: 409 })
    }
    return NextResponse.json({ error: 'Could not save the user profile.' }, { status: 500 })
  }

  return NextResponse.json({ user: { id: created.user.id, student_id: studentId, full_name: fullName, email, role } }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const admin = await getAdminClient()
  if (!admin) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })

  const sessionClient = await createClient()
  const { data: { user: actor } } = await sessionClient.auth.getUser()
  if (!actor) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })

  let input: { userId?: unknown; password?: unknown }
  try {
    input = await request.json()
  } catch {
    return NextResponse.json({ error: 'Select a user and enter a new password.' }, { status: 400 })
  }

  const targetId = typeof input.userId === 'string' ? input.userId : ''
  const password = typeof input.password === 'string' ? input.password : ''
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(targetId)) {
    return NextResponse.json({ error: 'Select a valid user.' }, { status: 400 })
  }
  if (password.length < 6 || password.length > 128) {
    return NextResponse.json({ error: 'Password must be between 6 and 128 characters.' }, { status: 400 })
  }
  if (targetId === actor.id) {
    return NextResponse.json({ error: 'Use Change Password to update your own password.' }, { status: 409 })
  }

  const { data: target, error: targetError } = await admin.from('profiles')
    .select('id,full_name,email,student_id,role')
    .eq('id', targetId)
    .maybeSingle()
  if (targetError) return NextResponse.json({ error: 'Could not verify the selected user.' }, { status: 500 })
  if (!target) return NextResponse.json({ error: 'This user no longer exists.' }, { status: 404 })

  const { data: audit, error: auditError } = await admin.from('audit_logs').insert({
    user_id: actor.id,
    action: 'user-password-reset',
    details: {
      target_user_id: target.id,
      target_full_name: target.full_name,
      target_email: target.email,
      target_student_id: target.student_id,
      target_role: target.role,
    },
  }).select('id').single()
  if (auditError || !audit) return NextResponse.json({ error: 'Could not record this action in the audit log.' }, { status: 500 })

  const { error: resetError } = await admin.auth.admin.updateUserById(targetId, { password })
  if (resetError) {
    await admin.from('audit_logs').delete().eq('id', audit.id)
    return NextResponse.json({ error: 'Could not update this password.' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
