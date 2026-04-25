import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { exportMouvementsCSV } from '@/lib/actions/journal'

export async function GET(request: Request) {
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
    
    const { searchParams } = new URL(request.url)
    const dateDebut = searchParams.get('date_debut') || undefined
    const dateFin = searchParams.get('date_fin') || undefined
    
    const csv = await exportMouvementsCSV({ date_debut: dateDebut, date_fin: dateFin })
    
    const filename = `journal_mouvements_${new Date().toISOString().split('T')[0]}.csv`
    
    return new NextResponse(csv, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error('[v0] Export error:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
