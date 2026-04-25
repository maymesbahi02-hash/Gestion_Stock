import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { DashboardStats } from '@/lib/types'
import { Package, AlertTriangle, Clock, ArrowUpDown } from 'lucide-react'

interface StatsCardsProps {
  stats: DashboardStats
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    {
      title: 'Total Produits',
      value: stats.totalProduits,
      icon: Package,
      description: 'articles en stock',
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      title: 'Alertes Stock',
      value: stats.produitsEnAlerte,
      icon: AlertTriangle,
      description: 'sous le seuil',
      color: 'text-warning',
      bg: 'bg-warning/10',
    },
    {
      title: 'Demandes en attente',
      value: stats.demandesEnAttente,
      icon: Clock,
      description: 'à traiter',
      color: 'text-accent',
      bg: 'bg-accent/10',
    },
    {
      title: "Mouvements aujourd'hui",
      value: stats.mouvementsAujourdhui,
      icon: ArrowUpDown,
      description: 'opérations',
      color: 'text-muted-foreground',
      bg: 'bg-muted',
    },
  ]
  
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {card.title}
            </CardTitle>
            <div className={`rounded-lg p-2 ${card.bg}`}>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground">{card.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
