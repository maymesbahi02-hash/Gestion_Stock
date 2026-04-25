import { getUser } from '@/lib/actions/auth'
import { getDashboardStats } from '@/lib/actions/stock'
import { getDemandes } from '@/lib/actions/demandes'
import { StatsCards } from '@/components/dashboard/stats-cards'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { statutDemandeLabels, typeDemandeLabels } from '@/lib/types'
import { Plus, ArrowRight } from 'lucide-react'

export default async function DashboardPage() {
  const user = await getUser()
  const stats = await getDashboardStats()
  const demandes = await getDemandes()
  
  // Get recent demandes (last 5)
  const recentDemandes = demandes.slice(0, 5)
  
  const getStatutColor = (statut: string) => {
    switch (statut) {
      case 'en_attente': return 'bg-warning/10 text-warning border-warning/20'
      case 'approuvee': return 'bg-success/10 text-success border-success/20'
      case 'refusee': return 'bg-destructive/10 text-destructive border-destructive/20'
      case 'partiellement_approuvee': return 'bg-accent/10 text-accent border-accent/20'
      default: return 'bg-muted text-muted-foreground'
    }
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-balance">
            Bonjour, {user?.nom_complet?.split(' ')[0]}
          </h1>
          <p className="text-muted-foreground">
            {"Voici un aperçu de l'activité du stock"}
          </p>
        </div>
        {user?.role === 'operateur' && (
          <Button asChild>
            <Link href="/dashboard/demandes/nouvelle">
              <Plus className="mr-2 h-4 w-4" />
              Nouvelle demande
            </Link>
          </Button>
        )}
      </div>
      
      <StatsCards stats={stats} />
      
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Demandes récentes</CardTitle>
              <CardDescription>
                {user?.role === 'operateur' ? 'Vos dernières demandes' : 'Dernières demandes reçues'}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/demandes">
                Voir tout
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentDemandes.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                Aucune demande pour le moment
              </p>
            ) : (
              <div className="space-y-3">
                {recentDemandes.map((demande) => (
                  <Link
                    key={demande.id}
                    href={`/dashboard/demandes/${demande.id}`}
                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{demande.code_demande}</span>
                        <Badge variant="outline" className="text-xs">
                          {typeDemandeLabels[demande.type_demande]}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {demande.projet?.nom || 'Sans projet'} - {demande.lignes?.length || 0} article(s)
                      </p>
                    </div>
                    <Badge className={getStatutColor(demande.statut_global)}>
                      {statutDemandeLabels[demande.statut_global]}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Actions rapides</CardTitle>
            <CardDescription>Accédez rapidement aux fonctionnalités principales</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Button variant="outline" className="justify-start h-auto py-3" asChild>
              <Link href="/dashboard/stock">
                <div className="flex flex-col items-start">
                  <span className="font-medium">Consulter le stock</span>
                  <span className="text-xs text-muted-foreground">Voir tous les produits disponibles</span>
                </div>
              </Link>
            </Button>
            
            {user?.role === 'operateur' && (
              <Button variant="outline" className="justify-start h-auto py-3" asChild>
                <Link href="/dashboard/demandes/nouvelle">
                  <div className="flex flex-col items-start">
                    <span className="font-medium">Créer une demande</span>
                    <span className="text-xs text-muted-foreground">Réservation, transfert ou livraison</span>
                  </div>
                </Link>
              </Button>
            )}
            
            {(user?.role === 'responsable' || user?.role === 'admin') && (
              <>
                <Button variant="outline" className="justify-start h-auto py-3" asChild>
                  <Link href="/dashboard/demandes?statut=en_attente">
                    <div className="flex flex-col items-start">
                      <span className="font-medium">Traiter les demandes</span>
                      <span className="text-xs text-muted-foreground">
                        {stats.demandesEnAttente} demande(s) en attente
                      </span>
                    </div>
                  </Link>
                </Button>
                <Button variant="outline" className="justify-start h-auto py-3" asChild>
                  <Link href="/dashboard/import">
                    <div className="flex flex-col items-start">
                      <span className="font-medium">Importer des données</span>
                      <span className="text-xs text-muted-foreground">PDF ou Excel</span>
                    </div>
                  </Link>
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
