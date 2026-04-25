import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    
    // Check authentication
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
    }
    
    // Check role
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()
    
    if (!profile || (profile.role !== 'responsable' && profile.role !== 'admin')) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
    }
    
    const body = await request.json()
    const { produits } = body
    
    if (!produits || !Array.isArray(produits)) {
      return NextResponse.json({ error: 'Données invalides' }, { status: 400 })
    }
    
    // Insert products one by one to handle duplicates
    let imported = 0
    const errors: string[] = []
    
    for (const produit of produits) {
      const { error } = await supabase
        .from('produits')
        .insert({
          serial: produit.serial,
          designation: produit.designation,
          ref_segitec: produit.ref_segitec || null,
          ref_fournisseur: produit.ref_fournisseur || null,
          famille: produit.famille || null,
          localisation: produit.localisation || null,
          quantite_initiale: produit.quantite_initiale,
          seuil_alerte: produit.seuil_alerte || 5,
          unite: produit.unite || 'pcs',
        })
      
      if (error) {
        if (error.code === '23505') {
          errors.push(`Série ${produit.serial} déjà existante`)
        } else {
          errors.push(`${produit.serial}: ${error.message}`)
        }
      } else {
        imported++
      }
    }
    
    return NextResponse.json({
      imported,
      errors,
      total: produits.length,
    })
  } catch (error) {
    console.error('[v0] Import error:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
