'use client'

import { useState, useTransition, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Upload, FileSpreadsheet, FileText, AlertCircle, CheckCircle, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import * as XLSX from 'xlsx'

interface ParsedProduct {
  serial: string
  designation: string
  ref_segitec?: string
  ref_fournisseur?: string
  famille?: string
  localisation?: string
  quantite_initiale: number
  seuil_alerte?: number
  unite?: string
  valid: boolean
  errors: string[]
}

export function ImportForm() {
  const [isPending, startTransition] = useTransition()
  const [file, setFile] = useState<File | null>(null)
  const [parsedData, setParsedData] = useState<ParsedProduct[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const uploadedFile = acceptedFiles[0]
    if (!uploadedFile) return
    
    setFile(uploadedFile)
    setError(null)
    setSuccess(null)
    setParsedData([])
    
    if (uploadedFile.name.endsWith('.xlsx') || uploadedFile.name.endsWith('.xls')) {
      parseExcel(uploadedFile)
    } else if (uploadedFile.name.endsWith('.pdf')) {
      setError('Le support PDF est en développement. Veuillez utiliser un fichier Excel.')
    } else {
      setError('Format de fichier non supporté. Utilisez un fichier Excel (.xlsx, .xls)')
    }
  }, [])
  
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
  })
  
  const parseExcel = async (excelFile: File) => {
    try {
      const data = await excelFile.arrayBuffer()
      const workbook = XLSX.read(data)
      const sheetName = workbook.SheetNames[0]
      const sheet = workbook.Sheets[sheetName]
      const jsonData = XLSX.utils.sheet_to_json(sheet)
      
      const products: ParsedProduct[] = jsonData.map((row: Record<string, unknown>) => {
        const errors: string[] = []
        
        // Map columns (flexible naming)
        const serial = String(row['Serial'] || row['serial'] || row['SERIAL'] || row['Série'] || '')
        const designation = String(row['Designation'] || row['designation'] || row['DESIGNATION'] || row['Désignation'] || '')
        const quantite = Number(row['Quantite'] || row['quantite'] || row['QUANTITE'] || row['Quantité'] || row['Qté'] || 0)
        
        if (!serial) errors.push('Série manquante')
        if (!designation) errors.push('Désignation manquante')
        if (quantite <= 0) errors.push('Quantité invalide')
        
        return {
          serial,
          designation,
          ref_segitec: String(row['Ref_Segitec'] || row['ref_segitec'] || row['REF_SEGITEC'] || row['Référence SEGITEC'] || ''),
          ref_fournisseur: String(row['Ref_Fournisseur'] || row['ref_fournisseur'] || row['REF_FOURNISSEUR'] || row['Référence Fournisseur'] || ''),
          famille: String(row['Famille'] || row['famille'] || row['FAMILLE'] || ''),
          localisation: String(row['Localisation'] || row['localisation'] || row['LOCALISATION'] || ''),
          quantite_initiale: quantite,
          seuil_alerte: Number(row['Seuil_Alerte'] || row['seuil_alerte'] || row['SEUIL_ALERTE'] || row['Seuil'] || 5),
          unite: String(row['Unite'] || row['unite'] || row['UNITE'] || row['Unité'] || 'pcs'),
          valid: errors.length === 0,
          errors,
        }
      })
      
      setParsedData(products)
      
      const validCount = products.filter(p => p.valid).length
      if (validCount === 0) {
        setError('Aucune ligne valide trouvée. Vérifiez le format du fichier.')
      }
    } catch (err) {
      console.error('[v0] Error parsing Excel:', err)
      setError('Erreur lors de la lecture du fichier Excel')
    }
  }
  
  const handleImport = async () => {
    const validProducts = parsedData.filter(p => p.valid)
    if (validProducts.length === 0) return
    
    setImporting(true)
    setError(null)
    
    try {
      const response = await fetch('/api/import/produits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ produits: validProducts }),
      })
      
      const result = await response.json()
      
      if (!response.ok) {
        setError(result.error || 'Erreur lors de l\'import')
      } else {
        setSuccess(`${result.imported} produit(s) importé(s) avec succès`)
        setParsedData([])
        setFile(null)
      }
    } catch (err) {
      console.error('[v0] Import error:', err)
      setError('Erreur lors de l\'import')
    } finally {
      setImporting(false)
    }
  }
  
  const clearFile = () => {
    setFile(null)
    setParsedData([])
    setError(null)
    setSuccess(null)
  }
  
  const validCount = parsedData.filter(p => p.valid).length
  const invalidCount = parsedData.filter(p => !p.valid).length
  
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
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}
      
      <Card>
        <CardHeader>
          <CardTitle>Télécharger un fichier</CardTitle>
          <CardDescription>
            Formats supportés: Excel (.xlsx, .xls). Le fichier doit contenir les colonnes: Serial, Designation, Quantite
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!file ? (
            <div
              {...getRootProps()}
              className={cn(
                'flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-12 transition-colors cursor-pointer',
                isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'
              )}
            >
              <input {...getInputProps()} />
              <Upload className="h-10 w-10 text-muted-foreground mb-4" />
              <p className="text-lg font-medium">
                {isDragActive ? 'Déposez le fichier ici' : 'Glissez-déposez un fichier'}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                ou cliquez pour sélectionner
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div className="flex items-center gap-3">
                {file.name.endsWith('.pdf') ? (
                  <FileText className="h-8 w-8 text-destructive" />
                ) : (
                  <FileSpreadsheet className="h-8 w-8 text-success" />
                )}
                <div>
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} Ko
                  </p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={clearFile}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      
      {parsedData.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Aperçu des données</CardTitle>
              <CardDescription>
                {validCount} ligne(s) valide(s), {invalidCount} erreur(s)
              </CardDescription>
            </div>
            <Button onClick={handleImport} disabled={importing || validCount === 0}>
              {importing ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Import en cours...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Importer {validCount} produit(s)
                </>
              )}
            </Button>
          </CardHeader>
          <CardContent>
            <div className="max-h-96 overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">Statut</TableHead>
                    <TableHead>Série</TableHead>
                    <TableHead>Désignation</TableHead>
                    <TableHead>Famille</TableHead>
                    <TableHead>Localisation</TableHead>
                    <TableHead className="text-right">Quantité</TableHead>
                    <TableHead>Erreurs</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {parsedData.slice(0, 100).map((product, index) => (
                    <TableRow key={index} className={!product.valid ? 'bg-destructive/5' : ''}>
                      <TableCell>
                        {product.valid ? (
                          <CheckCircle className="h-4 w-4 text-success" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-destructive" />
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">{product.serial || '-'}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{product.designation || '-'}</TableCell>
                      <TableCell>{product.famille || '-'}</TableCell>
                      <TableCell>{product.localisation || '-'}</TableCell>
                      <TableCell className="text-right">{product.quantite_initiale}</TableCell>
                      <TableCell className="text-destructive text-sm">
                        {product.errors.join(', ')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {parsedData.length > 100 && (
              <p className="text-sm text-muted-foreground mt-2 text-center">
                Affichage limité aux 100 premières lignes
              </p>
            )}
          </CardContent>
        </Card>
      )}
      
      <Card>
        <CardHeader>
          <CardTitle>Format attendu</CardTitle>
          <CardDescription>Exemple de structure du fichier Excel</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Serial *</TableHead>
                  <TableHead>Designation *</TableHead>
                  <TableHead>Quantite *</TableHead>
                  <TableHead>Famille</TableHead>
                  <TableHead>Localisation</TableHead>
                  <TableHead>Ref_Segitec</TableHead>
                  <TableHead>Seuil_Alerte</TableHead>
                  <TableHead>Unite</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-mono">SN-001</TableCell>
                  <TableCell>Câble RJ45 Cat6</TableCell>
                  <TableCell>100</TableCell>
                  <TableCell>Câblage</TableCell>
                  <TableCell>Entrepôt A</TableCell>
                  <TableCell>REF-CAB-001</TableCell>
                  <TableCell>10</TableCell>
                  <TableCell>m</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            * Colonnes obligatoires
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
