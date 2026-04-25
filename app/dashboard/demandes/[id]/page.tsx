import { getDemande } from '@/lib/actions/demandes'
import { getUser } from '@/lib/actions/auth'
import { notFound } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { statutDemandeLabels, typeDemandeLabels, statutLigneLabels } from '@/lib/types'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'
import Link from 'next/link'
import { ArrowLeft, Check } from 'lucide-react'

const getStatutColor = (statut: string) => {
  switch (statut) {
    case 'en_attente': return 'bg-warning/10 text-warning border-warning/20'
    case 'approuvee': 
    case 'reserve':
    case 'livre':
    case 'restitue':
      return 'bg-success/10 text-success border-success/20'
    case 'refusee':
    case 'refuse':
      return 'bg-destructive/10 text-destructive border-destructive/20'
    case 'partiellement_approuvee':
    case 'transfere':
      return 'bg-accent/10 text-accent border-accent/20'
    default: return 'bg-muted text-muted-foreground'
  }
}

export default async function DemandeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await getUser()
  const demande = await getDemande(id)
  
  if (!demande) {
    notFound()
  }
  
  const canApprove = (user?.role === 'responsable' || user?.role === 'admin') && demande.statut_global === 'en_attente'
  
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/dashboard/demandes">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{demande.code_demande}</h1>
            <Badge className={getStatutColor(demande.statut_global)}>
              {statutDemandeLabels[demande.statut_global]}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Créée le {format(new Date(demande.created_at), 'dd MMMM yyyy à HH:mm', { locale: fr })}
          </p>
        </div>
        {canApprove && (
          <Button asChild>
            <Link href={`/dashboard/demandes/${id}/approuver`}>
              <Check className="mr-2 h-4 w-4" />
              Traiter la demande
            </Link>
          </Button>
        )}
      </div>
      
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Produits demandés</CardTitle>
              <CardDescription>{demande.lignes?.length || 0} article(s)</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produit</TableHead>
                    <TableHead>Série</TableHead>
                    <TableHead className="text-right">Qté demandée</TableHead>
                    <TableHead className="text-right">Qté approuvée</TableHead>
                    <TableHead className="text-center">Statut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {demande.lignes?.map((ligne) => (
                    <TableRow key={ligne.id}>
                      <TableCell className="font-medium">
                        {ligne.produit?.designation || '-'}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-muted-foreground">
                        {ligne.produit?.serial || '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        {ligne.quantite_demandee}
                      </TableCell>
                      <TableCell className="text-right">
                        {ligne.quantite_approuvee ?? '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={getStatutColor(ligne.statut_ligne)}>
                          {statutLigneLabels[ligne.statut_ligne]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
        
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Informations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Type</p>
                <p className="font-medium">{typeDemandeLabels[demande.type_demande]}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Projet</p>
                <p className="font-medium">{demande.projet?.nom || '-'}</p>
                {demande.projet?.code_projet && (
                  <p className="text-sm text-muted-foreground">{demande.projet.code_projet}</p>
                )}
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Opérateur</p>
                <p className="font-medium">{demande.operateur?.nom_complet || '-'}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Date de demande</p>
                <p className="font-medium">
                  {format(new Date(demande.date_demande), 'dd MMMM yyyy', { locale: fr })}
                </p>
              </div>
              {demande.notes && (
                <div>
                  <p className="text-sm text-muted-foreground">Notes</p>
                  <p className="font-medium">{demande.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
          
          {demande.approbateur && (
            <Card>
              <CardHeader>
                <CardTitle>Approbation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Approuvé par</p>
                  <p className="font-medium">{demande.approbateur.nom_complet}</p>
                </div>
                {demande.date_approbation && (
                  <div>
                    <p className="text-sm text-muted-foreground">Date</p>
                    <p className="font-medium">
                      {format(new Date(demande.date_approbation), 'dd MMMM yyyy à HH:mm', { locale: fr })}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
