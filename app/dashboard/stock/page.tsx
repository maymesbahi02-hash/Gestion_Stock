import { getProduitsWithStock, getFamilles, getLocalisations } from '@/lib/actions/stock'
import { getUser } from '@/lib/actions/auth'
import { StockTable } from '@/components/stock/stock-table'
import { StockFilters } from '@/components/stock/stock-filters'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import Link from 'next/link'

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ famille?: string; localisation?: string; search?: string; alerte?: string }>
}) {
  const params = await searchParams
  const user = await getUser()
  const [produits, familles, localisations] = await Promise.all([
    getProduitsWithStock(),
    getFamilles(),
    getLocalisations(),
  ])
  
  // Apply filters
  let filteredProduits = produits
  
  if (params.search) {
    const search = params.search.toLowerCase()
    filteredProduits = filteredProduits.filter(
      (p) =>
        p.designation.toLowerCase().includes(search) ||
        p.serial.toLowerCase().includes(search) ||
        p.ref_segitec?.toLowerCase().includes(search) ||
        p.ref_fournisseur?.toLowerCase().includes(search)
    )
  }
  
  if (params.famille) {
    filteredProduits = filteredProduits.filter((p) => p.famille === params.famille)
  }
  
  if (params.localisation) {
    filteredProduits = filteredProduits.filter((p) => p.localisation === params.localisation)
  }
  
  if (params.alerte === 'true') {
    filteredProduits = filteredProduits.filter((p) => p.quantite_disponible <= p.seuil_alerte)
  }
  
  const canManageStock = user?.role === 'responsable' || user?.role === 'admin'
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Stock</h1>
          <p className="text-muted-foreground">
            {filteredProduits.length} produit(s) trouvé(s)
          </p>
        </div>
        {canManageStock && (
          <Button asChild>
            <Link href="/dashboard/stock/nouveau">
              <Plus className="mr-2 h-4 w-4" />
              Nouveau produit
            </Link>
          </Button>
        )}
      </div>
      
      <StockFilters
        familles={familles}
        localisations={localisations.map(l => l.libelle)}
        currentFamille={params.famille}
        currentLocalisation={params.localisation}
        currentSearch={params.search}
        showAlerte={params.alerte === 'true'}
      />
      
      <StockTable produits={filteredProduits} canManage={canManageStock} />
    </div>
  )
}
