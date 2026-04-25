'use client'

import type { StockProduit } from '@/lib/types'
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
import { Eye, Edit, AlertTriangle } from 'lucide-react'
import Link from 'next/link'
import { Empty } from '@/components/ui/empty'
import { Package } from 'lucide-react'

interface StockTableProps {
  produits: StockProduit[]
  canManage: boolean
}

export function StockTable({ produits, canManage }: StockTableProps) {
  if (produits.length === 0) {
    return (
      <Empty
        icon={Package}
        title="Aucun produit trouvé"
        description="Ajustez vos filtres ou ajoutez de nouveaux produits au stock."
      />
    )
  }
  
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Désignation</TableHead>
            <TableHead>Série</TableHead>
            <TableHead>Famille</TableHead>
            <TableHead>Localisation</TableHead>
            <TableHead className="text-right">Disponible</TableHead>
            <TableHead className="text-right">Réservé</TableHead>
            <TableHead className="text-right">Transfert</TableHead>
            <TableHead className="text-right">Livré</TableHead>
            <TableHead className="text-center">Statut</TableHead>
            <TableHead className="w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {produits.map((produit) => {
            const isAlerte = produit.quantite_disponible <= produit.seuil_alerte
            
            return (
              <TableRow key={produit.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {isAlerte && (
                      <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                    )}
                    <span className="truncate max-w-[200px]">{produit.designation}</span>
                  </div>
                </TableCell>
                <TableCell className="font-mono text-sm">{produit.serial}</TableCell>
                <TableCell>
                  {produit.famille && (
                    <Badge variant="outline">{produit.famille}</Badge>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {produit.localisation || '-'}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {produit.quantite_disponible} {produit.unite}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {produit.quantite_reservee}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {produit.quantite_en_transfert}
                </TableCell>
                <TableCell className="text-right text-muted-foreground">
                  {produit.quantite_livree}
                </TableCell>
                <TableCell className="text-center">
                  {isAlerte ? (
                    <Badge className="bg-warning/10 text-warning border-warning/20">
                      Alerte
                    </Badge>
                  ) : (
                    <Badge className="bg-success/10 text-success border-success/20">
                      OK
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" asChild>
                      <Link href={`/dashboard/stock/${produit.id}`}>
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">Voir</span>
                      </Link>
                    </Button>
                    {canManage && (
                      <Button variant="ghost" size="icon" asChild>
                        <Link href={`/dashboard/stock/${produit.id}/edit`}>
                          <Edit className="h-4 w-4" />
                          <span className="sr-only">Modifier</span>
                        </Link>
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
