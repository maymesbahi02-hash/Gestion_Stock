'use client'

import { useState, useTransition } from 'react'
import type { User, UserRole } from '@/lib/types'
import { roleLabels } from '@/lib/types'
import { updateUserRole, toggleUserActive } from '@/lib/actions/users'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Switch } from '@/components/ui/switch'
import { Spinner } from '@/components/ui/spinner'
import { format } from 'date-fns'
import { fr } from 'date-fns/locale'

interface UsersTableProps {
  users: User[]
  currentUserId: string
}

export function UsersTable({ users, currentUserId }: UsersTableProps) {
  const [isPending, startTransition] = useTransition()
  const [pendingUserId, setPendingUserId] = useState<string | null>(null)
  
  const handleRoleChange = (userId: string, newRole: UserRole) => {
    setPendingUserId(userId)
    startTransition(async () => {
      await updateUserRole(userId, newRole)
      setPendingUserId(null)
    })
  }
  
  const handleToggleActive = (userId: string) => {
    setPendingUserId(userId)
    startTransition(async () => {
      await toggleUserActive(userId)
      setPendingUserId(null)
    })
  }
  
  return (
    <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nom</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Rôle</TableHead>
            <TableHead>Inscription</TableHead>
            <TableHead className="text-center">Actif</TableHead>
            <TableHead className="w-[150px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => {
            const isCurrentUser = user.id === currentUserId
            const isLoading = pendingUserId === user.id && isPending
            
            return (
              <TableRow key={user.id}>
                <TableCell className="font-medium">
                  {user.nom_complet}
                  {isCurrentUser && (
                    <Badge variant="outline" className="ml-2">Vous</Badge>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">{user.email}</TableCell>
                <TableCell>
                  {isCurrentUser ? (
                    <Badge className="bg-primary/10 text-primary border-primary/20">
                      {roleLabels[user.role]}
                    </Badge>
                  ) : (
                    <Select
                      value={user.role}
                      onValueChange={(value) => handleRoleChange(user.id, value as UserRole)}
                      disabled={isLoading}
                    >
                      <SelectTrigger className="w-[140px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(roleLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {format(new Date(user.created_at), 'dd MMM yyyy', { locale: fr })}
                </TableCell>
                <TableCell className="text-center">
                  {isCurrentUser ? (
                    <Badge className="bg-success/10 text-success border-success/20">
                      Actif
                    </Badge>
                  ) : (
                    <Switch
                      checked={user.actif}
                      onCheckedChange={() => handleToggleActive(user.id)}
                      disabled={isLoading}
                    />
                  )}
                </TableCell>
                <TableCell>
                  {isLoading && <Spinner className="h-4 w-4" />}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
