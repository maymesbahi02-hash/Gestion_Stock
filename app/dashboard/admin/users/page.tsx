import { getUser } from '@/lib/actions/auth'
import { getUsers } from '@/lib/actions/users'
import { redirect } from 'next/navigation'
import { UsersTable } from '@/components/admin/users-table'
import { CreateUserForm } from '@/components/admin/create-user-form'

export default async function AdminUsersPage() {
  const currentUser = await getUser()
  
  if (!currentUser || currentUser.role !== 'admin') {
    redirect('/dashboard')
  }
  
  const users = await getUsers()
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gestion des utilisateurs</h1>
          <p className="text-muted-foreground">
            Gérez les rôles et permissions des utilisateurs
          </p>
        </div>
        <CreateUserForm />
      </div>
      
      <UsersTable users={users} currentUserId={currentUser.id} />
    </div>
  )
}
