import { getUser } from '@/lib/actions/auth'
import { getProjets } from '@/lib/actions/stock'
import { redirect } from 'next/navigation'
import { ProjetsTable } from '@/components/projets/projets-table'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'

export default async function ProjetsPage() {
  const user = await getUser()
  
  if (!user || (user.role !== 'responsable' && user.role !== 'admin')) {
    redirect('/dashboard')
  }
  
  const projets = await getProjets()
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projets</h1>
          <p className="text-muted-foreground">
            Gérez les projets et leurs opérateurs
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/projets/nouveau">
            <Plus className="mr-2 h-4 w-4" />
            Nouveau projet
          </Link>
        </Button>
      </div>
      
      <ProjetsTable projets={projets} />
    </div>
  )
}
