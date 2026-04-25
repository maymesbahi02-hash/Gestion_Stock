'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getSession } from '@/lib/auth/session'
import type { User } from '@/lib/types'

export async function logout() {
  const cookieStore = await cookies()
  cookieStore.delete('session')
  revalidatePath('/', 'layout')
  redirect('/login')
}

export async function getUser(): Promise<User | null> {
  return await getSession()
}

export async function getCurrentUserRole() {
  const user = await getUser()
  return user?.role || null
}
