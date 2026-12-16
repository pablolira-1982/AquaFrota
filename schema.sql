-- ============================================================================
-- AquaFrota — Esquema PostgreSQL (DDL Completo)
-- Plataforma SaaS de Lavagem Automóvel, Agendamento Online e Gestão de Frotas
-- Moeda: EUR | Idioma: PT-PT
-- ============================================================================

BEGIN;

-- Função para atualização automática de updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. Utilizadores (Clientes, Funcionários e Administradores)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  uid VARCHAR(128) PRIMARY KEY,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  password_hash TEXT,
  role VARCHAR(16) NOT NULL DEFAULT 'client'
    CHECK (role IN ('client', 'staff', 'admin')),
  preferred_payment_method VARCHAR(24) NOT NULL DEFAULT 'mbway'
    CHECK (preferred_payment_method IN ('mbway', 'multibanco', 'card', 'fleet_invoice')),
  loyalty_points INTEGER NOT NULL DEFAULT 0
    CHECK (loyalty_points >= 0 AND loyalty_points <= 1000000),
  referral_code VARCHAR(24) NOT NULL UNIQUE,
  referred_by_code VARCHAR(24),
  fleet_id VARCHAR(128),
  specialty VARCHAR(100),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);
CREATE INDEX IF NOT EXISTS idx_users_fleet_id ON users (fleet_id);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON users (referral_code);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Códigos de Indicação (Referrals)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS referral_codes (
  code VARCHAR(24) PRIMARY KEY,
  owner_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  owner_first_name VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referral_codes_owner ON referral_codes (owner_uid);

-- ----------------------------------------------------------------------------
-- 3. Contas Empresariais de Frota B2B
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fleets (
  id VARCHAR(128) PRIMARY KEY,
  owner_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE RESTRICT,
  company_name VARCHAR(140) NOT NULL,
  nif VARCHAR(20) NOT NULL UNIQUE,
  contact_email VARCHAR(160) NOT NULL,
  monthly_limit_eur NUMERIC(12, 2) NOT NULL DEFAULT 500.00
    CHECK (monthly_limit_eur >= 0 AND monthly_limit_eur <= 1000000),
  status VARCHAR(16) NOT NULL DEFAULT 'active'
    CHECK (status IN ('pending', 'active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fleets_owner ON fleets (owner_uid);
CREATE INDEX IF NOT EXISTS idx_fleets_status ON fleets (status);

DROP TRIGGER IF EXISTS trg_fleets_updated_at ON fleets;
CREATE TRIGGER trg_fleets_updated_at
  BEFORE UPDATE ON fleets
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Chave estrangeira de users.fleet_id após criação de fleets
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'fk_users_fleet' AND table_name = 'users'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT fk_users_fleet
      FOREIGN KEY (fleet_id) REFERENCES fleets(id) ON DELETE SET NULL;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 4. Veículos & Matrículas
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehicles (
  id VARCHAR(128) PRIMARY KEY,
  owner_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  fleet_id VARCHAR(128) REFERENCES fleets(id) ON DELETE SET NULL,
  license_plate VARCHAR(16) NOT NULL
    CHECK (license_plate ~ '^[A-Z0-9-]{4,16}$'),
  vehicle_type VARCHAR(20) NOT NULL
    CHECK (vehicle_type IN ('ligeiro', 'suv', 'comercial', 'motociclo', 'pesado')),
  brand_model VARCHAR(100) NOT NULL,
  color VARCHAR(40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vehicles_owner ON vehicles (owner_uid);
CREATE INDEX IF NOT EXISTS idx_vehicles_fleet ON vehicles (fleet_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_plate ON vehicles (license_plate);

DROP TRIGGER IF EXISTS trg_vehicles_updated_at ON vehicles;
CREATE TRIGGER trg_vehicles_updated_at
  BEFORE UPDATE ON vehicles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Catálogo de Serviços de Lavagem
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS services (
  id VARCHAR(128) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(300) NOT NULL,
  category VARCHAR(20) NOT NULL
    CHECK (category IN ('express', 'completa', 'detalhe', 'frota')),
  base_price_eur NUMERIC(10, 2) NOT NULL
    CHECK (base_price_eur > 0 AND base_price_eur <= 5000),
  duration_minutes INTEGER NOT NULL
    CHECK (duration_minutes >= 5 AND duration_minutes <= 600),
  points_reward INTEGER NOT NULL DEFAULT 0
    CHECK (points_reward >= 0 AND points_reward <= 5000),
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- ----------------------------------------------------------------------------
-- 6. Agendamentos e Fluxo Operacional em Tempo Real
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(128) PRIMARY KEY,
  customer_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE RESTRICT,
  customer_name VARCHAR(120) NOT NULL,
  segment VARCHAR(16) NOT NULL
    CHECK (segment IN ('individual', 'fleet')),
  fleet_id VARCHAR(128) REFERENCES fleets(id) ON DELETE SET NULL,
  vehicle_id VARCHAR(128) NOT NULL REFERENCES vehicles(id) ON DELETE RESTRICT,
  license_plate VARCHAR(16) NOT NULL,
  vehicle_type VARCHAR(20) NOT NULL
    CHECK (vehicle_type IN ('ligeiro', 'suv', 'comercial', 'motociclo', 'pesado')),
  service_id VARCHAR(128) NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  service_name VARCHAR(100) NOT NULL,
  assigned_staff_uid VARCHAR(128) REFERENCES users(uid) ON DELETE SET NULL,
  assigned_staff_name VARCHAR(120),
  bay_number SMALLINT CHECK (bay_number BETWEEN 1 AND 20),
  scheduled_date DATE NOT NULL,
  scheduled_slot VARCHAR(10) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'waiting', 'washing', 'finishing', 'completed', 'cancelled')),
  payment_method VARCHAR(24) NOT NULL
    CHECK (payment_method IN ('mbway', 'multibanco', 'card', 'fleet_invoice')),
  subtotal_eur NUMERIC(10, 2) NOT NULL CHECK (subtotal_eur >= 0 AND subtotal_eur <= 10000),
  discount_eur NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_eur >= 0 AND discount_eur <= 10000),
  total_eur NUMERIC(10, 2) NOT NULL CHECK (total_eur >= 0 AND total_eur <= 10000),
  voucher_code VARCHAR(32),
  points_used INTEGER NOT NULL DEFAULT 0 CHECK (points_used >= 0 AND points_used <= 100000),
  points_earned INTEGER NOT NULL DEFAULT 0 CHECK (points_earned >= 0 AND points_earned <= 10000),
  has_review BOOLEAN NOT NULL DEFAULT FALSE,
  notes VARCHAR(300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_bookings_subtotal_discount CHECK (subtotal_eur >= discount_eur)
);

CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings (customer_uid, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_staff ON bookings (assigned_staff_uid);
CREATE INDEX IF NOT EXISTS idx_bookings_status_date ON bookings (status, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_bookings_fleet ON bookings (fleet_id);

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON bookings;
CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Vouchers de Fidelidade, Indicação e Promoções
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vouchers (
  id VARCHAR(128) PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  owner_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  type VARCHAR(24) NOT NULL
    CHECK (type IN ('loyalty_redeem', 'referral_bonus', 'admin_promo')),
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0
    CHECK (discount_percent >= 0 AND discount_percent <= 100),
  discount_fixed_eur NUMERIC(10, 2) NOT NULL DEFAULT 0
    CHECK (discount_fixed_eur >= 0 AND discount_fixed_eur <= 500),
  points_cost INTEGER NOT NULL DEFAULT 0
    CHECK (points_cost >= 0 AND points_cost <= 100000),
  status VARCHAR(16) NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'used', 'expired')),
  used_booking_id VARCHAR(128) REFERENCES bookings(id) ON DELETE SET NULL,
  expires_at DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vouchers_owner ON vouchers (owner_uid);
CREATE INDEX IF NOT EXISTS idx_vouchers_status ON vouchers (status);

DROP TRIGGER IF EXISTS trg_vouchers_updated_at ON vouchers;
CREATE TRIGGER trg_vouchers_updated_at
  BEFORE UPDATE ON vouchers
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Movimentos de Pontos de Fidelidade
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id VARCHAR(128) PRIMARY KEY,
  user_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  booking_id VARCHAR(128) REFERENCES bookings(id) ON DELETE SET NULL,
  points_delta INTEGER NOT NULL CHECK (points_delta BETWEEN -100000 AND 100000),
  reason VARCHAR(160) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_loyalty_tx_user ON loyalty_transactions (user_uid, created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. Avaliações Públicas por Funcionário (0–5 Estrelas + Comentário)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS wash_reviews (
  id VARCHAR(128) PRIMARY KEY,
  booking_id VARCHAR(128) NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  customer_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  customer_name VARCHAR(120) NOT NULL,
  staff_uid VARCHAR(128) REFERENCES users(uid) ON DELETE SET NULL,
  staff_name VARCHAR(120),
  service_name VARCHAR(100) NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 0 AND 5),
  comment VARCHAR(600) NOT NULL,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wash_reviews_staff ON wash_reviews (staff_uid);
CREATE INDEX IF NOT EXISTS idx_wash_reviews_public ON wash_reviews (is_public, created_at DESC);

-- ----------------------------------------------------------------------------
-- 10. Chat Integrado de Suporte ao Cliente
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS support_threads (
  id VARCHAR(128) PRIMARY KEY,
  customer_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(160),
  last_message VARCHAR(500) NOT NULL DEFAULT '',
  last_sender_role VARCHAR(16) NOT NULL
    CHECK (last_sender_role IN ('client', 'staff', 'admin')),
  unread_by_staff BOOLEAN NOT NULL DEFAULT FALSE,
  unread_by_customer BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_threads_updated ON support_threads (updated_at DESC);

DROP TRIGGER IF EXISTS trg_support_threads_updated_at ON support_threads;
CREATE TRIGGER trg_support_threads_updated_at
  BEFORE UPDATE ON support_threads
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS support_messages (
  id VARCHAR(128) PRIMARY KEY,
  thread_id VARCHAR(128) NOT NULL REFERENCES support_threads(id) ON DELETE CASCADE,
  sender_uid VARCHAR(128) NOT NULL REFERENCES users(uid) ON DELETE CASCADE,
  sender_name VARCHAR(120) NOT NULL,
  sender_role VARCHAR(16) NOT NULL
    CHECK (sender_role IN ('client', 'staff', 'admin')),
  content VARCHAR(1000) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_messages_thread ON support_messages (thread_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 11. Planos SaaS da Landing Page (Geridos pelo Administrador)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS saas_plans (
  id VARCHAR(128) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  audience VARCHAR(160) NOT NULL,
  monthly_eur NUMERIC(10, 2) NOT NULL CHECK (monthly_eur >= 0 AND monthly_eur <= 50000),
  annual_eur NUMERIC(10, 2) NOT NULL CHECK (annual_eur >= 0 AND annual_eur <= 50000),
  highlight BOOLEAN NOT NULL DEFAULT FALSE,
  cta_label VARCHAR(60) NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 1 CHECK (sort_order BETWEEN 0 AND 100),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  features JSONB NOT NULL,
  bays_limit VARCHAR(60) NOT NULL,
  bookings_limit VARCHAR(60) NOT NULL,
  staff_limit VARCHAR(60) NOT NULL,
  fleets_limit VARCHAR(60) NOT NULL,
  analytics_level VARCHAR(80) NOT NULL,
  support_level VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saas_plans_sort ON saas_plans (sort_order ASC);

DROP TRIGGER IF EXISTS trg_saas_plans_updated_at ON saas_plans;
CREATE TRIGGER trg_saas_plans_updated_at
  BEFORE UPDATE ON saas_plans
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

COMMIT;
