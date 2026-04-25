'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel } from '@/components/ui/field'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Spinner } from '@/components/ui/spinner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { UserPlus, AlertCircle, CheckCircle } from 'lucide-react'

export function CreateUserForm() {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const router = useRouter()
  
  const [formData, setFormData] = useState({
    nom_complet: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'operateur'
  })
  
  function resetForm() {
    setFormData({
      nom_complet: '',
      email: '',
      password: '',
      confirmPassword: '',
      role: 'operateur'
    })
    setError(null)
    setSuccess(null)
  }
  
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    
    // Validation
    if (!formData.nom_complet.trim()) {
      setError('Le nom complet est requis')
      return
    }
    
    if (!formData.email.trim()) {
      setError('L\'email est requis')
      return
    }
    
    if (!formData.password) {
      setError('Le mot de passe est requis')
      return
    }
    
    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères')
      return
    }
    
    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas')
      return
    }
    
    setLoading(true)
    
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          nom_complet: formData.nom_complet,
          email: formData.email,
          password: formData.password,
          role: formData.role
        }),
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        setError(data.error || 'Une erreur est survenue')
        setLoading(false)
        return
      }
      
      setSuccess(`Utilisateur "${data.user.nom_complet}" créé avec succès`)
      resetForm()
      router.refresh()
      
      // Close dialog after a short delay
      setTimeout(() => {
        setOpen(false)
        setSuccess(null)
      }, 2000)
      
    } catch (err) {
      console.error('Error creating user:', err)
      setError('Une erreur est survenue lors de la création')
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      setOpen(isOpen)
      if (!isOpen) resetForm()
    }}>
      <DialogTrigger asChild>
        <Button>
          <UserPlus className="mr-2 h-4 w-4" />
          Nouvel utilisateur
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Créer un utilisateur</DialogTitle>
          <DialogDescription>
            Ajoutez un nouvel utilisateur au système de gestion de stock.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          {success && (
            <Alert className="border-green-500 bg-green-50 text-green-700">
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}
          
          <Field>
            <FieldLabel>Nom complet</FieldLabel>
            <Input
              type="text"
              placeholder="Jean Dupont"
              value={formData.nom_complet}
              onChange={(e) => setFormData(prev => ({ ...prev, nom_complet: e.target.value }))}
              disabled={loading}
            />
          </Field>
          
          <Field>
            <FieldLabel>Email</FieldLabel>
            <Input
              type="email"
              placeholder="jean.dupont@segitec.com"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
              disabled={loading}
            />
          </Field>
          
          <Field>
            <FieldLabel>Role</FieldLabel>
            <Select
              value={formData.role}
              onValueChange={(value) => setFormData(prev => ({ ...prev, role: value }))}
              disabled={loading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un rôle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="operateur">Opérateur</SelectItem>
                <SelectItem value="responsable">Responsable</SelectItem>
                <SelectItem value="admin">Administrateur</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          
          <Field>
            <FieldLabel>Mot de passe</FieldLabel>
            <Input
              type="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
              disabled={loading}
            />
          </Field>
          
          <Field>
            <FieldLabel>Confirmer le mot de passe</FieldLabel>
            <Input
              type="password"
              placeholder="••••••••"
              value={formData.confirmPassword}
              onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
              disabled={loading}
            />
          </Field>
          
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Spinner className="mr-2 h-4 w-4" />
                  Création...
                </>
              ) : (
                'Créer'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
