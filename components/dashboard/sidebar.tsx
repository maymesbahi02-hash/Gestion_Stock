'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { User } from '@/lib/types'
import { roleLabels } from '@/lib/types'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from '@/components/ui/sidebar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Package,
  LayoutDashboard,
  Boxes,
  FileText,
  ClipboardList,
  Users,
  Settings,
  FolderKanban,
  LogOut,
  ChevronUp,
  Upload,
  History,
} from 'lucide-react'
import { logout } from '@/lib/actions/auth'

interface DashboardSidebarProps {
  user: User
}

const operatorLinks = [
  { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/dashboard/stock', label: 'Stock', icon: Boxes },
  { href: '/dashboard/demandes/nouvelle', label: 'Nouvelle demande', icon: FileText },
  { href: '/dashboard/demandes', label: 'Mes demandes', icon: ClipboardList },
]

const managerLinks = [
  { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/dashboard/stock', label: 'Stock', icon: Boxes },
  { href: '/dashboard/demandes', label: 'Demandes', icon: ClipboardList },
  { href: '/dashboard/projets', label: 'Projets', icon: FolderKanban },
  { href: '/dashboard/journal', label: 'Journal', icon: History },
  { href: '/dashboard/import', label: 'Import', icon: Upload },
]

const adminLinks = [
  { href: '/dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/dashboard/stock', label: 'Stock', icon: Boxes },
  { href: '/dashboard/demandes', label: 'Demandes', icon: ClipboardList },
  { href: '/dashboard/projets', label: 'Projets', icon: FolderKanban },
  { href: '/dashboard/journal', label: 'Journal', icon: History },
  { href: '/dashboard/import', label: 'Import', icon: Upload },
  { href: '/dashboard/admin/users', label: 'Utilisateurs', icon: Users },
  { href: '/dashboard/admin/localisations', label: 'Localisations', icon: Settings },
]

export function DashboardSidebar({ user }: DashboardSidebarProps) {
  const pathname = usePathname()
  
  const links = user.role === 'admin' 
    ? adminLinks 
    : user.role === 'responsable' 
      ? managerLinks 
      : operatorLinks
  
  const initials = user.nom_complet
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
  
  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sidebar-primary">
            <Package className="h-6 w-6 text-sidebar-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-semibold text-sidebar-foreground">SEGITEC</span>
            <span className="text-xs text-sidebar-foreground/70">Gestion de Stock</span>
          </div>
        </Link>
      </SidebarHeader>
      
      <SidebarSeparator />
      
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navigation</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {links.map((link) => (
                <SidebarMenuItem key={link.href}>
                  <SidebarMenuButton asChild isActive={pathname === link.href}>
                    <Link href={link.href}>
                      <link.icon className="h-4 w-4" />
                      <span>{link.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton className="h-auto py-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-sidebar-primary text-sidebar-primary-foreground text-xs">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start text-left">
                    <span className="text-sm font-medium truncate max-w-[120px]">
                      {user.nom_complet}
                    </span>
                    <span className="text-xs text-sidebar-foreground/70">
                      {roleLabels[user.role]}
                    </span>
                  </div>
                  <ChevronUp className="ml-auto h-4 w-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-56">
                <DropdownMenuItem asChild>
                  <form action={logout}>
                    <button type="submit" className="flex w-full items-center gap-2">
                      <LogOut className="h-4 w-4" />
                      <span>Déconnexion</span>
                    </button>
                  </form>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
