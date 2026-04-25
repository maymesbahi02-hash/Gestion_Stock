import { getUser } from '@/lib/actions/auth'
import { getMouvements } from '@/lib/actions/journal'
import { getProjets } from '@/lib/actions/stock'
import { redirect } from 'next/navigation'
import { JournalTable } from '@/components/journal/journal-table'
import { JournalFilters } from '@/components/journal/journal-filters'

export default async function JournalPage({
  searchParams,
}: {
  searchParams: Promise<{ projet?: string; date_debut?: string; date_fin?: string }>
}) {
  const params = await searchParams
  const user = await getUser()
  
  if (!user || (user.role !== 'responsable' && user.role !== 'admin')) {
    redirect('/dashboard')
  }
  
  const [mouvements, projets] = await Promise.all([
    getMouvements({
      projet_id: params.projet,
      date_debut: params.date_debut,
      date_fin: params.date_fin,
    }),
    getProjets(),
  ])
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Journal des mouvements</h1>
        <p className="text-muted-foreground">
          Historique de tous les mouvements de stock
        </p>
      </div>
      
      <JournalFilters
        projets={projets}
        currentProjet={params.projet}
        currentDateDebut={params.date_debut}
        currentDateFin={params.date_fin}
      />
      
      <JournalTable mouvements={mouvements} />
    </div>
  )
}
