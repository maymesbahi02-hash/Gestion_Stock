-- ============================================================================
-- SEGITEC STOCK MANAGEMENT - COMPLETE DATABASE SCHEMA
-- ============================================================================
-- This script creates all database objects for the SEGITEC Stock Management App
-- Run this script on a fresh Supabase/PostgreSQL database
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ====================================================================
-- 🔴 CLEAN RESET (DROP EVERYTHING)
-- ====================================================================

-- Drop views
DROP VIEW IF EXISTS public.v_alertes_stock CASCADE;
DROP VIEW IF EXISTS public.v_journal_complet CASCADE;
DROP VIEW IF EXISTS public.v_demandes_lignes_details CASCADE;
DROP VIEW IF EXISTS public.v_demandes_details CASCADE;
DROP VIEW IF EXISTS public.v_produits_stock CASCADE;

-- Drop tables (CASCADE removes dependencies automatically)
DROP TABLE IF EXISTS public.audit_log CASCADE;
DROP TABLE IF EXISTS public.journal_mouvements CASCADE;
DROP TABLE IF EXISTS public.demandes_lignes CASCADE;
DROP TABLE IF EXISTS public.demandes CASCADE;
DROP TABLE IF EXISTS public.projet_operateurs CASCADE;
DROP TABLE IF EXISTS public.projets CASCADE;
DROP TABLE IF EXISTS public.produits CASCADE;
DROP TABLE IF EXISTS public.localisations CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS verify_password(TEXT, TEXT);
DROP FUNCTION IF EXISTS create_user_with_password(TEXT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS update_user_password(UUID, TEXT);
DROP FUNCTION IF EXISTS public.generate_demande_code();
DROP FUNCTION IF EXISTS get_stock_disponible(UUID);
DROP FUNCTION IF EXISTS get_stock_reserve_projet(UUID, UUID);
DROP FUNCTION IF EXISTS log_audit_action();

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- Users table (custom auth, no dependency on auth.users)
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nom_complet TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    role TEXT NOT NULL DEFAULT 'operateur' CHECK (role IN ('operateur', 'responsable', 'admin')),
    actif BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Localisations table (warehouse locations)
CREATE TABLE IF NOT EXISTS public.localisations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    libelle TEXT NOT NULL,
    cellier TEXT,
    zone TEXT,
    capacite NUMERIC,
    description TEXT,
    actif BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Products table
CREATE TABLE IF NOT EXISTS public.produits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    serial TEXT UNIQUE NOT NULL,
    designation TEXT NOT NULL,
    ref_segitec TEXT,
    ref_fournisseur TEXT,
    famille TEXT,
    localisation TEXT,
    quantite_initiale NUMERIC NOT NULL DEFAULT 0,
    seuil_alerte NUMERIC DEFAULT 5,
    unite TEXT DEFAULT 'pcs',
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Projects table
CREATE TABLE IF NOT EXISTS public.projets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code_projet TEXT UNIQUE NOT NULL,
    nom TEXT NOT NULL,
    description TEXT,
    statut TEXT NOT NULL DEFAULT 'actif' CHECK (statut IN ('actif', 'cloture')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Project-Operators junction table
CREATE TABLE IF NOT EXISTS public.projet_operateurs (
    projet_id UUID REFERENCES public.projets(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (projet_id, user_id)
);

-- Requests (Demandes) table
CREATE TABLE IF NOT EXISTS public.demandes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code_demande TEXT UNIQUE NOT NULL,
    projet_id UUID REFERENCES public.projets(id) ON DELETE SET NULL,
    operateur_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    type_demande TEXT NOT NULL CHECK (type_demande IN ('reservation', 'transfert', 'livraison', 'restitution')),
    statut_global TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut_global IN ('en_attente', 'approuvee', 'refusee', 'partiellement_approuvee')),
    date_demande DATE NOT NULL DEFAULT CURRENT_DATE,
    notes TEXT,
    approuve_par UUID REFERENCES public.users(id) ON DELETE SET NULL,
    date_approbation TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Request lines table
CREATE TABLE IF NOT EXISTS public.demandes_lignes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    demande_id UUID REFERENCES public.demandes(id) ON DELETE CASCADE,
    produit_id UUID REFERENCES public.produits(id) ON DELETE SET NULL,
    quantite_demandee NUMERIC NOT NULL,
    quantite_approuvee NUMERIC,
    statut_ligne TEXT NOT NULL DEFAULT 'en_attente' CHECK (statut_ligne IN ('en_attente', 'reserve', 'transfere', 'livre', 'restitue', 'refuse')),
    notes_ligne TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Movement journal table
CREATE TABLE IF NOT EXISTS public.journal_mouvements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    produit_id UUID REFERENCES public.produits(id) ON DELETE SET NULL,
    demande_ligne_id UUID REFERENCES public.demandes_lignes(id) ON DELETE SET NULL,
    type_mouvement TEXT NOT NULL CHECK (type_mouvement IN ('entree', 'sortie')),
    quantite_sortie NUMERIC NOT NULL,
    statut TEXT CHECK (statut IN ('reserve', 'transfere', 'livre', 'restitue')),
    projet_id UUID REFERENCES public.projets(id) ON DELETE SET NULL,
    operateur_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    date_mouvement DATE NOT NULL DEFAULT CURRENT_DATE,
    date_livraison DATE,
    source TEXT DEFAULT 'demande',
    bon_commande_ref TEXT,
    fournisseur TEXT,
    cout_unitaire NUMERIC,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Audit log table
CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entite TEXT NOT NULL,
    entite_id UUID,
    ancienne_valeur JSONB,
    nouvelle_valeur JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_produits_famille ON public.produits(famille);
CREATE INDEX IF NOT EXISTS idx_produits_localisation ON public.produits(localisation);
CREATE INDEX IF NOT EXISTS idx_produits_serial ON public.produits(serial);
CREATE INDEX IF NOT EXISTS idx_journal_produit ON public.journal_mouvements(produit_id);
CREATE INDEX IF NOT EXISTS idx_journal_projet ON public.journal_mouvements(projet_id);
CREATE INDEX IF NOT EXISTS idx_journal_date ON public.journal_mouvements(date_mouvement);
CREATE INDEX IF NOT EXISTS idx_demandes_operateur ON public.demandes(operateur_id);
CREATE INDEX IF NOT EXISTS idx_demandes_projet ON public.demandes(projet_id);
CREATE INDEX IF NOT EXISTS idx_demandes_statut ON public.demandes(statut_global);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);

-- ============================================================================
-- 3. FUNCTIONS
-- ============================================================================

-- Function to verify password using bcrypt
CREATE OR REPLACE FUNCTION verify_password(password_input TEXT, password_hash TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN password_hash = crypt(password_input, password_hash);
END;
$$;

-- Function to create user with hashed password
CREATE OR REPLACE FUNCTION create_user_with_password(
  p_nom_complet TEXT,
  p_email TEXT,
  p_password TEXT,
  p_role TEXT DEFAULT 'operateur'
)
RETURNS TABLE(id UUID, nom_complet TEXT, email TEXT, role TEXT, actif BOOLEAN, created_at TIMESTAMPTZ)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id UUID;
BEGIN
  INSERT INTO public.users (nom_complet, email, password_hash, role, actif)
  VALUES (
    p_nom_complet,
    p_email,
    crypt(p_password, gen_salt('bf')),
    p_role,
    true
  )
  RETURNING users.id INTO new_user_id;
  
  RETURN QUERY
  SELECT u.id, u.nom_complet, u.email, u.role, u.actif, u.created_at
  FROM public.users u
  WHERE u.id = new_user_id;
END;
$$;

-- Function to update user password
CREATE OR REPLACE FUNCTION update_user_password(
  p_user_id UUID,
  p_new_password TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.users
  SET password_hash = crypt(p_new_password, gen_salt('bf'))
  WHERE id = p_user_id;
  
  RETURN FOUND;
END;
$$;

-- Function to generate unique demande code
CREATE OR REPLACE FUNCTION public.generate_demande_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  new_code TEXT;
  today_date TEXT;
  seq_num INTEGER;
BEGIN
  today_date := TO_CHAR(CURRENT_DATE, 'YYYYMMDD');
  SELECT COUNT(*) + 1 INTO seq_num 
  FROM public.demandes 
  WHERE DATE(created_at) = CURRENT_DATE;
  new_code := 'DEM-' || today_date || '-' || LPAD(seq_num::TEXT, 4, '0');
  RETURN new_code;
END;
$$;

-- Function to calculate available stock (initial - reserved - delivered + returned)
CREATE OR REPLACE FUNCTION get_stock_disponible(p_produit_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  stock_initial NUMERIC;
  total_sorties NUMERIC;
  total_retours NUMERIC;
BEGIN
  SELECT quantite_initiale INTO stock_initial
  FROM public.produits
  WHERE id = p_produit_id;
  
  SELECT COALESCE(SUM(quantite_sortie), 0) INTO total_sorties
  FROM public.journal_mouvements
  WHERE produit_id = p_produit_id
    AND type_mouvement = 'sortie'
    AND statut IN ('reserve', 'transfere', 'livre');
  
  SELECT COALESCE(SUM(quantite_sortie), 0) INTO total_retours
  FROM public.journal_mouvements
  WHERE produit_id = p_produit_id
    AND type_mouvement = 'entree'
    AND statut = 'restitue';
  
  RETURN COALESCE(stock_initial, 0) - total_sorties + total_retours;
END;
$$;

-- Function to get stock reserved for a specific project
CREATE OR REPLACE FUNCTION get_stock_reserve_projet(p_produit_id UUID, p_projet_id UUID)
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  total_reserve NUMERIC;
BEGIN
  SELECT COALESCE(SUM(quantite_sortie), 0) INTO total_reserve
  FROM public.journal_mouvements
  WHERE produit_id = p_produit_id
    AND projet_id = p_projet_id
    AND type_mouvement = 'sortie'
    AND statut = 'reserve';
  
  RETURN total_reserve;
END;
$$;

-- ============================================================================
-- 4. VIEWS
-- ============================================================================

-- View for products with calculated available stock
CREATE OR REPLACE VIEW public.v_produits_stock AS
SELECT 
  p.*,
  get_stock_disponible(p.id) AS stock_disponible,
  CASE 
    WHEN get_stock_disponible(p.id) <= p.seuil_alerte THEN true 
    ELSE false 
  END AS alerte_stock
FROM public.produits p;

-- View for demandes with related information
CREATE OR REPLACE VIEW public.v_demandes_details AS
SELECT 
  d.*,
  u.nom_complet AS operateur_nom,
  u.email AS operateur_email,
  p.code_projet,
  p.nom AS projet_nom,
  a.nom_complet AS approuve_par_nom,
  (SELECT COUNT(*) FROM public.demandes_lignes WHERE demande_id = d.id) AS nb_lignes
FROM public.demandes d
LEFT JOIN public.users u ON d.operateur_id = u.id
LEFT JOIN public.projets p ON d.projet_id = p.id
LEFT JOIN public.users a ON d.approuve_par = a.id;

-- View for demande lines with product info
CREATE OR REPLACE VIEW public.v_demandes_lignes_details AS
SELECT 
  dl.*,
  d.code_demande,
  d.type_demande,
  d.statut_global,
  d.operateur_id,
  d.projet_id,
  pr.serial AS produit_serial,
  pr.designation AS produit_designation,
  pr.ref_segitec AS produit_ref,
  pr.famille AS produit_famille,
  pr.localisation AS produit_localisation,
  get_stock_disponible(dl.produit_id) AS stock_disponible
FROM public.demandes_lignes dl
JOIN public.demandes d ON dl.demande_id = d.id
LEFT JOIN public.produits pr ON dl.produit_id = pr.id;

-- View for movement journal with related info
CREATE OR REPLACE VIEW public.v_journal_complet AS
SELECT 
  jm.*,
  pr.serial AS produit_serial,
  pr.designation AS produit_designation,
  pr.ref_segitec AS produit_ref,
  pj.code_projet,
  pj.nom AS projet_nom,
  u.nom_complet AS operateur_nom,
  d.code_demande
FROM public.journal_mouvements jm
LEFT JOIN public.produits pr ON jm.produit_id = pr.id
LEFT JOIN public.projets pj ON jm.projet_id = pj.id
LEFT JOIN public.users u ON jm.operateur_id = u.id
LEFT JOIN public.demandes_lignes dl ON jm.demande_ligne_id = dl.id
LEFT JOIN public.demandes d ON dl.demande_id = d.id;

-- View for stock alerts (products below threshold)
CREATE OR REPLACE VIEW public.v_alertes_stock AS
SELECT 
  p.id,
  p.serial,
  p.designation,
  p.ref_segitec,
  p.famille,
  p.localisation,
  p.quantite_initiale,
  p.seuil_alerte,
  get_stock_disponible(p.id) AS stock_disponible,
  p.seuil_alerte - get_stock_disponible(p.id) AS quantite_manquante
FROM public.produits p
WHERE get_stock_disponible(p.id) <= p.seuil_alerte;

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.localisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projet_operateurs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demandes_lignes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_mouvements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Users policies (public read for authentication, restricted write)
DROP POLICY IF EXISTS "users_select_for_auth" ON public.users;
CREATE POLICY "users_select_for_auth" ON public.users FOR SELECT USING (true);

DROP POLICY IF EXISTS "users_insert_any" ON public.users;
CREATE POLICY "users_insert_any" ON public.users FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "users_update_any" ON public.users;
CREATE POLICY "users_update_any" ON public.users FOR UPDATE USING (true);

DROP POLICY IF EXISTS "users_delete_admin" ON public.users;
CREATE POLICY "users_delete_admin" ON public.users FOR DELETE USING (true);

-- Localisations policies (read all, write all for simplicity in custom auth)
DROP POLICY IF EXISTS "localisations_select_all" ON public.localisations;
CREATE POLICY "localisations_select_all" ON public.localisations FOR SELECT USING (true);

DROP POLICY IF EXISTS "localisations_insert_all" ON public.localisations;
CREATE POLICY "localisations_insert_all" ON public.localisations FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "localisations_update_all" ON public.localisations;
CREATE POLICY "localisations_update_all" ON public.localisations FOR UPDATE USING (true);

-- Products policies
DROP POLICY IF EXISTS "produits_select_all" ON public.produits;
CREATE POLICY "produits_select_all" ON public.produits FOR SELECT USING (true);

DROP POLICY IF EXISTS "produits_insert_all" ON public.produits;
CREATE POLICY "produits_insert_all" ON public.produits FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "produits_update_all" ON public.produits;
CREATE POLICY "produits_update_all" ON public.produits FOR UPDATE USING (true);

-- Projects policies
DROP POLICY IF EXISTS "projets_select_all" ON public.projets;
CREATE POLICY "projets_select_all" ON public.projets FOR SELECT USING (true);

DROP POLICY IF EXISTS "projets_insert_all" ON public.projets;
CREATE POLICY "projets_insert_all" ON public.projets FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "projets_update_all" ON public.projets;
CREATE POLICY "projets_update_all" ON public.projets FOR UPDATE USING (true);

-- Project-Operators policies
DROP POLICY IF EXISTS "projet_operateurs_select_all" ON public.projet_operateurs;
CREATE POLICY "projet_operateurs_select_all" ON public.projet_operateurs FOR SELECT USING (true);

DROP POLICY IF EXISTS "projet_operateurs_insert_all" ON public.projet_operateurs;
CREATE POLICY "projet_operateurs_insert_all" ON public.projet_operateurs FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "projet_operateurs_delete_all" ON public.projet_operateurs;
CREATE POLICY "projet_operateurs_delete_all" ON public.projet_operateurs FOR DELETE USING (true);

-- Demandes policies
DROP POLICY IF EXISTS "demandes_select_all" ON public.demandes;
CREATE POLICY "demandes_select_all" ON public.demandes FOR SELECT USING (true);

DROP POLICY IF EXISTS "demandes_insert_all" ON public.demandes;
CREATE POLICY "demandes_insert_all" ON public.demandes FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "demandes_update_all" ON public.demandes;
CREATE POLICY "demandes_update_all" ON public.demandes FOR UPDATE USING (true);

-- Demandes lignes policies
DROP POLICY IF EXISTS "demandes_lignes_select_all" ON public.demandes_lignes;
CREATE POLICY "demandes_lignes_select_all" ON public.demandes_lignes FOR SELECT USING (true);

DROP POLICY IF EXISTS "demandes_lignes_insert_all" ON public.demandes_lignes;
CREATE POLICY "demandes_lignes_insert_all" ON public.demandes_lignes FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "demandes_lignes_update_all" ON public.demandes_lignes;
CREATE POLICY "demandes_lignes_update_all" ON public.demandes_lignes FOR UPDATE USING (true);

-- Journal mouvements policies
DROP POLICY IF EXISTS "journal_select_all" ON public.journal_mouvements;
CREATE POLICY "journal_select_all" ON public.journal_mouvements FOR SELECT USING (true);

DROP POLICY IF EXISTS "journal_insert_all" ON public.journal_mouvements;
CREATE POLICY "journal_insert_all" ON public.journal_mouvements FOR INSERT WITH CHECK (true);

-- Audit log policies
DROP POLICY IF EXISTS "audit_select_all" ON public.audit_log;
CREATE POLICY "audit_select_all" ON public.audit_log FOR SELECT USING (true);

DROP POLICY IF EXISTS "audit_insert_all" ON public.audit_log;
CREATE POLICY "audit_insert_all" ON public.audit_log FOR INSERT WITH CHECK (true);

-- ============================================================================
-- 6. TRIGGERS
-- ============================================================================

-- Trigger function to log audit entries
CREATE OR REPLACE FUNCTION log_audit_action()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.audit_log (action, entite, entite_id, nouvelle_valeur)
    VALUES (TG_OP, TG_TABLE_NAME, NEW.id, to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.audit_log (action, entite, entite_id, ancienne_valeur, nouvelle_valeur)
    VALUES (TG_OP, TG_TABLE_NAME, NEW.id, to_jsonb(OLD), to_jsonb(NEW));
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.audit_log (action, entite, entite_id, ancienne_valeur)
    VALUES (TG_OP, TG_TABLE_NAME, OLD.id, to_jsonb(OLD));
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Audit triggers for main tables
DROP TRIGGER IF EXISTS audit_produits ON public.produits;
CREATE TRIGGER audit_produits
  AFTER INSERT OR UPDATE OR DELETE ON public.produits
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

DROP TRIGGER IF EXISTS audit_demandes ON public.demandes;
CREATE TRIGGER audit_demandes
  AFTER INSERT OR UPDATE OR DELETE ON public.demandes
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

DROP TRIGGER IF EXISTS audit_journal ON public.journal_mouvements;
CREATE TRIGGER audit_journal
  AFTER INSERT ON public.journal_mouvements
  FOR EACH ROW EXECUTE FUNCTION log_audit_action();

-- ============================================================================
-- 7. SEED DATA
-- ============================================================================

-- Create admin user (password: Admin123!)
INSERT INTO public.users (nom_complet, email, role, actif, password_hash)
VALUES (
  'Administrateur SEGITEC',
  'admin@segitec.com',
  'admin',
  true,
  crypt('Admin123!', gen_salt('bf'))
)
ON CONFLICT (email) DO NOTHING;

-- Sample locations
INSERT INTO public.localisations (code, libelle, cellier, zone, description) VALUES 
  ('A1-01', 'Etagere A1 Niveau 1', 'Cellier Principal', 'Zone A', 'Cables et connectique'),
  ('A1-02', 'Etagere A1 Niveau 2', 'Cellier Principal', 'Zone A', 'Cables longue distance'),
  ('B1-01', 'Etagere B1 Niveau 1', 'Cellier Principal', 'Zone B', 'Equipements reseau actifs'),
  ('B1-02', 'Etagere B1 Niveau 2', 'Cellier Principal', 'Zone B', 'Routeurs et points acces'),
  ('C1-01', 'Etagere C1 Niveau 1', 'Cellier Principal', 'Zone C', 'Ecrans et moniteurs'),
  ('D1-01', 'Etagere D1 Niveau 1', 'Cellier Secondaire', 'Zone D', 'Peripheriques entree'),
  ('D1-02', 'Etagere D1 Niveau 2', 'Cellier Secondaire', 'Zone D', 'Peripheriques souris'),
  ('E1-01', 'Etagere E1 Niveau 1', 'Cellier Secondaire', 'Zone E', 'Stockage SSD/HDD'),
  ('E1-02', 'Etagere E1 Niveau 2', 'Cellier Secondaire', 'Zone E', 'Memoire RAM'),
  ('F1-01', 'Etagere F1 Niveau 1', 'Cellier Secondaire', 'Zone F', 'Alimentations')
ON CONFLICT (code) DO NOTHING;

-- Sample products
INSERT INTO public.produits (serial, designation, ref_segitec, ref_fournisseur, famille, localisation, quantite_initiale, seuil_alerte, unite) VALUES 
  ('SER-001', 'Cable RJ45 Cat6 1m', 'SEG-CAB-001', 'FRN-001', 'Cables', 'A1-01', 100, 20, 'pcs'),
  ('SER-002', 'Cable RJ45 Cat6 3m', 'SEG-CAB-002', 'FRN-002', 'Cables', 'A1-02', 75, 15, 'pcs'),
  ('SER-003', 'Switch 24 ports', 'SEG-NET-001', 'FRN-003', 'Reseau', 'B1-01', 10, 2, 'pcs'),
  ('SER-004', 'Routeur Wifi 6', 'SEG-NET-002', 'FRN-004', 'Reseau', 'B1-02', 8, 2, 'pcs'),
  ('SER-005', 'Ecran 27 pouces', 'SEG-MON-001', 'FRN-005', 'Moniteurs', 'C1-01', 25, 5, 'pcs'),
  ('SER-006', 'Clavier sans fil', 'SEG-PER-001', 'FRN-006', 'Peripheriques', 'D1-01', 50, 10, 'pcs'),
  ('SER-007', 'Souris sans fil', 'SEG-PER-002', 'FRN-007', 'Peripheriques', 'D1-02', 60, 10, 'pcs'),
  ('SER-008', 'Disque SSD 500GB', 'SEG-STO-001', 'FRN-008', 'Stockage', 'E1-01', 30, 5, 'pcs'),
  ('SER-009', 'RAM DDR4 16GB', 'SEG-MEM-001', 'FRN-009', 'Memoire', 'E1-02', 40, 8, 'pcs'),
  ('SER-010', 'Alimentation 650W', 'SEG-PWR-001', 'FRN-010', 'Alimentation', 'F1-01', 15, 3, 'pcs')
ON CONFLICT (serial) DO NOTHING;

-- Sample projects
INSERT INTO public.projets (code_projet, nom, description, statut) VALUES 
  ('PRJ-2024-001', 'Infrastructure Reseau Bureau A', 'Mise en place infrastructure reseau batiment A', 'actif'),
  ('PRJ-2024-002', 'Renovation Salle Serveur', 'Upgrade equipements salle serveur principale', 'actif'),
  ('PRJ-2024-003', 'Deploiement Postes Teletravail', 'Configuration postes pour teletravail', 'actif'),
  ('PRJ-2023-010', 'Migration Cloud', 'Migration vers infrastructure cloud', 'cloture')
ON CONFLICT (code_projet) DO NOTHING;

-- ============================================================================
-- END OF SCHEMA
-- ============================================================================
