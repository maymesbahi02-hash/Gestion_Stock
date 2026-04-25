import { getDemandes } from '@/lib/actions/demandes'
import { getUser } from '@/lib/actions/auth'
import { DemandesTable } from '@/components/demandes/demandes-table'
import { DemandesFilters } from '@/components/demandes/demandes-filters'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'

export default async function DemandesPage({
  searchParams,
}: {
  searchParams: Promise<{ statut?: string; type?: string }>
}) {
  const params = await searchParams
  const user = await getUser()
  const demandes = await getDemandes()
  
  // Apply filters
  let filteredDemandes = demandes
  
  if (params.statut) {
    filteredDemandes = filteredDemandes.filter((d) => d.statut_global === params.statut)
  }
  
  if (params.type) {
    filteredDemandes = filteredDemandes.filter((d) => d.type_demande === params.type)
  }
  
  const isOperator = user?.role === 'operateur'
  const canApprove = user?.role === 'responsable' || user?.role === 'admin'
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {isOperator ? 'Mes demandes' : 'Demandes'}
          </h1>
          <p className="text-muted-foreground">
            {filteredDemandes.length} demande(s) trouvée(s)
          </p>
        </div>
        {isOperator && (
          <Button asChild>
            <Link href="/dashboard/demandes/nouvelle">
              <Plus className="mr-2 h-4 w-4" />
              Nouvelle demande
            </Link>
          </Button>
        )}
      </div>
      
      <DemandesFilters
        currentStatut={params.statut}
        currentType={params.type}
      />
      
      <DemandesTable demandes={filteredDemandes} canApprove={canApprove} />
    </div>
  )
}
