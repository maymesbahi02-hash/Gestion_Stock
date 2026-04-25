import { getUser } from '@/lib/actions/auth'
import { redirect } from 'next/navigation'
import { ImportForm } from '@/components/import/import-form'

export default async function ImportPage() {
  const user = await getUser()
  
  if (!user || (user.role !== 'responsable' && user.role !== 'admin')) {
    redirect('/dashboard')
  }
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Import de données</h1>
        <p className="text-muted-foreground">
          Importez des produits depuis un fichier Excel ou PDF
        </p>
      </div>
      
      <ImportForm />
    </div>
  )
}
