'use client'

import type { User } from '@/lib/types'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { Separator } from '@/components/ui/separator'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { usePathname } from 'next/navigation'

interface DashboardHeaderProps {
  user: User
}

const pageTitles: Record<string, string> = {
  '/dashboard': 'Tableau de bord',
  '/dashboard/stock': 'Stock',
  '/dashboard/demandes': 'Demandes',
  '/dashboard/demandes/nouvelle': 'Nouvelle demande',
  '/dashboard/projets': 'Projets',
  '/dashboard/journal': 'Journal des mouvements',
  '/dashboard/import': 'Import de données',
  '/dashboard/admin/users': 'Gestion des utilisateurs',
  '/dashboard/admin/localisations': 'Localisations',
}

export function DashboardHeader({ user }: DashboardHeaderProps) {
  const pathname = usePathname()
  
  // Get the current page title
  const currentTitle = pageTitles[pathname] || 'Tableau de bord'
  
  // Build breadcrumb path
  const pathParts = pathname.split('/').filter(Boolean)
  const breadcrumbs: { href: string; label: string }[] = []
  
  let currentPath = ''
  for (const part of pathParts) {
    currentPath += `/${part}`
    const title = pageTitles[currentPath]
    if (title) {
      breadcrumbs.push({ href: currentPath, label: title })
    }
  }
  
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <Breadcrumb>
        <BreadcrumbList>
          {breadcrumbs.map((crumb, index) => (
            <BreadcrumbItem key={crumb.href}>
              {index < breadcrumbs.length - 1 ? (
                <>
                  <BreadcrumbLink href={crumb.href}>{crumb.label}</BreadcrumbLink>
                  <BreadcrumbSeparator />
                </>
              ) : (
                <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  )
}
