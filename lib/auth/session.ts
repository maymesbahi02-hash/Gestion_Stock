import { cookies } from 'next/headers'
import { jwtVerify } from 'jose'
import { createClient } from '@/lib/supabase/server'
import type { User } from '@/lib/types'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'segitec-stock-secret-key-change-in-production'
)

export interface SessionPayload {
  userId: string
  email: string
  role: string
  nom_complet: string
}

export async function getSession(): Promise<User | null> {
  try {
    const cookieStore = await cookies()
    const sessionCookie = cookieStore.get('session')?.value
    
    if (!sessionCookie) {
      return null
    }
    
    // Verify JWT token
    const { payload } = await jwtVerify(sessionCookie, JWT_SECRET)
    const sessionData = payload as unknown as SessionPayload
    
    if (!sessionData.userId) {
      return null
    }
    
    // Fetch fresh user data from database
    const supabase = await createClient()
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', sessionData.userId)
      .eq('actif', true)
      .single()
    
    if (error || !user) {
      return null
    }
    
    return user as User
  } catch (error) {
    console.error('Session error:', error)
    return null
  }
}

export async function requireAuth(): Promise<User> {
  const user = await getSession()
  
  if (!user) {
    throw new Error('Non authentifié')
  }
  
  return user
}

export async function requireRole(roles: string[]): Promise<User> {
  const user = await requireAuth()
  
  if (!roles.includes(user.role)) {
    throw new Error('Accès non autorisé')
  }
  
  return user
}
