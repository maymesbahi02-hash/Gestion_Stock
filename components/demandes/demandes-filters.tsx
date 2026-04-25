'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { X } from 'lucide-react'
import { useTransition } from 'react'
import { statutDemandeLabels, typeDemandeLabels } from '@/lib/types'

interface DemandesFiltersProps {
  currentStatut?: string
  currentType?: string
}

export function DemandesFilters({ currentStatut, currentType }: DemandesFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  
  const updateFilters = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    startTransition(() => {
      router.push(`/dashboard/demandes?${params.toString()}`)
    })
  }
  
  const clearFilters = () => {
    startTransition(() => {
      router.push('/dashboard/demandes')
    })
  }
  
  const hasFilters = currentStatut || currentType
  
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-lg border bg-card p-4">
      <Select
        value={currentStatut || 'all'}
        onValueChange={(v) => updateFilters('statut', v === 'all' ? null : v)}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Tous les statuts" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les statuts</SelectItem>
          {Object.entries(statutDemandeLabels).map(([value, label]) => (
            <SelectItem key={value} value={value}>{label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      <Select
        value={currentType || 'all'}
        onValueChange={(v) => updateFilters('type', v === 'all' ? null : v)}
      >
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Tous les types" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les types</SelectItem>
          {Object.entries(typeDemandeLabels).map(([value, label]) => (
            <SelectItem key={value} value={value}>{label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      
      {hasFilters && (
        <Button variant="ghost" onClick={clearFilters} disabled={isPending}>
          <X className="mr-2 h-4 w-4" />
          Effacer
        </Button>
      )}
    </div>
  )
}
