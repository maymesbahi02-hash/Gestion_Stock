'use client'

import type { JournalMouvement } from '@/lib/types'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Empty } from '@/components/ui/empty'
import { History, ArrowDownCircle, ArrowUpCircle } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface JournalTableProps {
  mouvements: JournalMouvement[]
}

const statutLabels: Record<string, string> = {
  reserve: 'Réservé',
  transfere: 'Transféré',
  livre: 'Livré',
  restitue: 'Restitué',
}

const getStatutColor = (statut?: string) => {
  switch (statut) {
    case 'reserve': return 'bg-warning/10 text-warning border-warning/20'
    case 'transfere': return 'bg-accent/10 text-accent border-accent/20'
    case 'livre': return 'bg-success/10 text-success border-success/20'
    case 'restitue': return 'bg-primary/10 text-primary border-primary/20'
    default: return 'bg-muted text-muted-foreground'
  }
}

export function JournalTable({ mouvements }: JournalTableProps) {
  if (mouvements.length === 0) {
    return (
      <Empty
        icon={History}
        title="Aucun mouvement"
        description="Aucun mouvement ne correspond à vos critères."
      />
    )
  }
  
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">Type</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Produit</TableHead>
            <TableHead className="text-right">Quantité</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Projet</TableHead>
            <TableHead>Opérateur</TableHead>
            <TableHead>Source</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {mouvements.map((mouvement) => (
            <TableRow key={mouvement.id}>
              <TableCell>
                {mouvement.type_mouvement === 'entree' ? (
                  <ArrowDownCircle className="h-5 w-5 text-success" />
                ) : (
                  <ArrowUpCircle className="h-5 w-5 text-destructive" />
                )}
              </TableCell>
              <TableCell>
                {format(new Date(mouvement.date_mouvement), 'dd MMM yyyy', { locale: fr })}
              </TableCell>
              <TableCell className="font-medium">
                <div className="max-w-[200px] truncate">
                  {mouvement.produit?.designation || '-'}
                </div>
                <div className="text-xs text-muted-foreground font-mono">
                  {mouvement.produit?.serial}
                </div>
              </TableCell>
              <TableCell className="text-right font-medium">
                {mouvement.type_mouvement === 'entree' ? '+' : '-'}
                {mouvement.quantite_sortie}
              </TableCell>
              <TableCell>
                {mouvement.statut && (
                  <Badge className={getStatutColor(mouvement.statut)}>
                    {statutLabels[mouvement.statut] || mouvement.statut}
                  </Badge>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {mouvement.projet?.nom || '-'}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {mouvement.operateur?.nom_complet || '-'}
              </TableCell>
              <TableCell>
                <Badge variant="outline">
                  {mouvement.source === 'manuel' ? 'Manuel' : 'Demande'}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
