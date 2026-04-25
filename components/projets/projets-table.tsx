'use client'

import type { Projet } from '@/lib/types'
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
import { Eye, Users } from 'lucide-react'
import Link from 'next/link'
import { Empty } from '@/components/ui/empty'
import { FolderKanban } from 'lucide-react'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface ProjetsTableProps {
  projets: Projet[]
}

export function ProjetsTable({ projets }: ProjetsTableProps) {
  if (projets.length === 0) {
    return (
      <Empty
        icon={FolderKanban}
        title="Aucun projet"
        description="Créez votre premier projet pour commencer."
      />
    )
  }
  
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Nom</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Créé le</TableHead>
            <TableHead className="w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projets.map((projet) => (
            <TableRow key={projet.id}>
              <TableCell className="font-mono text-sm font-medium">
                {projet.code_projet}
              </TableCell>
              <TableCell className="font-medium">{projet.nom}</TableCell>
              <TableCell className="text-muted-foreground max-w-[200px] truncate">
                {projet.description || '-'}
              </TableCell>
              <TableCell>
                <Badge className={
                  projet.statut === 'actif' 
                    ? 'bg-success/10 text-success border-success/20'
                    : 'bg-muted text-muted-foreground'
                }>
                  {projet.statut === 'actif' ? 'Actif' : 'Clôturé'}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {format(new Date(projet.created_at), 'dd MMM yyyy', { locale: fr })}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" asChild>
                    <Link href={`/dashboard/projets/${projet.id}`}>
                      <Eye className="h-4 w-4" />
                      <span className="sr-only">Voir</span>
                    </Link>
                  </Button>
                  <Button variant="ghost" size="icon" asChild>
                    <Link href={`/dashboard/projets/${projet.id}/operateurs`}>
                      <Users className="h-4 w-4" />
                      <span className="sr-only">Opérateurs</span>
                    </Link>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
