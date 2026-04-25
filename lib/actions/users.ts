'use server'

import { createClient } from '@/lib/supabase/server'
import type { User, UserRole } from '@/lib/types'
import { revalidatePath } from 'next/cache'
import { getUser } from './auth'

// Get all users (admin only via RLS)
export async function getUsers(): Promise<User[]> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .order('nom_complet')
  
  if (error) return []
  return data
}

// Get users by role
export async function getUsersByRole(role: UserRole): Promise<User[]> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('role', role)
    .eq('actif', true)
    .order('nom_complet')
  
  if (error) return []
  return data
}

// Update user role (admin only)
export async function updateUserRole(userId: string, newRole: UserRole) {
  const supabase = await createClient()
  const currentUser = await getUser()
  
  if (!currentUser || currentUser.role !== 'admin') {
    return { error: 'Non autorisé' }
  }
  
  const { error } = await supabase
    .from('users')
    .update({ role: newRole })
    .eq('id', userId)
  
  if (error) return { error: error.message }
  
  revalidatePath('/dashboard/admin')
  return { success: true }
}

// Toggle user active status (admin only)
export async function toggleUserActive(userId: string) {
  const supabase = await createClient()
  const currentUser = await getUser()
  
  if (!currentUser || currentUser.role !== 'admin') {
    return { error: 'Non autorisé' }
  }
  
  // Get current status
  const { data: user } = await supabase
    .from('users')
    .select('actif')
    .eq('id', userId)
    .single()
  
  if (!user) return { error: 'Utilisateur non trouvé' }
  
  const { error } = await supabase
    .from('users')
    .update({ actif: !user.actif })
    .eq('id', userId)
  
  if (error) return { error: error.message }
  
  revalidatePath('/dashboard/admin')
  return { success: true }
}

// Assign operator to project
export async function assignOperatorToProject(userId: string, projetId: string) {
  const supabase = await createClient()
  const currentUser = await getUser()
  
  if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'responsable')) {
    return { error: 'Non autorisé' }
  }
  
  const { error } = await supabase
    .from('projet_operateurs')
    .insert({ user_id: userId, projet_id: projetId })
  
  if (error) return { error: error.message }
  
  revalidatePath('/dashboard')
  return { success: true }
}

// Remove operator from project
export async function removeOperatorFromProject(userId: string, projetId: string) {
  const supabase = await createClient()
  const currentUser = await getUser()
  
  if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'responsable')) {
    return { error: 'Non autorisé' }
  }
  
  const { error } = await supabase
    .from('projet_operateurs')
    .delete()
    .eq('user_id', userId)
    .eq('projet_id', projetId)
  
  if (error) return { error: error.message }
  
  revalidatePath('/dashboard')
  return { success: true }
}

// Get operators for a project
export async function getProjectOperators(projetId: string): Promise<User[]> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('projet_operateurs')
    .select('user:users(*)')
    .eq('projet_id', projetId)
  
  if (error) return []
  return data.map(d => d.user as unknown as User)
}
