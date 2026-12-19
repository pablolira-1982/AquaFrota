export type UserRole = 'client' | 'staff' | 'admin';

export type PaymentMethod = 'mbway' | 'multibanco' | 'card' | 'fleet_invoice';

export type VehicleType = 'ligeiro' | 'suv' | 'comercial' | 'motociclo' | 'pesado';

export type BookingStatus =
  | 'scheduled'
  | 'waiting'
  | 'washing'
  | 'finishing'
  | 'completed'
  | 'cancelled';

export type VoucherType =
  | 'loyalty_redeem'
  | 'referral_bonus'
  | 'admin_promo'
  | 'tenant_promo';

export type VoucherStatus = 'active' | 'used' | 'expired';

export type CarWashType =
  | 'manual'
  | 'self_service'
  | 'detailing'
  | 'mobile'
  | 'fleet_heavy'
  | 'eco_steam';

export type TenantStatus = 'active' | 'trial' | 'past_due' | 'suspended';

export interface CarWashTenant {
  id: string;
  ownerUid?: string;
  businessName: string;
  washType: CarWashType;
  ownerName: string;
  email: string;
  phone: string;
  nif: string;
  city: string;
  baysCount: number;
  planId: string;
  planName: string;
  billingCycle: 'monthly' | 'annual';
  monthlyPriceEur: number;
  status: TenantStatus;
  referredByCode?: string;
  discountPercent?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaasReferralConfig {
  code: string;
  ownerName: string;
  inviterDiscountPercent: number;
  inviteeDiscountPercent: number;
  creditPerReferralEur: number;
  totalCreditsEur: number;
  notes?: string;
}

export interface UserProfile {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredPaymentMethod: PaymentMethod;
  loyaltyPoints: number;
  referralCode: string;
  referredByCode?: string;
  fleetId?: string;
  specialty?: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffPublic {
  uid: string;
  displayName: string;
  specialty?: string;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface FleetAccount {
  id: string;
  ownerUid: string;
  companyName: string;
  nif: string;
  contactEmail: string;
  monthlyLimitEur: number;
  status: 'pending' | 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Vehicle {
  id: string;
  ownerUid: string;
  fleetId?: string;
  licensePlate: string;
  vehicleType: VehicleType;
  brandModel: string;
  color?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ServicePackage {
  id: string;
  name: string;
  description: string;
  category: 'express' | 'completa' | 'detalhe' | 'frota';
  basePriceEur: number;
  durationMinutes: number;
  pointsReward: number;
  isActive: boolean;
}

export interface Booking {
  id: string;
  customerUid: string;
  customerName: string;
  segment: 'individual' | 'fleet';
  fleetId?: string;
  vehicleId: string;
  licensePlate: string;
  vehicleType: VehicleType;
  serviceId: string;
  serviceName: string;
  assignedStaffUid?: string;
  assignedStaffName?: string;
  bayNumber?: number;
  scheduledDate: string;
  scheduledSlot: string;
  status: BookingStatus;
  paymentMethod: PaymentMethod;
  subtotalEur: number;
  discountEur: number;
  totalEur: number;
  voucherCode?: string;
  pointsUsed: number;
  pointsEarned: number;
  hasReview: boolean;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Voucher {
  id: string;
  code: string;
  ownerUid: string;
  type: VoucherType;
  discountPercent: number;
  discountFixedEur: number;
  pointsCost: number;
  status: VoucherStatus;
  usedBookingId?: string;
  expiresAt: string;
  description?: string;
  maxUses?: number;
  usedCount?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LoyaltyTransaction {
  id: string;
  userUid: string;
  bookingId?: string;
  pointsDelta: number;
  reason: string;
  createdAt?: unknown;
}

export interface WashReview {
  id: string;
  bookingId: string;
  customerUid: string;
  customerName: string;
  staffUid?: string;
  staffName?: string;
  serviceName: string;
  rating: number;
  comment: string;
  isPublic: boolean;
  createdAt?: unknown;
}

export interface SupportThread {
  id: string;
  customerUid: string;
  customerName: string;
  customerEmail?: string;
  lastMessage: string;
  lastSenderRole: UserRole;
  unreadByStaff: boolean;
  unreadByCustomer: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SupportMessage {
  id: string;
  threadId: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  createdAt?: unknown;
}

export interface SaasPlan {
  id: string;
  name: string;
  audience: string;
  monthlyEur: number;
  annualEur: number;
  highlight: boolean;
  ctaLabel: string;
  sortOrder: number;
  isActive: boolean;
  features: string[];
  baysLimit: string;
  bookingsLimit: string;
  staffLimit: string;
  fleetsLimit: string;
  analyticsLevel: string;
  supportLevel: string;
}

export const DEFAULT_SAAS_PLANS: Omit<SaasPlan, 'id'>[] = [
  {
    name: 'Essencial',
    audience: 'Para estações de lavagem independentes',
    monthlyEur: 49,
    annualEur: 39,
    highlight: false,
    ctaLabel: 'Começar com Essencial',
    sortOrder: 1,
    isActive: true,
    features: [
      'Até 2 baías operacionais em tempo real',
      'Até 200 agendamentos por mês',
      'Registo de matrículas e tipologia de veículo',
      'Programa de fidelidade por pontos e indicação',
      'Histórico de serviços e recibos em EUR',
    ],
    baysLimit: '2 baías',
    bookingsLimit: '200 / mês',
    staffLimit: '3 contas',
    fleetsLimit: '—',
    analyticsLevel: 'Resumo básico',
    supportLevel: '1 fila',
  },
  {
    name: 'Profissional',
    audience: 'Para centros de detalhe e equipas em crescimento',
    monthlyEur: 119,
    annualEur: 95,
    highlight: true,
    ctaLabel: 'Escolher Profissional',
    sortOrder: 2,
    isActive: true,
    features: [
      'Até 6 baías com fila de atendimento ao vivo',
      'Agendamentos mensais ilimitados',
      'Gestão de até 12 funcionários (RBAC) e desempenho',
      'Avaliações públicas 0–5 estrelas por operador',
      'Chat integrado de suporte e gráficos financeiros',
    ],
    baysLimit: '6 baías',
    bookingsLimit: 'Ilimitados',
    staffLimit: '12 contas',
    fleetsLimit: 'Até 5 empresas',
    analyticsLevel: 'Completo + CSV',
    supportLevel: 'Multi-operador',
  },
  {
    name: 'Frota & Multi-Unidade',
    audience: 'Para redes de lavagem e operadores B2B',
    monthlyEur: 249,
    annualEur: 199,
    highlight: false,
    ctaLabel: 'Selecionar Frota B2B',
    sortOrder: 3,
    isActive: true,
    features: [
      'Baías, matrículas e funcionários ilimitados',
      'Portal de frotas B2B com NIF e plafond mensal',
      'Agendamento em lote para múltiplas viaturas',
      'Emissão ilimitada de vouchers promocionais',
      'Exportação financeira CSV e faturação consolidada',
    ],
    baysLimit: 'Ilimitadas',
    bookingsLimit: 'Ilimitados',
    staffLimit: 'Ilimitadas',
    fleetsLimit: 'Ilimitadas',
    analyticsLevel: 'Completo + Faturação B2B',
    supportLevel: 'Prioritário + Contexto Frota',
  },
];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  mbway: 'MB WAY',
  multibanco: 'Multibanco',
  card: 'Cartão Bancário',
  fleet_invoice: 'Faturação Mensal Frota',
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  ligeiro: 'Ligeiro',
  suv: 'SUV / 4x4',
  comercial: 'Comercial / Carrinha',
  motociclo: 'Motociclo',
  pesado: 'Pesado de Frota',
};

export const VEHICLE_MULTIPLIER: Record<VehicleType, number> = {
  motociclo: 0.7,
  ligeiro: 1.0,
  suv: 1.2,
  comercial: 1.35,
  pesado: 1.8,
};

export const STATUS_LABELS: Record<BookingStatus, string> = {
  scheduled: 'Agendado',
  waiting: 'Em Espera',
  washing: 'Em Lavagem',
  finishing: 'Acabamento',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  client: 'Cliente (Lavajato)',
  staff: 'Operador',
  admin: 'Admin SaaS',
};

export const CAR_WASH_TYPE_LABELS: Record<CarWashType, string> = {
  manual: 'Lavagem Manual',
  self_service: 'Auto-Lavagem / Pista',
  detailing: 'Centro de Detalhe & Estética',
  mobile: 'Lavagem Móvel / Domicílio',
  fleet_heavy: 'Estação de Frotas & Pesados',
  eco_steam: 'Lavagem Ecológica a Vapor',
};

export const TENANT_STATUS_LABELS: Record<TenantStatus, string> = {
  active: 'Subscrição Ativa',
  trial: 'Período Teste',
  past_due: 'Pagamento Pendente',
  suspended: 'Suspenso',
};

export const VOUCHER_TIERS = [
  { id: 'tier-100', pointsCost: 100, discountFixedEur: 3, label: 'Vale € 3,00' },
  { id: 'tier-250', pointsCost: 250, discountFixedEur: 8, label: 'Vale € 8,00' },
  { id: 'tier-500', pointsCost: 500, discountFixedEur: 20, label: 'Vale € 20,00' },
];

export const DEFAULT_SERVICES: Omit<ServicePackage, 'id'>[] = [
  {
    name: 'Lavagem Exterior Express',
    description: 'Pré-lavagem com espuma ativa, lavagem manual de carroçaria, jantes e secagem sem marcas.',
    category: 'express',
    basePriceEur: 14,
    durationMinutes: 25,
    pointsReward: 15,
    isActive: true,
  },
  {
    name: 'Lavagem Completa Interior & Exterior',
    description: 'Lavagem exterior completa, aspiração profunda, limpeza de tablier, vidros e tapetes.',
    category: 'completa',
    basePriceEur: 26,
    durationMinutes: 45,
    pointsReward: 30,
    isActive: true,
  },
  {
    name: 'Detalhe Premium & Proteção Cerâmica',
    description: 'Descontaminação férrea, cera líquida SiO2, hidratação de plásticos e higienização interior.',
    category: 'detalhe',
    basePriceEur: 58,
    durationMinutes: 90,
    pointsReward: 70,
    isActive: true,
  },
  {
    name: 'Higienização & Desinfeção a Ozono',
    description: 'Lavagem completa com tratamento antibacteriano do circuito de ventilação e estofos.',
    category: 'completa',
    basePriceEur: 39,
    durationMinutes: 60,
    pointsReward: 45,
    isActive: true,
  },
  {
    name: 'Manutenção Frota B2B',
    description: 'Pacote rápido otimizado para viaturas comerciais e frotas corporativas com relatório por matrícula.',
    category: 'frota',
    basePriceEur: 19,
    durationMinutes: 30,
    pointsReward: 20,
    isActive: true,
  },
];

export const TIME_SLOTS = [
  '08:30',
  '09:30',
  '10:30',
  '11:30',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
];

export function formatEur(amount: number): string {
  return new Intl.NumberFormat('pt-PT', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDateTimePt(value: unknown): string {
  if (!value) return '—';
  let date: Date | null = null;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) date = parsed;
  }
  if (!date) return '—';
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
