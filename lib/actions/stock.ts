'use server'

import { createClient } from '@/lib/supabase/server'
import type { Produit, StockProduit, Projet, Localisation, DashboardStats } from '@/lib/types'
import { revalidatePath } from 'next/cache'

// Get all products with calculated stock
export async function getProduitsWithStock(): Promise<StockProduit[]> {
  const supabase = await createClient()
  
  // Get all products
  const { data: produits, error } = await supabase
    .from('produits')
    .select('*')
    .order('designation')
  
  if (error || !produits) return []
  
  // Get all movements to calculate stock
  const { data: mouvements } = await supabase
    .from('journal_mouvements')
    .select('produit_id, type_mouvement, quantite_sortie, statut')
  
  // Calculate stock for each product
  return produits.map((produit: Produit) => {
    const productMouvements = mouvements?.filter(m => m.produit_id === produit.id) || []
    
    let quantite_reservee = 0
    let quantite_en_transfert = 0
    let quantite_livree = 0
    
    productMouvements.forEach(m => {
      if (m.type_mouvement === 'sortie') {
        if (m.statut === 'reserve') quantite_reservee += m.quantite_sortie
        else if (m.statut === 'transfere') quantite_en_transfert += m.quantite_sortie
        else if (m.statut === 'livre') quantite_livree += m.quantite_sortie
      }
    })
    
    const quantite_disponible = produit.quantite_initiale - quantite_reservee - quantite_en_transfert - quantite_livree
    
    return {
      ...produit,
      quantite_disponible,
      quantite_reservee,
      quantite_en_transfert,
      quantite_livree,
    }
  })
}

// Get single product with stock
export async function getProduitWithStock(id: string): Promise<StockProduit | null> {
  const produits = await getProduitsWithStock()
  return produits.find(p => p.id === id) || null
}

// Get all projects
export async function getProjets(): Promise<Projet[]> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('projets')
    .select('*')
    .eq('statut', 'actif')
    .order('nom')
  
  if (error) return []
  return data
}

// Get projects assigned to user
export async function getUserProjets(userId: string): Promise<Projet[]> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('projet_operateurs')
    .select('projet:projets(*)')
    .eq('user_id', userId)
  
  if (error) return []
  return data.map(d => d.projet as unknown as Projet).filter(p => p.statut === 'actif')
}

// Get all locations
export async function getLocalisations(): Promise<Localisation[]> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('localisations')
    .select('*')
    .eq('actif', true)
    .order('code')
  
  if (error) return []
  return data
}

// Get dashboard stats
export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient()
  const today = new Date().toISOString().split('T')[0]
  
  const [produitsResult, alerteResult, demandesResult, mouvementsResult] = await Promise.all([
    supabase.from('produits').select('id', { count: 'exact' }),
    supabase.from('produits').select('id', { count: 'exact' }).lt('quantite_initiale', 'seuil_alerte'),
    supabase.from('demandes').select('id', { count: 'exact' }).eq('statut_global', 'en_attente'),
    supabase.from('journal_mouvements').select('id', { count: 'exact' }).eq('date_mouvement', today),
  ])
  
  return {
    totalProduits: produitsResult.count || 0,
    produitsEnAlerte: alerteResult.count || 0,
    demandesEnAttente: demandesResult.count || 0,
    mouvementsAujourdhui: mouvementsResult.count || 0,
  }
}

// Create product (admin/responsable only)
export async function createProduit(data: Omit<Produit, 'id' | 'created_at'>) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('produits')
    .insert(data)
  
  if (error) return { error: error.message }
  
  revalidatePath('/dashboard')
  return { success: true }
}

// Update product (admin/responsable only)
export async function updateProduit(id: string, data: Partial<Produit>) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('produits')
    .update(data)
    .eq('id', id)
  
  if (error) return { error: error.message }
  
  revalidatePath('/dashboard')
  return { success: true }
}

// Create project (admin/responsable only)
export async function createProjet(data: Omit<Projet, 'id' | 'created_at'>) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('projets')
    .insert(data)
  
  if (error) return { error: error.message }
  
  revalidatePath('/dashboard')
  return { success: true }
}

// Get unique families from products
export async function getFamilles(): Promise<string[]> {
  const supabase = await createClient()
  
  const { data } = await supabase
    .from('produits')
    .select('famille')
    .not('famille', 'is', null)
  
  const families = [...new Set(data?.map(d => d.famille).filter(Boolean))]
  return families as string[]
}
