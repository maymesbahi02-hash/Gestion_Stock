'use client'

import type { Demande } from '@/lib/types'
import { statutDemandeLabels, typeDemandeLabels } from '@/lib/types'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Eye, Check } from 'lucide-react'
import Link from 'next/link'
import { Empty } from '@/components/ui/empty'
import { ClipboardList } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface DemandesTableProps {
  demandes: Demande[]
  canApprove: boolean
}

const getStatutColor = (statut: string) => {
  switch (statut) {
    case 'en_attente': return 'bg-warning/10 text-warning border-warning/20'
    case 'approuvee': return 'bg-success/10 text-success border-success/20'
    case 'refusee': return 'bg-destructive/10 text-destructive border-destructive/20'
    case 'partiellement_approuvee': return 'bg-accent/10 text-accent border-accent/20'
    default: return 'bg-muted text-muted-foreground'
  }
}

export function DemandesTable({ demandes, canApprove }: DemandesTableProps) {
  if (demandes.length === 0) {
    return (
      <Empty
        icon={ClipboardList}
        title="Aucune demande"
        description="Aucune demande ne correspond à vos critères."
      />
    )
  }
  
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Projet</TableHead>
            <TableHead>Opérateur</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Articles</TableHead>
            <TableHead className="text-center">Statut</TableHead>
            <TableHead className="w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {demandes.map((demande) => (
            <TableRow key={demande.id}>
              <TableCell className="font-mono text-sm font-medium">
                {demande.code_demande}
              </TableCell>
              <TableCell>
                <Badge variant="outline">
                  {typeDemandeLabels[demande.type_demande]}
                </Badge>
              </TableCell>
              <TableCell>{demande.projet?.nom || '-'}</TableCell>
              <TableCell className="text-muted-foreground">
                {demande.operateur?.nom_complet || '-'}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {format(new Date(demande.date_demande), 'dd MMM yyyy', { locale: fr })}
              </TableCell>
              <TableCell className="text-center">
                {demande.lignes?.length || 0}
              </TableCell>
              <TableCell className="text-center">
                <Badge className={getStatutColor(demande.statut_global)}>
                  {statutDemandeLabels[demande.statut_global]}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" asChild>
                    <Link href={`/dashboard/demandes/${demande.id}`}>
                      <Eye className="h-4 w-4" />
                      <span className="sr-only">Voir</span>
                    </Link>
                  </Button>
                  {canApprove && demande.statut_global === 'en_attente' && (
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/dashboard/demandes/${demande.id}/approuver`}>
                        <Check className="h-4 w-4" />
                        <span className="sr-only">Approuver</span>
                      </Link>
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
