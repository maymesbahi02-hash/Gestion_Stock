'use server'

import { createClient } from '@/lib/supabase/server'
import type { Demande, DemandeLigne, DemandeFormData, TypeDemande, StatutLigne } from '@/lib/types'
import { revalidatePath } from 'next/cache'
import { getUser } from './auth'

// Generate demande code
async function generateDemandeCode(): Promise<string> {
  const supabase = await createClient()
  const { data } = await supabase.rpc('generate_demande_code')
  return data || `DEM-${Date.now()}`
}

// Create a new demande
export async function createDemande(formData: DemandeFormData) {
  const supabase = await createClient()
  const user = await getUser()
  
  if (!user) return { error: 'Non authentifié' }
  
  const code = await generateDemandeCode()
  
  // Create the demande
  const { data: demande, error: demandeError } = await supabase
    .from('demandes')
    .insert({
      code_demande: code,
      projet_id: formData.projet_id,
      operateur_id: user.id,
      type_demande: formData.type_demande,
      notes: formData.notes,
    })
    .select()
    .single()
  
  if (demandeError || !demande) {
    return { error: demandeError?.message || 'Erreur lors de la création' }
  }
  
  // Create the lines
  const lignes = formData.lignes.map(ligne => ({
    demande_id: demande.id,
    produit_id: ligne.produit_id,
    quantite_demandee: ligne.quantite_demandee,
  }))
  
  const { error: lignesError } = await supabase
    .from('demandes_lignes')
    .insert(lignes)
  
  if (lignesError) {
    // Rollback: delete the demande
    await supabase.from('demandes').delete().eq('id', demande.id)
    return { error: lignesError.message }
  }
  
  revalidatePath('/dashboard')
  return { success: true, code }
}

// Get demandes for current user (operators see their own, managers see all)
export async function getDemandes(): Promise<Demande[]> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('demandes')
    .select(`
      *,
      projet:projets(*),
      operateur:users!demandes_operateur_id_fkey(*),
      approbateur:users!demandes_approuve_par_fkey(*),
      lignes:demandes_lignes(
        *,
        produit:produits(*)
      )
    `)
    .order('created_at', { ascending: false })
  
  if (error) return []
  return data as Demande[]
}

// Get single demande with details
export async function getDemande(id: string): Promise<Demande | null> {
  const supabase = await createClient()
  
  const { data, error } = await supabase
    .from('demandes')
    .select(`
      *,
      projet:projets(*),
      operateur:users!demandes_operateur_id_fkey(*),
      approbateur:users!demandes_approuve_par_fkey(*),
      lignes:demandes_lignes(
        *,
        produit:produits(*)
      )
    `)
    .eq('id', id)
    .single()
  
  if (error) return null
  return data as Demande
}

// Approve demande (manager only)
export async function approveDemande(
  id: string, 
  lignesApprouvees: { ligne_id: string; quantite_approuvee: number; approuve: boolean }[]
) {
  const supabase = await createClient()
  const user = await getUser()
  
  if (!user || (user.role !== 'responsable' && user.role !== 'admin')) {
    return { error: 'Non autorisé' }
  }
  
  // Update each line
  for (const ligne of lignesApprouvees) {
    const newStatut: StatutLigne = ligne.approuve ? 'reserve' : 'refuse'
    
    await supabase
      .from('demandes_lignes')
      .update({
        quantite_approuvee: ligne.approuve ? ligne.quantite_approuvee : 0,
        statut_ligne: newStatut,
      })
      .eq('id', ligne.ligne_id)
    
    // If approved, create movement
    if (ligne.approuve && ligne.quantite_approuvee > 0) {
      // Get ligne details for movement
      const { data: ligneData } = await supabase
        .from('demandes_lignes')
        .select('*, demande:demandes(*)')
        .eq('id', ligne.ligne_id)
        .single()
      
      if (ligneData) {
        await supabase.from('journal_mouvements').insert({
          produit_id: ligneData.produit_id,
          demande_ligne_id: ligne.ligne_id,
          type_mouvement: 'sortie',
          quantite_sortie: ligne.quantite_approuvee,
          statut: 'reserve',
          projet_id: ligneData.demande?.projet_id,
          operateur_id: ligneData.demande?.operateur_id,
        })
      }
    }
  }
  
  // Determine global status
  const allApproved = lignesApprouvees.every(l => l.approuve)
  const noneApproved = lignesApprouvees.every(l => !l.approuve)
  
  let statutGlobal: 'approuvee' | 'refusee' | 'partiellement_approuvee'
  if (allApproved) statutGlobal = 'approuvee'
  else if (noneApproved) statutGlobal = 'refusee'
  else statutGlobal = 'partiellement_approuvee'
  
  // Update demande status
  await supabase
    .from('demandes')
    .update({
      statut_global: statutGlobal,
      approuve_par: user.id,
      date_approbation: new Date().toISOString(),
    })
    .eq('id', id)
  
  revalidatePath('/dashboard')
  return { success: true }
}

// Update line status (for workflow: reserve -> transfere -> livre)
export async function updateLigneStatut(ligneId: string, newStatut: StatutLigne) {
  const supabase = await createClient()
  const user = await getUser()
  
  if (!user || (user.role !== 'responsable' && user.role !== 'admin')) {
    return { error: 'Non autorisé' }
  }
  
  // Get current ligne
  const { data: ligne } = await supabase
    .from('demandes_lignes')
    .select('*, demande:demandes(*)')
    .eq('id', ligneId)
    .single()
  
  if (!ligne) return { error: 'Ligne non trouvée' }
  
  // Update ligne status
  await supabase
    .from('demandes_lignes')
    .update({ statut_ligne: newStatut })
    .eq('id', ligneId)
  
  // Update movement status
  await supabase
    .from('journal_mouvements')
    .update({ 
      statut: newStatut as 'reserve' | 'transfere' | 'livre' | 'restitue',
      date_livraison: newStatut === 'livre' ? new Date().toISOString().split('T')[0] : null,
    })
    .eq('demande_ligne_id', ligneId)
  
  revalidatePath('/dashboard')
  return { success: true }
}

// Get pending demandes count
export async function getPendingDemandesCount(): Promise<number> {
  const supabase = await createClient()
  
  const { count } = await supabase
    .from('demandes')
    .select('id', { count: 'exact' })
    .eq('statut_global', 'en_attente')
  
  return count || 0
}
