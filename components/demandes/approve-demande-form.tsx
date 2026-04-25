'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { Demande } from '@/lib/types'
import { typeDemandeLabels } from '@/lib/types'
import { approveDemande } from '@/lib/actions/demandes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Spinner } from '@/components/ui/spinner'
import { AlertCircle, CheckCircle, Check, X } from 'lucide-react'

interface ApproveDemandeFormProps {
  demande: Demande
}

interface LigneApprobation {
  ligne_id: string
  quantite_demandee: number
  quantite_approuvee: number
  approuve: boolean
  produit_designation: string
  produit_serial: string
}

export function ApproveDemandeForm({ demande }: ApproveDemandeFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  
  const [lignes, setLignes] = useState<LigneApprobation[]>(
    demande.lignes?.map((l) => ({
      ligne_id: l.id,
      quantite_demandee: l.quantite_demandee,
      quantite_approuvee: l.quantite_demandee,
      approuve: true,
      produit_designation: l.produit?.designation || '',
      produit_serial: l.produit?.serial || '',
    })) || []
  )
  
  const updateLigne = (index: number, updates: Partial<LigneApprobation>) => {
    setLignes(lignes.map((l, i) => i === index ? { ...l, ...updates } : l))
  }
  
  const approveAll = () => {
    setLignes(lignes.map(l => ({ ...l, approuve: true, quantite_approuvee: l.quantite_demandee })))
  }
  
  const refuseAll = () => {
    setLignes(lignes.map(l => ({ ...l, approuve: false, quantite_approuvee: 0 })))
  }
  
  const handleSubmit = async () => {
    setError(null)
    
    startTransition(async () => {
      const result = await approveDemande(
        demande.id,
        lignes.map(l => ({
          ligne_id: l.ligne_id,
          quantite_approuvee: l.quantite_approuvee,
          approuve: l.approuve,
        }))
      )
      
      if (result.error) {
        setError(result.error)
      } else {
        setSuccess(true)
        setTimeout(() => {
          router.push(`/dashboard/demandes/${demande.id}`)
        }, 1500)
      }
    })
  }
  
  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {success && (
        <Alert className="bg-success/10 text-success border-success/20">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>Demande traitée avec succès</AlertDescription>
        </Alert>
      )}
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Informations de la demande</CardTitle>
            <CardDescription>
              Type: {typeDemandeLabels[demande.type_demande]} | 
              Projet: {demande.projet?.nom || '-'} | 
              Opérateur: {demande.operateur?.nom_complet || '-'}
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Traitement des lignes</CardTitle>
            <CardDescription>Validez ou refusez chaque ligne</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={approveAll}>
              <Check className="mr-2 h-4 w-4" />
              Tout approuver
            </Button>
            <Button variant="outline" size="sm" onClick={refuseAll}>
              <X className="mr-2 h-4 w-4" />
              Tout refuser
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">Valider</TableHead>
                <TableHead>Produit</TableHead>
                <TableHead>Série</TableHead>
                <TableHead className="text-right">Qté demandée</TableHead>
                <TableHead className="w-32">Qté approuvée</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lignes.map((ligne, index) => (
                <TableRow key={ligne.ligne_id} className={!ligne.approuve ? 'opacity-50' : ''}>
                  <TableCell>
                    <Checkbox
                      checked={ligne.approuve}
                      onCheckedChange={(checked) => 
                        updateLigne(index, { 
                          approuve: !!checked,
                          quantite_approuvee: checked ? ligne.quantite_demandee : 0
                        })
                      }
                    />
                  </TableCell>
                  <TableCell className="font-medium">
                    {ligne.produit_designation}
                  </TableCell>
                  <TableCell className="font-mono text-sm text-muted-foreground">
                    {ligne.produit_serial}
                  </TableCell>
                  <TableCell className="text-right">
                    {ligne.quantite_demandee}
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      min={0}
                      max={ligne.quantite_demandee}
                      value={ligne.quantite_approuvee}
                      onChange={(e) => updateLigne(index, { 
                        quantite_approuvee: parseInt(e.target.value) || 0,
                        approuve: parseInt(e.target.value) > 0
                      })}
                      disabled={!ligne.approuve}
                      className="w-24"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          <div className="flex justify-end gap-4 mt-6">
            <Button
              variant="outline"
              onClick={() => router.push(`/dashboard/demandes/${demande.id}`)}
              disabled={isPending}
            >
              Annuler
            </Button>
            <Button onClick={handleSubmit} disabled={isPending}>
              {isPending ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Traitement...
                </>
              ) : (
                'Valider le traitement'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
