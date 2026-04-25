'use server'

import { createClient } from '@/lib/supabase/server'
import type { JournalMouvement } from '@/lib/types'
import { revalidatePath } from 'next/cache'
import { getUser } from './auth'

// Get all movements
export async function getMouvements(filters?: {
  produit_id?: string
  projet_id?: string
  date_debut?: string
  date_fin?: string
}): Promise<JournalMouvement[]> {
  const supabase = await createClient()
  
  let query = supabase
    .from('journal_mouvements')
    .select(`
      *,
      produit:produits(*),
      projet:projets(*),
      operateur:users(*)
    `)
    .order('created_at', { ascending: false })
  
  if (filters?.produit_id) {
    query = query.eq('produit_id', filters.produit_id)
  }
  if (filters?.projet_id) {
    query = query.eq('projet_id', filters.projet_id)
  }
  if (filters?.date_debut) {
    query = query.gte('date_mouvement', filters.date_debut)
  }
  if (filters?.date_fin) {
    query = query.lte('date_mouvement', filters.date_fin)
  }
  
  const { data, error } = await query
  
  if (error) return []
  return data as JournalMouvement[]
}

// Create manual entry (for purchases/incoming stock)
export async function createEntree(data: {
  produit_id: string
  quantite: number
  bon_commande_ref?: string
  fournisseur?: string
  cout_unitaire?: number
  notes?: string
}) {
  const supabase = await createClient()
  const user = await getUser()
  
  if (!user || (user.role !== 'responsable' && user.role !== 'admin')) {
    return { error: 'Non autorisé' }
  }
  
  // Create the movement
  const { error: mvtError } = await supabase.from('journal_mouvements').insert({
    produit_id: data.produit_id,
    type_mouvement: 'entree',
    quantite_sortie: data.quantite, // Using same field for both entry/exit
    source: 'manuel',
    bon_commande_ref: data.bon_commande_ref,
    fournisseur: data.fournisseur,
    cout_unitaire: data.cout_unitaire,
    notes: data.notes,
    operateur_id: user.id,
  })
  
  if (mvtError) return { error: mvtError.message }
  
  // Update product quantity
  const { data: produit } = await supabase
    .from('produits')
    .select('quantite_initiale')
    .eq('id', data.produit_id)
    .single()
  
  if (produit) {
    await supabase
      .from('produits')
      .update({ quantite_initiale: produit.quantite_initiale + data.quantite })
      .eq('id', data.produit_id)
  }
  
  revalidatePath('/dashboard')
  return { success: true }
}

// Get movements for a specific product
export async function getProductMouvements(produitId: string): Promise<JournalMouvement[]> {
  return getMouvements({ produit_id: produitId })
}

// Get movements for a specific project
export async function getProjectMouvements(projetId: string): Promise<JournalMouvement[]> {
  return getMouvements({ projet_id: projetId })
}

// Export movements to CSV format
export async function exportMouvementsCSV(filters?: {
  date_debut?: string
  date_fin?: string
}): Promise<string> {
  const mouvements = await getMouvements(filters)
  
  const headers = [
    'Date',
    'Type',
    'Produit',
    'Quantité',
    'Statut',
    'Projet',
    'Opérateur',
    'Source',
    'Référence BC',
    'Fournisseur',
    'Coût unitaire',
    'Notes',
  ]
  
  const rows = mouvements.map(m => [
    m.date_mouvement,
    m.type_mouvement,
    m.produit?.designation || '',
    m.quantite_sortie.toString(),
    m.statut || '',
    m.projet?.nom || '',
    m.operateur?.nom_complet || '',
    m.source,
    m.bon_commande_ref || '',
    m.fournisseur || '',
    m.cout_unitaire?.toString() || '',
    m.notes || '',
  ])
  
  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
}
