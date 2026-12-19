-- ============================================================================
-- AquaFrota — Dados Iniciais (seeds.sql)
-- Compatível com PostgreSQL | Execução idempotente (ON CONFLICT DO NOTHING)
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Planos SaaS (Landing Page & Subscrições)
-- ----------------------------------------------------------------------------
INSERT INTO saas_plans (
  id, name, audience, monthly_eur, annual_eur, highlight, cta_label,
  sort_order, is_active, features, bays_limit, bookings_limit,
  staff_limit, fleets_limit, analytics_level, support_level
) VALUES
(
  'plan_default_1',
  'Essencial',
  'Para estações de lavagem independentes',
  49.00,
  39.00,
  FALSE,
  'Começar com Essencial',
  1,
  TRUE,
  '["Até 2 baías operacionais em tempo real", "Até 200 agendamentos por mês", "Registo de matrículas e tipologia de veículo", "Programa de fidelidade por pontos e indicação", "Histórico de serviços e recibos em EUR"]'::jsonb,
  '2 baías',
  '200 / mês',
  '3 contas',
  '—',
  'Resumo básico',
  '1 fila'
),
(
  'plan_default_2',
  'Profissional',
  'Para centros de detalhe e equipas em crescimento',
  119.00,
  95.00,
  TRUE,
  'Escolher Profissional',
  2,
  TRUE,
  '["Até 6 baías com fila de atendimento ao vivo", "Agendamentos mensais ilimitados", "Gestão de até 12 funcionários (RBAC) e desempenho", "Avaliações públicas 0–5 estrelas por operador", "Chat integrado de suporte e gráficos financeiros"]'::jsonb,
  '6 baías',
  'Ilimitados',
  '12 contas',
  'Até 5 empresas',
  'Completo + CSV',
  'Multi-operador'
),
(
  'plan_default_3',
  'Frota & Multi-Unidade',
  'Para redes de lavagem e operadores B2B',
  249.00,
  199.00,
  FALSE,
  'Selecionar Frota B2B',
  3,
  TRUE,
  '["Baías, matrículas e funcionários ilimitados", "Portal de frotas B2B com NIF e plafond mensal", "Agendamento em lote para múltiplas viaturas", "Emissão ilimitada de vouchers promocionais", "Exportação financeira CSV e faturação consolidada"]'::jsonb,
  'Ilimitadas',
  'Ilimitados',
  'Ilimitadas',
  'Ilimitadas',
  'Completo + Faturação B2B',
  'Prioritário + Contexto Frota'
)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Catálogo de Serviços de Lavagem
-- ----------------------------------------------------------------------------
INSERT INTO services (
  id, name, description, category, base_price_eur, duration_minutes, points_reward, is_active
) VALUES
(
  'svc_default_1',
  'Lavagem Exterior Express',
  'Pré-lavagem com espuma ativa, lavagem manual de carroçaria, jantes e secagem sem marcas.',
  'express',
  14.00,
  25,
  15,
  TRUE
),
(
  'svc_default_2',
  'Lavagem Completa Interior & Exterior',
  'Lavagem exterior completa, aspiração profunda, limpeza de tablier, vidros e tapetes.',
  'completa',
  26.00,
  45,
  30,
  TRUE
),
(
  'svc_default_3',
  'Detalhe Premium & Proteção Cerâmica',
  'Descontaminação férrea, cera líquida SiO2, hidratação de plásticos e higienização interior.',
  'detalhe',
  58.00,
  90,
  70,
  TRUE
),
(
  'svc_default_4',
  'Higienização & Desinfeção a Ozono',
  'Lavagem completa com tratamento antibacteriano do circuito de ventilação e estofos.',
  'completa',
  39.00,
  60,
  45,
  TRUE
),
(
  'svc_default_5',
  'Manutenção Frota B2B',
  'Pacote rápido otimizado para viaturas comerciais e frotas corporativas com relatório por matrícula.',
  'frota',
  19.00,
  30,
  20,
  TRUE
)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Utilizadores (Administrador, Funcionários e Clientes)
-- Contas de demonstração na UI (sandbox local):
--   Admin  : admin@aquafrota.com | Senha: Admin1234!
--   Cliente: demo@aquafrota.com  | Senha: Demo1234!
-- Nota: Numa instalação PostgreSQL real, armazene apenas hashes bcrypt/argon2
--       no seu serviço de autenticação (nunca senhas em texto simples).
-- ----------------------------------------------------------------------------
INSERT INTO users (
  uid, first_name, last_name, email, phone, role, preferred_payment_method,
  loyalty_points, referral_code, referred_by_code, specialty, is_active
) VALUES
(
  'demo_admin_01',
  'Administrador',
  'AquaFrota',
  'admin@aquafrota.com',
  '+351 910 100 001',
  'admin',
  'card',
  0,
  'AQUA-ADMN-0001',
  NULL,
  'Direção & Operações',
  TRUE
),
(
  'usr_admin_01',
  'Pablo',
  'Admin',
  'pablowstl1982@gmail.com',
  '+351 910 100 001',
  'admin',
  'card',
  0,
  'AQUA-PABL-0001',
  NULL,
  'Direção & Operações',
  TRUE
),
(
  'usr_staff_01',
  'Tiago',
  'Ferreira',
  'tiago.ferreira@aquafrota.pt',
  '+351 912 345 101',
  'staff',
  'mbway',
  0,
  'AQUA-TIAG-1001',
  NULL,
  'Detalhe Cerâmico & Polimento',
  TRUE
),
(
  'usr_staff_02',
  'Inês',
  'Oliveira',
  'ines.oliveira@aquafrota.pt',
  '+351 912 345 102',
  'staff',
  'mbway',
  0,
  'AQUA-INES-1002',
  NULL,
  'Higienização Ozono & Estofos',
  TRUE
),
(
  'usr_staff_03',
  'Mateus',
  'Santos',
  'mateus.santos@aquafrota.pt',
  '+351 912 345 103',
  'staff',
  'multibanco',
  0,
  'AQUA-MATE-1003',
  NULL,
  'Lavagem Rápida & Frotas Pesadas',
  TRUE
),
(
  'usr_client_01',
  'Mariana',
  'Costa',
  'mariana.costa@exemplo.pt',
  '+351 934 567 890',
  'client',
  'mbway',
  185,
  'AQUA-MARI-2001',
  NULL,
  NULL,
  TRUE
),
(
  'demo_client_01',
  'Ricardo',
  'Martins',
  'demo@aquafrota.com',
  '+351 965 432 110',
  'client',
  'fleet_invoice',
  420,
  'AQUA-RICA-2002',
  'AQUA-MARI-2001',
  NULL,
  TRUE
),
(
  'usr_client_02',
  'Ricardo',
  'Martins',
  'ricardo.martins@atlanticotransportes.pt',
  '+351 965 432 110',
  'client',
  'fleet_invoice',
  420,
  'AQUA-RICA-2003',
  'AQUA-MARI-2001',
  NULL,
  TRUE
)
ON CONFLICT (uid) DO NOTHING;

-- Mapeamento de códigos de indicação
INSERT INTO referral_codes (code, owner_uid, owner_first_name) VALUES
  ('AQUA-ADMN-0001', 'demo_admin_01', 'Administrador'),
  ('AQUA-PABL-0001', 'usr_admin_01', 'Pablo'),
  ('AQUA-TIAG-1001', 'usr_staff_01', 'Tiago'),
  ('AQUA-INES-1002', 'usr_staff_02', 'Inês'),
  ('AQUA-MATE-1003', 'usr_staff_03', 'Mateus'),
  ('AQUA-MARI-2001', 'usr_client_01', 'Mariana'),
  ('AQUA-RICA-2002', 'demo_client_01', 'Ricardo'),
  ('AQUA-RICA-2003', 'usr_client_02', 'Ricardo')
ON CONFLICT (code) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4. Conta de Frota B2B & Associação ao Cliente
-- ----------------------------------------------------------------------------
INSERT INTO fleets (id, owner_uid, company_name, nif, contact_email, monthly_limit_eur, status)
VALUES (
  'flt_atlantico_01',
  'usr_client_02',
  'Transportes Atlântico Lda',
  '509123456',
  'frotas@atlanticotransportes.pt',
  1500.00,
  'active'
)
ON CONFLICT (id) DO NOTHING;

UPDATE users SET fleet_id = 'flt_atlantico_01' WHERE uid IN ('demo_client_01', 'usr_client_02') AND fleet_id IS NULL;

-- ----------------------------------------------------------------------------
-- 5. Veículos & Matrículas
-- ----------------------------------------------------------------------------
INSERT INTO vehicles (id, owner_uid, fleet_id, license_plate, vehicle_type, brand_model, color) VALUES
  ('veh_01', 'usr_client_01', NULL, 'AB-45-CD', 'ligeiro', 'Volkswagen Golf 8', 'Cinzento'),
  ('veh_02', 'usr_client_01', NULL, 'BC-88-EF', 'suv', 'Volvo XC40 Recharge', 'Azul Escuro'),
  ('veh_03', 'usr_client_02', 'flt_atlantico_01', 'AX-12-TR', 'comercial', 'Mercedes-Benz Sprinter', 'Branco'),
  ('veh_04', 'usr_client_02', 'flt_atlantico_01', 'AX-13-TR', 'comercial', 'Renault Master Furgão', 'Branco'),
  ('veh_05', 'usr_client_02', 'flt_atlantico_01', 'AX-90-PS', 'pesado', 'Scania R450', 'Azul Cobalto')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. Agendamentos & Fluxo Operacional
-- ----------------------------------------------------------------------------
INSERT INTO bookings (
  id, customer_uid, customer_name, segment, fleet_id, vehicle_id, license_plate,
  vehicle_type, service_id, service_name, assigned_staff_uid, assigned_staff_name,
  bay_number, scheduled_date, scheduled_slot, status, payment_method,
  subtotal_eur, discount_eur, total_eur, voucher_code, points_used, points_earned,
  has_review, notes
) VALUES
(
  'bkg_seed_01',
  'usr_client_01',
  'Mariana Costa',
  'individual',
  NULL,
  'veh_01',
  'AB-45-CD',
  'ligeiro',
  'svc_default_2',
  'Lavagem Completa Interior & Exterior',
  'usr_staff_01',
  'Tiago Ferreira',
  1,
  (CURRENT_DATE - INTERVAL '5 days')::date,
  '10:30',
  'completed',
  'mbway',
  26.00,
  0.00,
  26.00,
  NULL,
  0,
  30,
  TRUE,
  'Atenção especial às jantes dianteiras.'
),
(
  'bkg_seed_02',
  'usr_client_02',
  'Ricardo Martins',
  'fleet',
  'flt_atlantico_01',
  'veh_03',
  'AX-12-TR',
  'comercial',
  'svc_default_5',
  'Manutenção Frota B2B',
  'usr_staff_03',
  'Mateus Santos',
  3,
  (CURRENT_DATE - INTERVAL '2 days')::date,
  '09:30',
  'completed',
  'fleet_invoice',
  25.65,
  0.00,
  25.65,
  NULL,
  0,
  20,
  TRUE,
  'Frota Atlântico — saída rápida para entregas.'
),
(
  'bkg_seed_03',
  'usr_client_02',
  'Ricardo Martins',
  'fleet',
  'flt_atlantico_01',
  'veh_04',
  'AX-13-TR',
  'comercial',
  'svc_default_5',
  'Manutenção Frota B2B',
  'usr_staff_03',
  'Mateus Santos',
  2,
  CURRENT_DATE,
  '14:00',
  'washing',
  'fleet_invoice',
  25.65,
  3.00,
  22.65,
  'AF-FLEET1',
  0,
  20,
  FALSE,
  NULL
),
(
  'bkg_seed_04',
  'usr_client_01',
  'Mariana Costa',
  'individual',
  NULL,
  'veh_02',
  'BC-88-EF',
  'suv',
  'svc_default_3',
  'Detalhe Premium & Proteção Cerâmica',
  'usr_staff_02',
  'Inês Oliveira',
  NULL,
  (CURRENT_DATE + INTERVAL '1 day')::date,
  '15:00',
  'scheduled',
  'card',
  69.60,
  0.00,
  69.60,
  NULL,
  0,
  70,
  FALSE,
  'SUV elétrico — cuidado com sensor frontal.'
)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 7. Vouchers & Movimentos de Fidelidade
-- ----------------------------------------------------------------------------
INSERT INTO vouchers (
  id, code, owner_uid, type, discount_percent, discount_fixed_eur,
  points_cost, status, used_booking_id, expires_at
) VALUES
(
  'vch_seed_01',
  'AF-MARI08',
  'usr_client_01',
  'loyalty_redeem',
  0.00,
  8.00,
  250,
  'active',
  NULL,
  (CURRENT_DATE + INTERVAL '45 days')::date
),
(
  'vch_seed_02',
  'AF-FLEET1',
  'usr_client_02',
  'admin_promo',
  0.00,
  3.00,
  0,
  'used',
  'bkg_seed_03',
  (CURRENT_DATE + INTERVAL '30 days')::date
),
(
  'vch_seed_03',
  'BEMVINDO-RICA',
  'usr_client_02',
  'referral_bonus',
  15.00,
  0.00,
  0,
  'active',
  NULL,
  (CURRENT_DATE + INTERVAL '40 days')::date
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO loyalty_transactions (id, user_uid, booking_id, points_delta, reason) VALUES
  ('ltx_seed_01', 'usr_client_01', 'bkg_seed_01', 30, 'Lavagem concluída · AB-45-CD'),
  ('ltx_seed_02', 'usr_client_01', NULL, 155, 'Bónus de indicação acumulada'),
  ('ltx_seed_03', 'usr_client_02', 'bkg_seed_02', 20, 'Lavagem concluída · AX-12-TR'),
  ('ltx_seed_04', 'usr_client_02', NULL, 400, 'Pontos iniciais Frota B2B')
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 8. Avaliações Públicas (0–5 Estrelas)
-- ----------------------------------------------------------------------------
INSERT INTO wash_reviews (
  id, booking_id, customer_uid, customer_name, staff_uid, staff_name,
  service_name, rating, comment, is_public
) VALUES
(
  'rev_seed_01',
  'bkg_seed_01',
  'usr_client_01',
  'Mariana Costa',
  'usr_staff_01',
  'Tiago Ferreira',
  'Lavagem Completa Interior & Exterior',
  5,
  'Serviço impecável e pontual. O interior ficou sem qualquer marca e as jantes como novas.',
  TRUE
),
(
  'rev_seed_02',
  'bkg_seed_02',
  'usr_client_02',
  'Ricardo Martins',
  'usr_staff_03',
  'Mateus Santos',
  'Manutenção Frota B2B',
  5,
  'Excelente rapidez na baía de comerciais, a carrinha saiu pronta a tempo da rota da manhã.',
  TRUE
)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 9. Chat Integrado de Suporte
-- ----------------------------------------------------------------------------
INSERT INTO support_threads (
  id, customer_uid, customer_name, customer_email, last_message,
  last_sender_role, unread_by_staff, unread_by_customer
) VALUES
(
  'usr_client_01',
  'usr_client_01',
  'Mariana Costa',
  'mariana.costa@exemplo.pt',
  'Confirmado! A sua vaga de amanhã às 15:00 na Baía 1 está garantida.',
  'staff',
  FALSE,
  TRUE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO support_messages (
  id, thread_id, sender_uid, sender_name, sender_role, content
) VALUES
(
  'msg_seed_01',
  'usr_client_01',
  'usr_client_01',
  'Mariana Costa',
  'client',
  'Olá! Posso levar o SUV Volvo amanhã às 15:00 com proteção cerâmica?'
),
(
  'msg_seed_02',
  'usr_client_01',
  'usr_staff_02',
  'Inês Oliveira',
  'staff',
  'Confirmado! A sua vaga de amanhã às 15:00 na Baía 1 está garantida.'
)
ON CONFLICT (id) DO NOTHING;

COMMIT;
