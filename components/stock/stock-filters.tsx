'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Search, X } from 'lucide-react'
import { useState, useTransition } from 'react'
import { Field, FieldLabel } from '@/components/ui/field'

interface StockFiltersProps {
  familles: string[]
  localisations: string[]
  currentFamille?: string
  currentLocalisation?: string
  currentSearch?: string
  showAlerte?: boolean
}

export function StockFilters({
  familles,
  localisations,
  currentFamille,
  currentLocalisation,
  currentSearch,
  showAlerte,
}: StockFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [search, setSearch] = useState(currentSearch || '')
  
  const updateFilters = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    startTransition(() => {
      router.push(`/dashboard/stock?${params.toString()}`)
    })
  }
  
  const handleSearch = () => {
    updateFilters('search', search || null)
  }
  
  const clearFilters = () => {
    setSearch('')
    startTransition(() => {
      router.push('/dashboard/stock')
    })
  }
  
  const hasFilters = currentFamille || currentLocalisation || currentSearch || showAlerte
  
  return (
    <div className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[200px]">
          <Field>
            <FieldLabel>Rechercher</FieldLabel>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Désignation, série, référence..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-9"
              />
            </div>
          </Field>
        </div>
        
        <div className="w-[180px]">
          <Field>
            <FieldLabel>Famille</FieldLabel>
            <Select
              value={currentFamille || 'all'}
              onValueChange={(v) => updateFilters('famille', v === 'all' ? null : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Toutes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les familles</SelectItem>
                {familles.map((f) => (
                  <SelectItem key={f} value={f}>{f}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        
        <div className="w-[180px]">
          <Field>
            <FieldLabel>Localisation</FieldLabel>
            <Select
              value={currentLocalisation || 'all'}
              onValueChange={(v) => updateFilters('localisation', v === 'all' ? null : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Toutes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les localisations</SelectItem>
                {localisations.map((l) => (
                  <SelectItem key={l} value={l}>{l}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        
        <div className="flex items-center gap-2 pb-1">
          <Switch
            id="alerte"
            checked={showAlerte}
            onCheckedChange={(checked) => updateFilters('alerte', checked ? 'true' : null)}
          />
          <label htmlFor="alerte" className="text-sm font-medium cursor-pointer">
            Alertes uniquement
          </label>
        </div>
        
        <Button onClick={handleSearch} disabled={isPending}>
          Rechercher
        </Button>
        
        {hasFilters && (
          <Button variant="ghost" onClick={clearFilters} disabled={isPending}>
            <X className="mr-2 h-4 w-4" />
            Effacer
          </Button>
        )}
      </div>
    </div>
  )
}
