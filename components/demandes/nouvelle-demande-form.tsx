'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { StockProduit, Projet, TypeDemande } from '@/lib/types'
import { typeDemandeLabels } from '@/lib/types'
import { createDemande } from '@/lib/actions/demandes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Spinner } from '@/components/ui/spinner'
import { Plus, Trash2, AlertCircle, CheckCircle } from 'lucide-react'

interface NouvelleDemandeFormProps {
  produits: StockProduit[]
  projets: Projet[]
  userId: string
}

interface LigneDemande {
  produit_id: string
  quantite_demandee: number
  produit?: StockProduit
}

export function NouvelleDemandeForm({ produits, projets, userId }: NouvelleDemandeFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  
  const [projetId, setProjetId] = useState<string>('')
  const [typeDemande, setTypeDemande] = useState<TypeDemande>('reservation')
  const [notes, setNotes] = useState('')
  const [lignes, setLignes] = useState<LigneDemande[]>([])
  
  const [selectedProduit, setSelectedProduit] = useState<string>('')
  const [quantite, setQuantite] = useState<number>(1)
  
  const addLigne = () => {
    if (!selectedProduit || quantite <= 0) return
    
    const produit = produits.find(p => p.id === selectedProduit)
    if (!produit) return
    
    // Check if already added
    if (lignes.some(l => l.produit_id === selectedProduit)) {
      setError('Ce produit est déjà dans la liste')
      return
    }
    
    // Check quantity
    if (quantite > produit.quantite_disponible) {
      setError(`Quantité disponible: ${produit.quantite_disponible}`)
      return
    }
    
    setLignes([...lignes, { produit_id: selectedProduit, quantite_demandee: quantite, produit }])
    setSelectedProduit('')
    setQuantite(1)
    setError(null)
  }
  
  const removeLigne = (index: number) => {
    setLignes(lignes.filter((_, i) => i !== index))
  }
  
  const handleSubmit = async () => {
    if (!projetId) {
      setError('Veuillez sélectionner un projet')
      return
    }
    
    if (lignes.length === 0) {
      setError('Ajoutez au moins un produit à la demande')
      return
    }
    
    setError(null)
    
    startTransition(async () => {
      const result = await createDemande({
        projet_id: projetId,
        type_demande: typeDemande,
        notes: notes || undefined,
        lignes: lignes.map(l => ({
          produit_id: l.produit_id,
          quantite_demandee: l.quantite_demandee,
        })),
      })
      
      if (result.error) {
        setError(result.error)
      } else {
        setSuccess(`Demande ${result.code} créée avec succès`)
        setTimeout(() => {
          router.push('/dashboard/demandes')
        }, 1500)
      }
    })
  }
  
  const selectedProduitData = produits.find(p => p.id === selectedProduit)
  
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Informations de la demande</CardTitle>
            <CardDescription>Sélectionnez le projet et le type de demande</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            {success && (
              <Alert className="bg-success/10 text-success border-success/20">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>{success}</AlertDescription>
              </Alert>
            )}
            
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel>Projet *</FieldLabel>
                <Select value={projetId} onValueChange={setProjetId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un projet" />
                  </SelectTrigger>
                  <SelectContent>
                    {projets.map((projet) => (
                      <SelectItem key={projet.id} value={projet.id}>
                        {projet.code_projet} - {projet.nom}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              
              <Field>
                <FieldLabel>Type de demande *</FieldLabel>
                <Select value={typeDemande} onValueChange={(v) => setTypeDemande(v as TypeDemande)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(typeDemandeLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            
            <Field>
              <FieldLabel>Notes (optionnel)</FieldLabel>
              <Textarea
                placeholder="Informations complémentaires..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </Field>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Ajouter des produits</CardTitle>
            <CardDescription>Sélectionnez les produits et quantités</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-4 items-end">
              <Field className="flex-1">
                <FieldLabel>Produit</FieldLabel>
                <Select value={selectedProduit} onValueChange={setSelectedProduit}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un produit" />
                  </SelectTrigger>
                  <SelectContent>
                    {produits
                      .filter(p => !lignes.some(l => l.produit_id === p.id))
                      .map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.designation} ({p.quantite_disponible} dispo.)
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </Field>
              
              <Field className="w-32">
                <FieldLabel>Quantité</FieldLabel>
                <Input
                  type="number"
                  min={1}
                  max={selectedProduitData?.quantite_disponible || 999}
                  value={quantite}
                  onChange={(e) => setQuantite(parseInt(e.target.value) || 1)}
                />
              </Field>
              
              <Button onClick={addLigne} disabled={!selectedProduit}>
                <Plus className="mr-2 h-4 w-4" />
                Ajouter
              </Button>
            </div>
            
            {selectedProduitData && (
              <p className="text-sm text-muted-foreground">
                Stock disponible: {selectedProduitData.quantite_disponible} {selectedProduitData.unite}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
      
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Récapitulatif</CardTitle>
            <CardDescription>{lignes.length} produit(s) sélectionné(s)</CardDescription>
          </CardHeader>
          <CardContent>
            {lignes.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Aucun produit ajouté
              </p>
            ) : (
              <div className="space-y-3">
                {lignes.map((ligne, index) => (
                  <div
                    key={ligne.produit_id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{ligne.produit?.designation}</p>
                      <p className="text-sm text-muted-foreground">
                        Qté: {ligne.quantite_demandee} {ligne.produit?.unite}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeLigne(index)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            
            <Button
              className="w-full mt-4"
              onClick={handleSubmit}
              disabled={isPending || lignes.length === 0 || !projetId}
            >
              {isPending ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Création...
                </>
              ) : (
                'Créer la demande'
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
