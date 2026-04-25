// User Types
export type UserRole = 'operateur' | 'responsable' | 'admin'

export interface User {
  id: string
  nom_complet: string
  email: string
  role: UserRole
  actif: boolean
  created_at: string
}

// Product Types
export interface Produit {
  id: string
  serial: string
  designation: string
  ref_segitec?: string
  ref_fournisseur?: string
  famille?: string
  localisation?: string
  quantite_initiale: number
  seuil_alerte: number
  unite: string
  image_url?: string
  created_at: string
}

// Calculated stock for a product
export interface StockProduit extends Produit {
  quantite_disponible: number
  quantite_reservee: number
  quantite_en_transfert: number
  quantite_livree: number
}

// Project Types
export interface Projet {
  id: string
  code_projet: string
  nom: string
  description?: string
  statut: 'actif' | 'cloture'
  created_at: string
}

// Location Types
export interface Localisation {
  id: string
  code: string
  libelle: string
  cellier?: string
  zone?: string
  capacite?: number
  description?: string
  actif: boolean
  created_at: string
}

// Request Types
export type TypeDemande = 'reservation' | 'transfert' | 'livraison' | 'restitution'
export type StatutDemande = 'en_attente' | 'approuvee' | 'refusee' | 'partiellement_approuvee'
export type StatutLigne = 'en_attente' | 'reserve' | 'transfere' | 'livre' | 'restitue' | 'refuse'

export interface Demande {
  id: string
  code_demande: string
  projet_id?: string
  operateur_id?: string
  type_demande: TypeDemande
  statut_global: StatutDemande
  date_demande: string
  notes?: string
  approuve_par?: string
  date_approbation?: string
  created_at: string
  // Joined data
  projet?: Projet
  operateur?: User
  approbateur?: User
  lignes?: DemandeLigne[]
}

export interface DemandeLigne {
  id: string
  demande_id: string
  produit_id?: string
  quantite_demandee: number
  quantite_approuvee?: number
  statut_ligne: StatutLigne
  notes_ligne?: string
  created_at: string
  // Joined data
  produit?: Produit
}

// Movement Types
export type TypeMouvement = 'entree' | 'sortie'
export type StatutMouvement = 'reserve' | 'transfere' | 'livre' | 'restitue'

export interface JournalMouvement {
  id: string
  produit_id?: string
  demande_ligne_id?: string
  type_mouvement: TypeMouvement
  quantite_sortie: number
  statut?: StatutMouvement
  projet_id?: string
  operateur_id?: string
  date_mouvement: string
  date_livraison?: string
  source: string
  bon_commande_ref?: string
  fournisseur?: string
  cout_unitaire?: number
  notes?: string
  created_at: string
  // Joined data
  produit?: Produit
  projet?: Projet
  operateur?: User
}

// Audit Log Types
export interface AuditLog {
  id: string
  user_id?: string
  action: string
  entite: string
  entite_id?: string
  ancienne_valeur?: Record<string, unknown>
  nouvelle_valeur?: Record<string, unknown>
  created_at: string
  // Joined data
  user?: User
}

// Form Types
export interface DemandeFormData {
  projet_id: string
  type_demande: TypeDemande
  notes?: string
  lignes: {
    produit_id: string
    quantite_demandee: number
  }[]
}

// Dashboard Stats Types
export interface DashboardStats {
  totalProduits: number
  produitsEnAlerte: number
  demandesEnAttente: number
  mouvementsAujourdhui: number
}

// Role labels for display
export const roleLabels: Record<UserRole, string> = {
  operateur: 'Opérateur',
  responsable: 'Responsable',
  admin: 'Administrateur',
}

// Status labels for display
export const statutDemandeLabels: Record<StatutDemande, string> = {
  en_attente: 'En attente',
  approuvee: 'Approuvée',
  refusee: 'Refusée',
  partiellement_approuvee: 'Partiellement approuvée',
}

export const typeDemandeLabels: Record<TypeDemande, string> = {
  reservation: 'Réservation',
  transfert: 'Transfert',
  livraison: 'Livraison',
  restitution: 'Restitution',
}

export const statutLigneLabels: Record<StatutLigne, string> = {
  en_attente: 'En attente',
  reserve: 'Réservé',
  transfere: 'Transféré',
  livre: 'Livré',
  restitue: 'Restitué',
  refuse: 'Refusé',
}
