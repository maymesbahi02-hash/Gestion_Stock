import { getDemande } from '@/lib/actions/demandes'
import { getUser } from '@/lib/actions/auth'
import { notFound, redirect } from 'next/navigation'
import { ApproveDemandeForm } from '@/components/demandes/approve-demande-form'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default async function ApproveDemandePageWrapper({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await getUser()
  
  if (!user || (user.role !== 'responsable' && user.role !== 'admin')) {
    redirect('/dashboard')
  }
  
  const demande = await getDemande(id)
  
  if (!demande) {
    notFound()
  }
  
  if (demande.statut_global !== 'en_attente') {
    redirect(`/dashboard/demandes/${id}`)
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/dashboard/demandes/${id}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Traiter la demande</h1>
          <p className="text-muted-foreground">{demande.code_demande}</p>
        </div>
      </div>
      
      <ApproveDemandeForm demande={demande} />
    </div>
  )
}
