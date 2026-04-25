'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Field, FieldLabel } from '@/components/ui/field'
import { X, Download } from 'lucide-react'
import { useState, useTransition } from 'react'
import type { Projet } from '@/lib/types'

interface JournalFiltersProps {
  projets: Projet[]
  currentProjet?: string
  currentDateDebut?: string
  currentDateFin?: string
}

export function JournalFilters({
  projets,
  currentProjet,
  currentDateDebut,
  currentDateFin,
}: JournalFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  
  const [dateDebut, setDateDebut] = useState(currentDateDebut || '')
  const [dateFin, setDateFin] = useState(currentDateFin || '')
  
  const updateFilters = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    startTransition(() => {
      router.push(`/dashboard/journal?${params.toString()}`)
    })
  }
  
  const applyDateFilters = () => {
    const params = new URLSearchParams(searchParams.toString())
    if (dateDebut) params.set('date_debut', dateDebut)
    else params.delete('date_debut')
    if (dateFin) params.set('date_fin', dateFin)
    else params.delete('date_fin')
    startTransition(() => {
      router.push(`/dashboard/journal?${params.toString()}`)
    })
  }
  
  const clearFilters = () => {
    setDateDebut('')
    setDateFin('')
    startTransition(() => {
      router.push('/dashboard/journal')
    })
  }
  
  const handleExport = async () => {
    const params = new URLSearchParams()
    if (currentDateDebut) params.set('date_debut', currentDateDebut)
    if (currentDateFin) params.set('date_fin', currentDateFin)
    
    window.open(`/api/export/journal?${params.toString()}`, '_blank')
  }
  
  const hasFilters = currentProjet || currentDateDebut || currentDateFin
  
  return (
    <div className="flex flex-wrap items-end gap-4 rounded-lg border bg-card p-4">
      <Field className="w-[200px]">
        <FieldLabel>Projet</FieldLabel>
        <Select
          value={currentProjet || 'all'}
          onValueChange={(v) => updateFilters('projet', v === 'all' ? null : v)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Tous les projets" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les projets</SelectItem>
            {projets.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.nom}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      
      <Field className="w-[160px]">
        <FieldLabel>Date début</FieldLabel>
        <Input
          type="date"
          value={dateDebut}
          onChange={(e) => setDateDebut(e.target.value)}
        />
      </Field>
      
      <Field className="w-[160px]">
        <FieldLabel>Date fin</FieldLabel>
        <Input
          type="date"
          value={dateFin}
          onChange={(e) => setDateFin(e.target.value)}
        />
      </Field>
      
      <Button onClick={applyDateFilters} disabled={isPending}>
        Filtrer
      </Button>
      
      {hasFilters && (
        <Button variant="ghost" onClick={clearFilters} disabled={isPending}>
          <X className="mr-2 h-4 w-4" />
          Effacer
        </Button>
      )}
      
      <div className="ml-auto">
        <Button variant="outline" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" />
          Exporter CSV
        </Button>
      </div>
    </div>
  )
}
