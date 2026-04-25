import { getUser } from '@/lib/actions/auth'
import { getProduitsWithStock, getUserProjets, getProjets } from '@/lib/actions/stock'
import { redirect } from 'next/navigation'
import { NouvelleDemandeForm } from '@/components/demandes/nouvelle-demande-form'

export default async function NouvelleDemandePageWrapper() {
  const user = await getUser()
  
  if (!user) {
    redirect('/login')
  }
  
  const [produits, projets] = await Promise.all([
    getProduitsWithStock(),
    user.role === 'operateur' ? getUserProjets(user.id) : getProjets(),
  ])
  
  // Filter only available products
  const produitsDisponibles = produits.filter(p => p.quantite_disponible > 0)
  
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Nouvelle demande</h1>
        <p className="text-muted-foreground">
          Créez une demande de réservation, transfert ou livraison
        </p>
      </div>
      
      <NouvelleDemandeForm
        produits={produitsDisponibles}
        projets={projets}
        userId={user.id}
      />
    </div>
  )
}
