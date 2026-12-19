import {
  DEFAULT_SAAS_PLANS,
  DEFAULT_SERVICES,
  type Booking,
  type BookingStatus,
  type CarWashTenant,
  type FleetAccount,
  type LoyaltyTransaction,
  type PaymentMethod,
  type SaasPlan,
  type SaasReferralConfig,
  type ServicePackage,
  type StaffPublic,
  type SupportMessage,
  type SupportThread,
  type UserProfile,
  type UserRole,
  type Vehicle,
  type VehicleType,
  type Voucher,
  type VoucherStatus,
  type WashReview,
  VOUCHER_TIERS,
} from '../types';

export interface DemoAccountCredential {
  uid: string;
  email: string;
  password: string;
  role: UserRole;
  label: string;
  description: string;
}

export const DEMO_CREDENTIALS: Record<'admin' | 'client', DemoAccountCredential> = {
  admin: {
    uid: 'demo_admin_01',
    email: 'admin@aquafrota.com',
    password: 'Admin1234!',
    role: 'admin',
    label: 'Admin Plataforma SaaS',
    description: 'Gestão de lavajatos clientes, planos SaaS, MRR e link de indicação',
  },
  client: {
    uid: 'demo_client_01',
    email: 'demo@aquafrota.com',
    password: 'Demo1234!',
    role: 'client',
    label: 'Cliente Lavajato',
    description: 'Painel do lavajato subscritor: Kanban, vouchers com validade e clientes',
  },
};

const SESSION_KEY = 'aquafrota_demo_uid';
const STATE_KEY = 'aquafrota_demo_state_v2';

export interface DemoDatabase {
  users: UserProfile[];
  staffPublic: StaffPublic[];
  fleets: FleetAccount[];
  vehicles: Vehicle[];
  services: ServicePackage[];
  saasPlans: SaasPlan[];
  carWashTenants: CarWashTenant[];
  saasReferral: SaasReferralConfig;
  bookings: Booking[];
  vouchers: Voucher[];
  loyaltyTransactions: LoyaltyTransaction[];
  washReviews: WashReview[];
  supportThreads: SupportThread[];
  supportMessages: Record<string, SupportMessage[]>;
}

function isoDateDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function isoDateDaysAhead(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function isoTimestampDaysAgo(daysAgo: number, hour = 10, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function buildSeedDatabase(): DemoDatabase {
  const services: ServicePackage[] = DEFAULT_SERVICES.map((svc, idx) => ({
    id: `svc_demo_${idx + 1}`,
    ...svc,
  }));

  const saasPlans: SaasPlan[] = DEFAULT_SAAS_PLANS.map((plan, idx) => ({
    id: `plan_demo_${idx + 1}`,
    ...plan,
  }));

  const users: UserProfile[] = [
    {
      uid: 'demo_admin_01',
      firstName: 'Administrador',
      lastName: 'AquaFrota',
      email: 'admin@aquafrota.com',
      phone: '+351 910 100 001',
      role: 'admin',
      preferredPaymentMethod: 'card',
      loyaltyPoints: 0,
      referralCode: 'AQUA-ADMN-0001',
      specialty: 'Direção & Operações',
      isActive: true,
      createdAt: isoTimestampDaysAgo(120, 9, 0),
      updatedAt: isoTimestampDaysAgo(2, 16, 15),
    },
    {
      uid: 'demo_staff_01',
      firstName: 'Tiago',
      lastName: 'Ferreira',
      email: 'tiago.ferreira@aquafrota.com',
      phone: '+351 912 345 101',
      role: 'staff',
      preferredPaymentMethod: 'mbway',
      loyaltyPoints: 0,
      referralCode: 'AQUA-TIAG-1001',
      specialty: 'Detalhe Cerâmico & Polimento',
      isActive: true,
      createdAt: isoTimestampDaysAgo(95, 8, 30),
      updatedAt: isoTimestampDaysAgo(1, 11, 20),
    },
    {
      uid: 'demo_staff_02',
      firstName: 'Inês',
      lastName: 'Oliveira',
      email: 'ines.oliveira@aquafrota.com',
      phone: '+351 912 345 102',
      role: 'staff',
      preferredPaymentMethod: 'mbway',
      loyaltyPoints: 0,
      referralCode: 'AQUA-INES-1002',
      specialty: 'Higienização Ozono & Suporte',
      isActive: true,
      createdAt: isoTimestampDaysAgo(88, 9, 15),
      updatedAt: isoTimestampDaysAgo(1, 14, 10),
    },
    {
      uid: 'demo_staff_03',
      firstName: 'Mateus',
      lastName: 'Santos',
      email: 'mateus.santos@aquafrota.com',
      phone: '+351 912 345 103',
      role: 'staff',
      preferredPaymentMethod: 'multibanco',
      loyaltyPoints: 0,
      referralCode: 'AQUA-MATE-1003',
      specialty: 'Frotas Comerciais & Pesados',
      isActive: true,
      createdAt: isoTimestampDaysAgo(80, 10, 0),
      updatedAt: isoTimestampDaysAgo(3, 17, 45),
    },
    {
      uid: 'demo_staff_04',
      firstName: 'Sofia',
      lastName: 'Mendes',
      email: 'sofia.mendes@aquafrota.com',
      phone: '+351 912 345 104',
      role: 'staff',
      preferredPaymentMethod: 'mbway',
      loyaltyPoints: 0,
      referralCode: 'AQUA-SOFI-1004',
      specialty: 'Lavagem Express & Acabamentos',
      isActive: true,
      createdAt: isoTimestampDaysAgo(60, 8, 45),
      updatedAt: isoTimestampDaysAgo(1, 9, 30),
    },
    {
      uid: 'demo_client_01',
      firstName: 'Ricardo',
      lastName: 'Martins',
      email: 'demo@aquafrota.com',
      phone: '+351 965 432 110',
      role: 'client',
      preferredPaymentMethod: 'fleet_invoice',
      loyaltyPoints: 420,
      referralCode: 'AQUA-DEMO-2026',
      referredByCode: 'AQUA-MARI-2001',
      fleetId: 'flt_demo_01',
      isActive: true,
      createdAt: isoTimestampDaysAgo(70, 11, 0),
      updatedAt: isoTimestampDaysAgo(1, 15, 0),
    },
    {
      uid: 'demo_client_02',
      firstName: 'Mariana',
      lastName: 'Costa',
      email: 'mariana.costa@exemplo.pt',
      phone: '+351 934 567 890',
      role: 'client',
      preferredPaymentMethod: 'mbway',
      loyaltyPoints: 265,
      referralCode: 'AQUA-MARI-2001',
      isActive: true,
      createdAt: isoTimestampDaysAgo(75, 14, 20),
      updatedAt: isoTimestampDaysAgo(2, 12, 10),
    },
    {
      uid: 'demo_client_03',
      firstName: 'Henrique',
      lastName: 'Nogueira',
      email: 'henrique@logisticatejo.pt',
      phone: '+351 918 776 340',
      role: 'client',
      preferredPaymentMethod: 'fleet_invoice',
      loyaltyPoints: 580,
      referralCode: 'AQUA-HENR-3005',
      fleetId: 'flt_demo_02',
      isActive: true,
      createdAt: isoTimestampDaysAgo(50, 10, 15),
      updatedAt: isoTimestampDaysAgo(1, 16, 40),
    },
    {
      uid: 'demo_client_04',
      firstName: 'Beatriz',
      lastName: 'Almeida',
      email: 'beatriz.almeida@exemplo.pt',
      phone: '+351 927 654 321',
      role: 'client',
      preferredPaymentMethod: 'card',
      loyaltyPoints: 140,
      referralCode: 'AQUA-BEAT-4012',
      isActive: true,
      createdAt: isoTimestampDaysAgo(34, 15, 30),
      updatedAt: isoTimestampDaysAgo(4, 18, 0),
    },
  ];

  const staffPublic: StaffPublic[] = users
    .filter((u) => u.role === 'staff' || u.role === 'admin')
    .map((u) => ({
      uid: u.uid,
      displayName: `${u.firstName} ${u.lastName}`,
      specialty: u.specialty,
      isActive: u.isActive,
      updatedAt: u.updatedAt,
    }));

  const fleets: FleetAccount[] = [
    {
      id: 'flt_demo_01',
      ownerUid: 'demo_client_01',
      companyName: 'Transportes Atlântico Lda',
      nif: '509123456',
      contactEmail: 'demo@aquafrota.com',
      monthlyLimitEur: 1500,
      status: 'active',
      createdAt: isoTimestampDaysAgo(65, 11, 30),
      updatedAt: isoTimestampDaysAgo(2, 10, 0),
    },
    {
      id: 'flt_demo_02',
      ownerUid: 'demo_client_03',
      companyName: 'Logística Tejo S.A.',
      nif: '508442910',
      contactEmail: 'frotas@logisticatejo.pt',
      monthlyLimitEur: 2800,
      status: 'active',
      createdAt: isoTimestampDaysAgo(48, 12, 0),
      updatedAt: isoTimestampDaysAgo(1, 14, 0),
    },
  ];

  const vehicles: Vehicle[] = [
    {
      id: 'veh_demo_01',
      ownerUid: 'demo_client_01',
      fleetId: 'flt_demo_01',
      licensePlate: 'AX-12-TR',
      vehicleType: 'comercial',
      brandModel: 'Mercedes-Benz Sprinter',
      color: 'Branco',
      createdAt: isoTimestampDaysAgo(60),
      updatedAt: isoTimestampDaysAgo(60),
    },
    {
      id: 'veh_demo_02',
      ownerUid: 'demo_client_01',
      fleetId: 'flt_demo_01',
      licensePlate: 'AX-13-TR',
      vehicleType: 'comercial',
      brandModel: 'Renault Master Furgão',
      color: 'Branco',
      createdAt: isoTimestampDaysAgo(58),
      updatedAt: isoTimestampDaysAgo(58),
    },
    {
      id: 'veh_demo_03',
      ownerUid: 'demo_client_01',
      fleetId: 'flt_demo_01',
      licensePlate: 'AX-90-PS',
      vehicleType: 'pesado',
      brandModel: 'Scania R450',
      color: 'Azul Cobalto',
      createdAt: isoTimestampDaysAgo(55),
      updatedAt: isoTimestampDaysAgo(55),
    },
    {
      id: 'veh_demo_04',
      ownerUid: 'demo_client_01',
      licensePlate: 'BC-88-RM',
      vehicleType: 'suv',
      brandModel: 'Volvo XC60 Recharge',
      color: 'Cinzento Prata',
      createdAt: isoTimestampDaysAgo(40),
      updatedAt: isoTimestampDaysAgo(40),
    },
    {
      id: 'veh_demo_05',
      ownerUid: 'demo_client_02',
      licensePlate: 'AB-45-CD',
      vehicleType: 'ligeiro',
      brandModel: 'Volkswagen Golf 8',
      color: 'Azul Marinho',
      createdAt: isoTimestampDaysAgo(68),
      updatedAt: isoTimestampDaysAgo(68),
    },
    {
      id: 'veh_demo_06',
      ownerUid: 'demo_client_03',
      fleetId: 'flt_demo_02',
      licensePlate: 'TJ-01-LX',
      vehicleType: 'comercial',
      brandModel: 'Iveco Daily 35S',
      color: 'Branco',
      createdAt: isoTimestampDaysAgo(45),
      updatedAt: isoTimestampDaysAgo(45),
    },
    {
      id: 'veh_demo_07',
      ownerUid: 'demo_client_04',
      licensePlate: 'MT-77-ZZ',
      vehicleType: 'motociclo',
      brandModel: 'BMW R 1250 GS',
      color: 'Preto',
      createdAt: isoTimestampDaysAgo(30),
      updatedAt: isoTimestampDaysAgo(30),
    },
  ];

  const bookings: Booking[] = [
    // Client Demo (demo@aquafrota.com) active & upcoming
    {
      id: 'bkg_demo_01',
      customerUid: 'demo_client_01',
      customerName: 'Ricardo Martins',
      segment: 'fleet',
      fleetId: 'flt_demo_01',
      vehicleId: 'veh_demo_02',
      licensePlate: 'AX-13-TR',
      vehicleType: 'comercial',
      serviceId: 'svc_demo_5',
      serviceName: 'Manutenção Frota B2B',
      assignedStaffUid: 'demo_staff_03',
      assignedStaffName: 'Mateus Santos',
      bayNumber: 2,
      scheduledDate: isoDateDaysAgo(0),
      scheduledSlot: '14:00',
      status: 'washing',
      paymentMethod: 'fleet_invoice',
      subtotalEur: 25.65,
      discountEur: 3.0,
      totalEur: 22.65,
      voucherCode: 'AF-FLEET1',
      pointsUsed: 0,
      pointsEarned: 20,
      hasReview: false,
      notes: 'Prioridade para rota de entregas às 16:00.',
      createdAt: isoTimestampDaysAgo(0, 9, 15),
      updatedAt: isoTimestampDaysAgo(0, 14, 5),
    },
    {
      id: 'bkg_demo_02',
      customerUid: 'demo_client_01',
      customerName: 'Ricardo Martins',
      segment: 'individual',
      vehicleId: 'veh_demo_04',
      licensePlate: 'BC-88-RM',
      vehicleType: 'suv',
      serviceId: 'svc_demo_3',
      serviceName: 'Detalhe Premium & Proteção Cerâmica',
      assignedStaffUid: 'demo_staff_01',
      assignedStaffName: 'Tiago Ferreira',
      scheduledDate: isoDateDaysAhead(1),
      scheduledSlot: '10:30',
      status: 'scheduled',
      paymentMethod: 'card',
      subtotalEur: 69.6,
      discountEur: 0,
      totalEur: 69.6,
      pointsUsed: 0,
      pointsEarned: 70,
      hasReview: false,
      notes: 'SUV híbrido — aplicar proteção SiO2 nos vidros.',
      createdAt: isoTimestampDaysAgo(0, 11, 20),
      updatedAt: isoTimestampDaysAgo(0, 11, 20),
    },
    // Other active bookings for Ops Queue Board
    {
      id: 'bkg_demo_03',
      customerUid: 'demo_client_02',
      customerName: 'Mariana Costa',
      segment: 'individual',
      vehicleId: 'veh_demo_05',
      licensePlate: 'AB-45-CD',
      vehicleType: 'ligeiro',
      serviceId: 'svc_demo_2',
      serviceName: 'Lavagem Completa Interior & Exterior',
      assignedStaffUid: 'demo_staff_04',
      assignedStaffName: 'Sofia Mendes',
      bayNumber: 1,
      scheduledDate: isoDateDaysAgo(0),
      scheduledSlot: '15:00',
      status: 'finishing',
      paymentMethod: 'mbway',
      subtotalEur: 26.0,
      discountEur: 0,
      totalEur: 26.0,
      pointsUsed: 0,
      pointsEarned: 30,
      hasReview: false,
      createdAt: isoTimestampDaysAgo(0, 10, 0),
      updatedAt: isoTimestampDaysAgo(0, 15, 25),
    },
    {
      id: 'bkg_demo_04',
      customerUid: 'demo_client_03',
      customerName: 'Henrique Nogueira',
      segment: 'fleet',
      fleetId: 'flt_demo_02',
      vehicleId: 'veh_demo_06',
      licensePlate: 'TJ-01-LX',
      vehicleType: 'comercial',
      serviceId: 'svc_demo_5',
      serviceName: 'Manutenção Frota B2B',
      scheduledDate: isoDateDaysAgo(0),
      scheduledSlot: '16:00',
      status: 'waiting',
      paymentMethod: 'fleet_invoice',
      subtotalEur: 25.65,
      discountEur: 0,
      totalEur: 25.65,
      pointsUsed: 0,
      pointsEarned: 20,
      hasReview: false,
      notes: 'Chegou à receção às 15:45.',
      createdAt: isoTimestampDaysAgo(0, 12, 10),
      updatedAt: isoTimestampDaysAgo(0, 15, 45),
    },
    // Completed bookings for Client Demo (1 unreviewed!)
    {
      id: 'bkg_demo_05',
      customerUid: 'demo_client_01',
      customerName: 'Ricardo Martins',
      segment: 'fleet',
      fleetId: 'flt_demo_01',
      vehicleId: 'veh_demo_01',
      licensePlate: 'AX-12-TR',
      vehicleType: 'comercial',
      serviceId: 'svc_demo_5',
      serviceName: 'Manutenção Frota B2B',
      assignedStaffUid: 'demo_staff_03',
      assignedStaffName: 'Mateus Santos',
      bayNumber: 3,
      scheduledDate: isoDateDaysAgo(2),
      scheduledSlot: '09:30',
      status: 'completed',
      paymentMethod: 'fleet_invoice',
      subtotalEur: 25.65,
      discountEur: 0,
      totalEur: 25.65,
      pointsUsed: 0,
      pointsEarned: 20,
      hasReview: true,
      createdAt: isoTimestampDaysAgo(2, 8, 45),
      updatedAt: isoTimestampDaysAgo(2, 10, 10),
    },
    {
      id: 'bkg_demo_06',
      customerUid: 'demo_client_01',
      customerName: 'Ricardo Martins',
      segment: 'fleet',
      fleetId: 'flt_demo_01',
      vehicleId: 'veh_demo_03',
      licensePlate: 'AX-90-PS',
      vehicleType: 'pesado',
      serviceId: 'svc_demo_5',
      serviceName: 'Manutenção Frota B2B',
      assignedStaffUid: 'demo_staff_03',
      assignedStaffName: 'Mateus Santos',
      bayNumber: 4,
      scheduledDate: isoDateDaysAgo(6),
      scheduledSlot: '08:30',
      status: 'completed',
      paymentMethod: 'fleet_invoice',
      subtotalEur: 34.2,
      discountEur: 0,
      totalEur: 34.2,
      pointsUsed: 0,
      pointsEarned: 20,
      hasReview: false,
      notes: 'Camião de longo curso — pronto a avaliar!',
      createdAt: isoTimestampDaysAgo(6, 8, 0),
      updatedAt: isoTimestampDaysAgo(6, 9, 40),
    },
    {
      id: 'bkg_demo_07',
      customerUid: 'demo_client_01',
      customerName: 'Ricardo Martins',
      segment: 'individual',
      vehicleId: 'veh_demo_04',
      licensePlate: 'BC-88-RM',
      vehicleType: 'suv',
      serviceId: 'svc_demo_4',
      serviceName: 'Higienização & Desinfeção a Ozono',
      assignedStaffUid: 'demo_staff_02',
      assignedStaffName: 'Inês Oliveira',
      bayNumber: 2,
      scheduledDate: isoDateDaysAgo(14),
      scheduledSlot: '11:30',
      status: 'completed',
      paymentMethod: 'mbway',
      subtotalEur: 46.8,
      discountEur: 8.0,
      totalEur: 38.8,
      voucherCode: 'AF-LOYAL8',
      pointsUsed: 0,
      pointsEarned: 45,
      hasReview: true,
      createdAt: isoTimestampDaysAgo(14, 10, 0),
      updatedAt: isoTimestampDaysAgo(14, 12, 45),
    },
    // Additional rich historical data across 28 days for AdminDashboard Charts
    {
      id: 'bkg_demo_08',
      customerUid: 'demo_client_02',
      customerName: 'Mariana Costa',
      segment: 'individual',
      vehicleId: 'veh_demo_05',
      licensePlate: 'AB-45-CD',
      vehicleType: 'ligeiro',
      serviceId: 'svc_demo_3',
      serviceName: 'Detalhe Premium & Proteção Cerâmica',
      assignedStaffUid: 'demo_staff_01',
      assignedStaffName: 'Tiago Ferreira',
      bayNumber: 1,
      scheduledDate: isoDateDaysAgo(4),
      scheduledSlot: '14:00',
      status: 'completed',
      paymentMethod: 'card',
      subtotalEur: 58.0,
      discountEur: 0,
      totalEur: 58.0,
      pointsUsed: 0,
      pointsEarned: 70,
      hasReview: true,
      createdAt: isoTimestampDaysAgo(4, 12, 0),
      updatedAt: isoTimestampDaysAgo(4, 15, 45),
    },
    {
      id: 'bkg_demo_09',
      customerUid: 'demo_client_03',
      customerName: 'Henrique Nogueira',
      segment: 'fleet',
      fleetId: 'flt_demo_02',
      vehicleId: 'veh_demo_06',
      licensePlate: 'TJ-01-LX',
      vehicleType: 'comercial',
      serviceId: 'svc_demo_5',
      serviceName: 'Manutenção Frota B2B',
      assignedStaffUid: 'demo_staff_03',
      assignedStaffName: 'Mateus Santos',
      bayNumber: 3,
      scheduledDate: isoDateDaysAgo(9),
      scheduledSlot: '10:30',
      status: 'completed',
      paymentMethod: 'fleet_invoice',
      subtotalEur: 76.95,
      discountEur: 0,
      totalEur: 76.95,
      pointsUsed: 0,
      pointsEarned: 60,
      hasReview: false,
      createdAt: isoTimestampDaysAgo(9, 9, 0),
      updatedAt: isoTimestampDaysAgo(9, 12, 0),
    },
    {
      id: 'bkg_demo_10',
      customerUid: 'demo_client_04',
      customerName: 'Beatriz Almeida',
      segment: 'individual',
      vehicleId: 'veh_demo_07',
      licensePlate: 'MT-77-ZZ',
      vehicleType: 'motociclo',
      serviceId: 'svc_demo_1',
      serviceName: 'Lavagem Exterior Express',
      assignedStaffUid: 'demo_staff_04',
      assignedStaffName: 'Sofia Mendes',
      bayNumber: 1,
      scheduledDate: isoDateDaysAgo(11),
      scheduledSlot: '16:00',
      status: 'completed',
      paymentMethod: 'multibanco',
      subtotalEur: 9.8,
      discountEur: 0,
      totalEur: 9.8,
      pointsUsed: 0,
      pointsEarned: 15,
      hasReview: true,
      createdAt: isoTimestampDaysAgo(11, 14, 0),
      updatedAt: isoTimestampDaysAgo(11, 16, 30),
    },
    {
      id: 'bkg_demo_11',
      customerUid: 'demo_client_02',
      customerName: 'Mariana Costa',
      segment: 'individual',
      vehicleId: 'veh_demo_05',
      licensePlate: 'AB-45-CD',
      vehicleType: 'ligeiro',
      serviceId: 'svc_demo_2',
      serviceName: 'Lavagem Completa Interior & Exterior',
      assignedStaffUid: 'demo_staff_02',
      assignedStaffName: 'Inês Oliveira',
      bayNumber: 2,
      scheduledDate: isoDateDaysAgo(18),
      scheduledSlot: '15:00',
      status: 'completed',
      paymentMethod: 'mbway',
      subtotalEur: 26.0,
      discountEur: 3.0,
      totalEur: 23.0,
      voucherCode: 'AF-MARI03',
      pointsUsed: 0,
      pointsEarned: 30,
      hasReview: true,
      createdAt: isoTimestampDaysAgo(18, 12, 0),
      updatedAt: isoTimestampDaysAgo(18, 15, 55),
    },
    {
      id: 'bkg_demo_12',
      customerUid: 'demo_client_03',
      customerName: 'Henrique Nogueira',
      segment: 'fleet',
      fleetId: 'flt_demo_02',
      vehicleId: 'veh_demo_06',
      licensePlate: 'TJ-01-LX',
      vehicleType: 'pesado',
      serviceId: 'svc_demo_4',
      serviceName: 'Higienização & Desinfeção a Ozono',
      assignedStaffUid: 'demo_staff_02',
      assignedStaffName: 'Inês Oliveira',
      bayNumber: 4,
      scheduledDate: isoDateDaysAgo(21),
      scheduledSlot: '09:30',
      status: 'completed',
      paymentMethod: 'fleet_invoice',
      subtotalEur: 70.2,
      discountEur: 0,
      totalEur: 70.2,
      pointsUsed: 0,
      pointsEarned: 45,
      hasReview: false,
      createdAt: isoTimestampDaysAgo(21, 8, 30),
      updatedAt: isoTimestampDaysAgo(21, 11, 15),
    },
    {
      id: 'bkg_demo_13',
      customerUid: 'demo_client_04',
      customerName: 'Beatriz Almeida',
      segment: 'individual',
      vehicleId: 'veh_demo_07',
      licensePlate: 'MT-77-ZZ',
      vehicleType: 'suv',
      serviceId: 'svc_demo_3',
      serviceName: 'Detalhe Premium & Proteção Cerâmica',
      assignedStaffUid: 'demo_staff_01',
      assignedStaffName: 'Tiago Ferreira',
      bayNumber: 1,
      scheduledDate: isoDateDaysAgo(25),
      scheduledSlot: '11:30',
      status: 'completed',
      paymentMethod: 'card',
      subtotalEur: 69.6,
      discountEur: 0,
      totalEur: 69.6,
      pointsUsed: 0,
      pointsEarned: 70,
      hasReview: true,
      createdAt: isoTimestampDaysAgo(25, 9, 45),
      updatedAt: isoTimestampDaysAgo(25, 13, 30),
    },
    {
      id: 'bkg_demo_14',
      customerUid: 'demo_client_02',
      customerName: 'Mariana Costa',
      segment: 'individual',
      vehicleId: 'veh_demo_05',
      licensePlate: 'AB-45-CD',
      vehicleType: 'ligeiro',
      serviceId: 'svc_demo_1',
      serviceName: 'Lavagem Exterior Express',
      assignedStaffUid: 'demo_staff_04',
      assignedStaffName: 'Sofia Mendes',
      bayNumber: 2,
      scheduledDate: isoDateDaysAgo(27),
      scheduledSlot: '17:00',
      status: 'completed',
      paymentMethod: 'multibanco',
      subtotalEur: 14.0,
      discountEur: 0,
      totalEur: 14.0,
      pointsUsed: 0,
      pointsEarned: 15,
      hasReview: false,
      createdAt: isoTimestampDaysAgo(27, 15, 0),
      updatedAt: isoTimestampDaysAgo(27, 17, 30),
    },
  ];

  const vouchers: Voucher[] = [
    {
      id: 'vch_demo_01',
      code: 'AF-FROTA10',
      ownerUid: 'demo_client_01',
      type: 'admin_promo',
      discountPercent: 0,
      discountFixedEur: 10,
      pointsCost: 0,
      status: 'active',
      expiresAt: isoDateDaysAhead(45),
      createdAt: isoTimestampDaysAgo(10),
      updatedAt: isoTimestampDaysAgo(10),
    },
    {
      id: 'vch_demo_02',
      code: 'BEMVINDO-DEMO',
      ownerUid: 'demo_client_01',
      type: 'referral_bonus',
      discountPercent: 15,
      discountFixedEur: 0,
      pointsCost: 0,
      status: 'active',
      expiresAt: isoDateDaysAhead(30),
      createdAt: isoTimestampDaysAgo(15),
      updatedAt: isoTimestampDaysAgo(15),
    },
    {
      id: 'vch_demo_03',
      code: 'AF-FLEET1',
      ownerUid: 'demo_client_01',
      type: 'loyalty_redeem',
      discountPercent: 0,
      discountFixedEur: 3,
      pointsCost: 100,
      status: 'used',
      usedBookingId: 'bkg_demo_01',
      expiresAt: isoDateDaysAhead(20),
      createdAt: isoTimestampDaysAgo(20),
      updatedAt: isoTimestampDaysAgo(0),
    },
  ];

  const loyaltyTransactions: LoyaltyTransaction[] = [
    {
      id: 'ltx_demo_01',
      userUid: 'demo_client_01',
      bookingId: 'bkg_demo_05',
      pointsDelta: 20,
      reason: 'Lavagem concluída · AX-12-TR',
      createdAt: isoTimestampDaysAgo(2, 10, 10),
    },
    {
      id: 'ltx_demo_02',
      userUid: 'demo_client_01',
      bookingId: 'bkg_demo_06',
      pointsDelta: 20,
      reason: 'Lavagem concluída · AX-90-PS',
      createdAt: isoTimestampDaysAgo(6, 9, 40),
    },
    {
      id: 'ltx_demo_03',
      userUid: 'demo_client_01',
      bookingId: 'bkg_demo_07',
      pointsDelta: 45,
      reason: 'Lavagem concluída · BC-88-RM',
      createdAt: isoTimestampDaysAgo(14, 12, 45),
    },
    {
      id: 'ltx_demo_04',
      userUid: 'demo_client_01',
      pointsDelta: -100,
      reason: 'Voucher gerado (AF-FLEET1 · Vale € 3,00)',
      createdAt: isoTimestampDaysAgo(20, 16, 0),
    },
    {
      id: 'ltx_demo_05',
      userUid: 'demo_client_01',
      pointsDelta: 435,
      reason: 'Bónus de ativação Frota Atlântico B2B',
      createdAt: isoTimestampDaysAgo(65, 11, 35),
    },
  ];

  const washReviews: WashReview[] = [
    {
      id: 'bkg_demo_05',
      bookingId: 'bkg_demo_05',
      customerUid: 'demo_client_01',
      customerName: 'Ricardo Martins',
      staffUid: 'demo_staff_03',
      staffName: 'Mateus Santos',
      serviceName: 'Manutenção Frota B2B',
      rating: 5,
      comment: 'Excelente rapidez na baía de comerciais. A carrinha saiu impecável para a rota da manhã.',
      isPublic: true,
      createdAt: isoTimestampDaysAgo(2, 11, 15),
    },
    {
      id: 'bkg_demo_07',
      bookingId: 'bkg_demo_07',
      customerUid: 'demo_client_01',
      customerName: 'Ricardo Martins',
      staffUid: 'demo_staff_02',
      staffName: 'Inês Oliveira',
      serviceName: 'Higienização & Desinfeção a Ozono',
      rating: 5,
      comment: 'Cheiro neutro e estofos completamente renovados. Atendimento muito atencioso.',
      isPublic: true,
      createdAt: isoTimestampDaysAgo(13, 18, 0),
    },
    {
      id: 'bkg_demo_08',
      bookingId: 'bkg_demo_08',
      customerUid: 'demo_client_02',
      customerName: 'Mariana Costa',
      staffUid: 'demo_staff_01',
      staffName: 'Tiago Ferreira',
      serviceName: 'Detalhe Premium & Proteção Cerâmica',
      rating: 5,
      comment: 'Acabamento cerâmico brilhante e jantes sem qualquer resíduo. Vale cada euro!',
      isPublic: true,
      createdAt: isoTimestampDaysAgo(3, 19, 10),
    },
    {
      id: 'bkg_demo_10',
      bookingId: 'bkg_demo_10',
      customerUid: 'demo_client_04',
      customerName: 'Beatriz Almeida',
      staffUid: 'demo_staff_04',
      staffName: 'Sofia Mendes',
      serviceName: 'Lavagem Exterior Express',
      rating: 4,
      comment: 'Muito rápido e cuidado com os cromados da mota. Voltarei em breve.',
      isPublic: true,
      createdAt: isoTimestampDaysAgo(10, 17, 25),
    },
    {
      id: 'bkg_demo_11',
      bookingId: 'bkg_demo_11',
      customerUid: 'demo_client_02',
      customerName: 'Mariana Costa',
      staffUid: 'demo_staff_02',
      staffName: 'Inês Oliveira',
      serviceName: 'Lavagem Completa Interior & Exterior',
      rating: 5,
      comment: 'Interior aspirado ao pormenor e entrega antes da hora prevista.',
      isPublic: true,
      createdAt: isoTimestampDaysAgo(17, 16, 40),
    },
    {
      id: 'bkg_demo_13',
      bookingId: 'bkg_demo_13',
      customerUid: 'demo_client_04',
      customerName: 'Beatriz Almeida',
      staffUid: 'demo_staff_01',
      staffName: 'Tiago Ferreira',
      serviceName: 'Detalhe Premium & Proteção Cerâmica',
      rating: 5,
      comment: 'Profissionalismo exemplar do Tiago. O carro parece acabado de sair do stand.',
      isPublic: true,
      createdAt: isoTimestampDaysAgo(24, 15, 0),
    },
  ];

  const supportThreads: SupportThread[] = [
    {
      id: 'demo_client_01',
      customerUid: 'demo_client_01',
      customerName: 'Ricardo Martins',
      customerEmail: 'demo@aquafrota.com',
      lastMessage: 'A sua carrinha AX-13-TR já está em lavagem na Baía 2 com o Mateus.',
      lastSenderRole: 'staff',
      unreadByStaff: false,
      unreadByCustomer: true,
      createdAt: isoTimestampDaysAgo(0, 10, 15),
      updatedAt: isoTimestampDaysAgo(0, 14, 12),
    },
    {
      id: 'demo_client_02',
      customerUid: 'demo_client_02',
      customerName: 'Mariana Costa',
      customerEmail: 'mariana.costa@exemplo.pt',
      lastMessage: 'Obrigada! Passo por aí às 15:45 para levantar o Golf.',
      lastSenderRole: 'client',
      unreadByStaff: true,
      unreadByCustomer: false,
      createdAt: isoTimestampDaysAgo(0, 11, 0),
      updatedAt: isoTimestampDaysAgo(0, 15, 28),
    },
  ];

  const supportMessages: Record<string, SupportMessage[]> = {
    demo_client_01: [
      {
        id: 'msg_demo_01',
        threadId: 'demo_client_01',
        senderUid: 'demo_client_01',
        senderName: 'Ricardo Martins',
        senderRole: 'client',
        content: 'Bom dia! Precisamos da Renault Master AX-13-TR pronta antes das 16:00 para entregas.',
        createdAt: isoTimestampDaysAgo(0, 10, 15),
      },
      {
        id: 'msg_demo_02',
        threadId: 'demo_client_01',
        senderUid: 'demo_staff_02',
        senderName: 'Inês Oliveira',
        senderRole: 'staff',
        content: 'Olá Ricardo! Já sinalizámos prioridade para a frota Atlântico. Fica pronta antes das 15:30.',
        createdAt: isoTimestampDaysAgo(0, 10, 28),
      },
      {
        id: 'msg_demo_03',
        threadId: 'demo_client_01',
        senderUid: 'demo_staff_02',
        senderName: 'Inês Oliveira',
        senderRole: 'staff',
        content: 'A sua carrinha AX-13-TR já está em lavagem na Baía 2 com o Mateus.',
        createdAt: isoTimestampDaysAgo(0, 14, 12),
      },
    ],
    demo_client_02: [
      {
        id: 'msg_demo_04',
        threadId: 'demo_client_02',
        senderUid: 'demo_staff_04',
        senderName: 'Sofia Mendes',
        senderRole: 'staff',
        content: 'Olá Mariana! O seu Volkswagen Golf já está em fase de acabamento final.',
        createdAt: isoTimestampDaysAgo(0, 15, 20),
      },
      {
        id: 'msg_demo_05',
        threadId: 'demo_client_02',
        senderUid: 'demo_client_02',
        senderName: 'Mariana Costa',
        senderRole: 'client',
        content: 'Obrigada! Passo por aí às 15:45 para levantar o Golf.',
        createdAt: isoTimestampDaysAgo(0, 15, 28),
      },
    ],
  };

  const carWashTenants: CarWashTenant[] = [
    {
      id: 'tnt_demo_01',
      ownerUid: 'demo_client_01',
      businessName: 'Brilho Urbano Lavajato',
      washType: 'manual',
      ownerName: 'Ricardo Martins',
      email: 'demo@aquafrota.com',
      phone: '+351 965 432 110',
      nif: '509123456',
      city: 'Lisboa',
      baysCount: 4,
      planId: saasPlans[1]?.id ?? 'plan_demo_2',
      planName: saasPlans[1]?.name ?? 'Profissional',
      billingCycle: 'monthly',
      monthlyPriceEur: 119,
      status: 'active',
      referredByCode: 'AQUAFROTA-SAAS-10',
      discountPercent: 15,
      notes: 'Cliente referência com módulo de vouchers e frotas locais.',
      createdAt: isoTimestampDaysAgo(140, 10, 0),
      updatedAt: isoTimestampDaysAgo(2, 11, 30),
    },
    {
      id: 'tnt_demo_02',
      businessName: 'AutoPista Boavista',
      washType: 'self_service',
      ownerName: 'Henrique Almeida',
      email: 'geral@autopistaboavista.pt',
      phone: '+351 914 220 880',
      nif: '514889302',
      city: 'Porto',
      baysCount: 6,
      planId: saasPlans[1]?.id ?? 'plan_demo_2',
      planName: saasPlans[1]?.name ?? 'Profissional',
      billingCycle: 'annual',
      monthlyPriceEur: 95,
      status: 'active',
      notes: 'Pista self-service 24h com pagamentos MB WAY.',
      createdAt: isoTimestampDaysAgo(108, 9, 15),
      updatedAt: isoTimestampDaysAgo(5, 14, 0),
    },
    {
      id: 'tnt_demo_03',
      businessName: 'Studio Cerâmico Tejo',
      washType: 'detailing',
      ownerName: 'Beatriz Nogueira',
      email: 'contacto@studioceramico.pt',
      phone: '+351 938 710 445',
      nif: '516442019',
      city: 'Cascais',
      baysCount: 3,
      planId: saasPlans[2]?.id ?? 'plan_demo_3',
      planName: saasPlans[2]?.name ?? 'Frota & Multi-Unidade',
      billingCycle: 'monthly',
      monthlyPriceEur: 249,
      status: 'active',
      referredByCode: 'AQUAFROTA-SAAS-10',
      discountPercent: 15,
      notes: 'Detalhe automotivo premium e proteção cerâmica.',
      createdAt: isoTimestampDaysAgo(74, 11, 0),
      updatedAt: isoTimestampDaysAgo(1, 16, 40),
    },
    {
      id: 'tnt_demo_04',
      businessName: 'EcoVapor Express',
      washType: 'eco_steam',
      ownerName: 'Diogo Tavares',
      email: 'diogo@ecovaporexpress.pt',
      phone: '+351 927 331 990',
      nif: '517220841',
      city: 'Coimbra',
      baysCount: 2,
      planId: saasPlans[0]?.id ?? 'plan_demo_1',
      planName: saasPlans[0]?.name ?? 'Essencial',
      billingCycle: 'monthly',
      monthlyPriceEur: 49,
      status: 'trial',
      notes: 'Período de teste de 14 dias — lavagem ecológica a vapor.',
      createdAt: isoTimestampDaysAgo(9, 14, 20),
      updatedAt: isoTimestampDaysAgo(1, 9, 10),
    },
    {
      id: 'tnt_demo_05',
      businessName: 'VeloWash Domicílio',
      washType: 'mobile',
      ownerName: 'Carla Sousa',
      email: 'carla@velowash.pt',
      phone: '+351 961 504 332',
      nif: '515903774',
      city: 'Faro',
      baysCount: 2,
      planId: saasPlans[0]?.id ?? 'plan_demo_1',
      planName: saasPlans[0]?.name ?? 'Essencial',
      billingCycle: 'annual',
      monthlyPriceEur: 39,
      status: 'active',
      referredByCode: 'AQUAFROTA-SAAS-10',
      discountPercent: 15,
      notes: 'Duas carrinhas equipadas para atendimento móvel.',
      createdAt: isoTimestampDaysAgo(52, 8, 45),
      updatedAt: isoTimestampDaysAgo(3, 18, 0),
    },
    {
      id: 'tnt_demo_06',
      businessName: 'NorteCarga Pesados',
      washType: 'fleet_heavy',
      ownerName: 'António Pires',
      email: 'operacoes@nortecarga-wash.pt',
      phone: '+351 912 889 102',
      nif: '510334918',
      city: 'Braga',
      baysCount: 5,
      planId: saasPlans[2]?.id ?? 'plan_demo_3',
      planName: saasPlans[2]?.name ?? 'Frota & Multi-Unidade',
      billingCycle: 'annual',
      monthlyPriceEur: 199,
      status: 'past_due',
      notes: 'Estação independente especializada em camiões e autocarros.',
      createdAt: isoTimestampDaysAgo(160, 10, 30),
      updatedAt: isoTimestampDaysAgo(4, 12, 0),
    },
  ];

  const saasReferral: SaasReferralConfig = {
    code: 'AQUAFROTA-SAAS-10',
    ownerName: 'Equipa AquaFrota SaaS',
    inviterDiscountPercent: 20,
    inviteeDiscountPercent: 15,
    creditPerReferralEur: 25,
    totalCreditsEur: 75,
    notes: 'Partilhe o link com donos de lavajatos independentes para acumular descontos e créditos na plataforma.',
  };

  return {
    users,
    staffPublic,
    fleets,
    vehicles,
    services,
    saasPlans,
    carWashTenants,
    saasReferral,
    bookings,
    vouchers,
    loyaltyTransactions,
    washReviews,
    supportThreads,
    supportMessages,
  };
}

let dbCache: DemoDatabase | null = null;
const listeners = new Set<() => void>();

function loadDb(): DemoDatabase {
  if (dbCache) return dbCache;
  try {
    const raw = sessionStorage.getItem(STATE_KEY);
    if (raw) {
      dbCache = JSON.parse(raw) as DemoDatabase;
      return dbCache;
    }
  } catch {
    // Fallback to fresh seed
  }
  dbCache = buildSeedDatabase();
  saveDb();
  return dbCache;
}

function saveDb(): void {
  if (!dbCache) return;
  try {
    sessionStorage.setItem(STATE_KEY, JSON.stringify(dbCache));
  } catch {
    // Ignore storage quota issues
  }
}

function emit(): void {
  saveDb();
  listeners.forEach((fn) => fn());
}

export function subscribeDemoStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDemoSessionUid(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function isDemoSessionActive(): boolean {
  return Boolean(getDemoSessionUid());
}

export function authenticateDemoCredentials(
  email: string,
  password: string,
): UserProfile | null {
  const normalized = email.trim().toLowerCase();
  const match = Object.values(DEMO_CREDENTIALS).find(
    (c) => c.email.toLowerCase() === normalized && c.password === password,
  );
  if (!match) return null;

  const db = loadDb();
  const user = db.users.find((u) => u.uid === match.uid);
  if (!user) return null;

  try {
    sessionStorage.setItem(SESSION_KEY, match.uid);
  } catch {
    // Ignore
  }
  emit();
  return user;
}

export function switchDemoAccount(target: 'admin' | 'client'): UserProfile | null {
  const cred = DEMO_CREDENTIALS[target];
  return authenticateDemoCredentials(cred.email, cred.password);
}

export function clearDemoSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
  emit();
}

export function resetDemoDatabase(): void {
  dbCache = buildSeedDatabase();
  emit();
}

export function getDemoSnapshot(): DemoDatabase {
  const db = loadDb();
  return {
    users: [...db.users],
    staffPublic: [...db.staffPublic],
    fleets: [...db.fleets],
    vehicles: [...db.vehicles],
    services: [...db.services],
    saasPlans: [...db.saasPlans],
    carWashTenants: [...db.carWashTenants],
    saasReferral: { ...db.saasReferral },
    bookings: [...db.bookings],
    vouchers: [...db.vouchers],
    loyaltyTransactions: [...db.loyaltyTransactions],
    washReviews: [...db.washReviews],
    supportThreads: [...db.supportThreads],
    supportMessages: { ...db.supportMessages },
  };
}

export function getDemoMessages(threadId: string): SupportMessage[] {
  const db = loadDb();
  return [...(db.supportMessages[threadId] ?? [])];
}

// ---------- Demo CRUD Mutations ----------

export function demoUpdateUserProfile(
  uid: string,
  updates: {
    firstName: string;
    lastName: string;
    phone: string;
    preferredPaymentMethod: PaymentMethod;
  },
): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.users = db.users.map((u) =>
    u.uid === uid
      ? {
          ...u,
          firstName: updates.firstName.trim(),
          lastName: updates.lastName.trim(),
          phone: updates.phone.trim(),
          preferredPaymentMethod: updates.preferredPaymentMethod,
          updatedAt: now,
        }
      : u,
  );
  emit();
}

export function demoDeleteOwnUser(uid: string): void {
  const db = loadDb();
  db.users = db.users.filter((u) => u.uid !== uid);
  clearDemoSession();
}

export function demoCreateFleet(params: {
  ownerUid: string;
  companyName: string;
  nif: string;
  contactEmail: string;
  monthlyLimitEur: number;
}): string {
  const db = loadDb();
  const id = makeId('flt');
  const now = new Date().toISOString();
  db.fleets.push({
    id,
    ownerUid: params.ownerUid,
    companyName: params.companyName.trim(),
    nif: params.nif.trim(),
    contactEmail: params.contactEmail.trim(),
    monthlyLimitEur: Math.max(0, Number(params.monthlyLimitEur) || 0),
    status: 'active',
    createdAt: now,
    updatedAt: now,
  });
  db.users = db.users.map((u) =>
    u.uid === params.ownerUid ? { ...u, fleetId: id, updatedAt: now } : u,
  );
  emit();
  return id;
}

export function demoUpdateFleet(
  fleetId: string,
  updates: {
    companyName: string;
    nif: string;
    contactEmail: string;
    monthlyLimitEur: number;
  },
): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.fleets = db.fleets.map((f) =>
    f.id === fleetId
      ? {
          ...f,
          companyName: updates.companyName.trim(),
          nif: updates.nif.trim(),
          contactEmail: updates.contactEmail.trim(),
          monthlyLimitEur: Math.max(0, Number(updates.monthlyLimitEur) || 0),
          updatedAt: now,
        }
      : f,
  );
  emit();
}

export function demoDeleteFleet(fleetId: string, ownerUid: string): void {
  const db = loadDb();
  db.fleets = db.fleets.filter((f) => f.id !== fleetId);
  db.users = db.users.map((u) => (u.uid === ownerUid ? { ...u, fleetId: undefined } : u));
  emit();
}

export function demoAddVehicle(params: {
  ownerUid: string;
  fleetId?: string;
  licensePlate: string;
  vehicleType: VehicleType;
  brandModel: string;
  color?: string;
}): string {
  const db = loadDb();
  const id = makeId('veh');
  const now = new Date().toISOString();
  db.vehicles.push({
    id,
    ownerUid: params.ownerUid,
    fleetId: params.fleetId,
    licensePlate: params.licensePlate.trim().toUpperCase(),
    vehicleType: params.vehicleType,
    brandModel: params.brandModel.trim(),
    color: params.color?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  });
  emit();
  return id;
}

export function demoUpdateVehicle(
  vehicleId: string,
  updates: {
    licensePlate: string;
    vehicleType: VehicleType;
    brandModel: string;
    color?: string;
    fleetId?: string;
  },
): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.vehicles = db.vehicles.map((v) =>
    v.id === vehicleId
      ? {
          ...v,
          licensePlate: updates.licensePlate.trim().toUpperCase(),
          vehicleType: updates.vehicleType,
          brandModel: updates.brandModel.trim(),
          color: updates.color?.trim() || undefined,
          fleetId: updates.fleetId,
          updatedAt: now,
        }
      : v,
  );
  emit();
}

export function demoRemoveVehicle(vehicleId: string): void {
  const db = loadDb();
  db.vehicles = db.vehicles.filter((v) => v.id !== vehicleId);
  emit();
}

export function demoCreateBookings(params: {
  user: UserProfile;
  vehicles: Vehicle[];
  service: ServicePackage;
  scheduledDate: string;
  scheduledSlot: string;
  paymentMethod: PaymentMethod;
  voucher?: Voucher | null;
  usePointsDiscount: boolean;
  notes?: string;
  multiplierMap: Record<VehicleType, number>;
}): string[] {
  const db = loadDb();
  const now = new Date().toISOString();
  const bookingIds: string[] = [];
  let remainingPoints = params.user.loyaltyPoints;
  let totalPointsUsed = 0;

  params.vehicles.forEach((vehicle, index) => {
    const bookingId = makeId(`bkg_${index}`);
    bookingIds.push(bookingId);
    const subtotalEur = Number(
      (params.service.basePriceEur * (params.multiplierMap[vehicle.vehicleType] ?? 1)).toFixed(2),
    );
    let discountEur = 0;
    let voucherCode: string | undefined;
    let pointsUsed = 0;

    if (index === 0 && params.voucher && params.voucher.status === 'active') {
      voucherCode = params.voucher.code;
      discountEur =
        params.voucher.discountPercent > 0
          ? Number(((subtotalEur * params.voucher.discountPercent) / 100).toFixed(2))
          : Math.min(subtotalEur, params.voucher.discountFixedEur);
      db.vouchers = db.vouchers.map((v) =>
        v.id === params.voucher!.id
          ? { ...v, status: 'used', usedBookingId: bookingId, updatedAt: now }
          : v,
      );
    } else if (index === 0 && params.usePointsDiscount && remainingPoints >= 100) {
      pointsUsed = 100;
      remainingPoints -= 100;
      totalPointsUsed += 100;
      discountEur = Math.min(subtotalEur, 2.5);
    }

    db.bookings.unshift({
      id: bookingId,
      customerUid: params.user.uid,
      customerName: `${params.user.firstName} ${params.user.lastName}`,
      segment: vehicle.fleetId ? 'fleet' : 'individual',
      fleetId: vehicle.fleetId,
      vehicleId: vehicle.id,
      licensePlate: vehicle.licensePlate,
      vehicleType: vehicle.vehicleType,
      serviceId: params.service.id,
      serviceName: params.service.name,
      scheduledDate: params.scheduledDate,
      scheduledSlot: params.scheduledSlot,
      status: 'scheduled',
      paymentMethod: params.paymentMethod,
      subtotalEur,
      discountEur,
      totalEur: Number(Math.max(0, subtotalEur - discountEur).toFixed(2)),
      voucherCode,
      pointsUsed,
      pointsEarned: params.service.pointsReward,
      hasReview: false,
      notes: params.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    });
  });

  if (totalPointsUsed > 0) {
    db.users = db.users.map((u) =>
      u.uid === params.user.uid
        ? { ...u, loyaltyPoints: Math.max(0, u.loyaltyPoints - totalPointsUsed), updatedAt: now }
        : u,
    );
    db.loyaltyTransactions.unshift({
      id: makeId('ltx'),
      userUid: params.user.uid,
      bookingId: bookingIds[0],
      pointsDelta: -totalPointsUsed,
      reason: `Desconto aplicado no agendamento (${params.service.name})`,
      createdAt: now,
    });
  }

  emit();
  return bookingIds;
}

export function demoCancelBooking(bookingId: string): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.bookings = db.bookings.map((b) =>
    b.id === bookingId ? { ...b, status: 'cancelled', updatedAt: now } : b,
  );
  emit();
}

export function demoAdvanceBooking(params: {
  booking: Booking;
  nextStatus: BookingStatus;
  staffUid?: string;
  staffName?: string;
  bayNumber?: number;
}): void {
  if (params.booking.status === params.nextStatus) return;
  const db = loadDb();
  const now = new Date().toISOString();
  const alreadyAwarded = db.loyaltyTransactions.some(
    (t) => t.bookingId === params.booking.id && t.pointsDelta > 0,
  );
  db.bookings = db.bookings.map((b) =>
    b.id === params.booking.id
      ? {
          ...b,
          status: params.nextStatus,
          assignedStaffUid: params.staffUid ?? b.assignedStaffUid,
          assignedStaffName: params.staffName ?? b.assignedStaffName,
          bayNumber: params.bayNumber ?? b.bayNumber,
          updatedAt: now,
        }
      : b,
  );

  if (
    params.nextStatus === 'completed' &&
    params.booking.status !== 'completed' &&
    !alreadyAwarded
  ) {
    const earned = params.booking.pointsEarned || 15;
    db.users = db.users.map((u) =>
      u.uid === params.booking.customerUid
        ? { ...u, loyaltyPoints: (u.loyaltyPoints || 0) + earned, updatedAt: now }
        : u,
    );
    db.loyaltyTransactions.unshift({
      id: makeId('ltx'),
      userUid: params.booking.customerUid,
      bookingId: params.booking.id,
      pointsDelta: earned,
      reason: `Lavagem concluída · ${params.booking.licensePlate}`,
      createdAt: now,
    });
  }

  emit();
}

export function demoRedeemVoucher(params: { user: UserProfile; tierId: string }): string {
  const tier = VOUCHER_TIERS.find((t) => t.id === params.tierId);
  if (!tier) throw new Error('Nível de voucher inválido.');
  if (params.user.loyaltyPoints < tier.pointsCost) {
    throw new Error('Pontos insuficientes para gerar este voucher.');
  }
  const db = loadDb();
  const now = new Date().toISOString();
  const code = `AF-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  db.users = db.users.map((u) =>
    u.uid === params.user.uid
      ? { ...u, loyaltyPoints: u.loyaltyPoints - tier.pointsCost, updatedAt: now }
      : u,
  );
  db.vouchers.unshift({
    id: makeId('vch'),
    code,
    ownerUid: params.user.uid,
    type: 'loyalty_redeem',
    discountPercent: 0,
    discountFixedEur: tier.discountFixedEur,
    pointsCost: tier.pointsCost,
    status: 'active',
    expiresAt: isoDateDaysAhead(60),
    createdAt: now,
    updatedAt: now,
  });
  db.loyaltyTransactions.unshift({
    id: makeId('ltx'),
    userUid: params.user.uid,
    pointsDelta: -tier.pointsCost,
    reason: `Voucher gerado (${code} · ${tier.label})`,
    createdAt: now,
  });
  emit();
  return code;
}

export function demoAdminCreatePromoVoucher(params: {
  ownerUid: string;
  discountPercent: number;
  discountFixedEur: number;
  daysValid: number;
}): string {
  const db = loadDb();
  const now = new Date().toISOString();
  const code = `PRO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  db.vouchers.unshift({
    id: makeId('vch_adm'),
    code,
    ownerUid: params.ownerUid,
    type: 'admin_promo',
    discountPercent: Math.min(100, Math.max(0, params.discountPercent)),
    discountFixedEur: Math.min(500, Math.max(0, params.discountFixedEur)),
    pointsCost: 0,
    status: 'active',
    expiresAt: isoDateDaysAhead(Math.max(7, params.daysValid)),
    createdAt: now,
    updatedAt: now,
  });
  emit();
  return code;
}

export function demoSubmitWashReview(params: {
  booking: Booking;
  rating: number;
  comment: string;
}): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.washReviews.unshift({
    id: params.booking.id,
    bookingId: params.booking.id,
    customerUid: params.booking.customerUid,
    customerName: params.booking.customerName,
    staffUid: params.booking.assignedStaffUid,
    staffName: params.booking.assignedStaffName,
    serviceName: params.booking.serviceName,
    rating: Math.min(5, Math.max(0, Math.round(params.rating))),
    comment: params.comment.trim(),
    isPublic: true,
    createdAt: now,
  });
  db.bookings = db.bookings.map((b) =>
    b.id === params.booking.id ? { ...b, hasReview: true, updatedAt: now } : b,
  );
  emit();
}

export function demoSendSupportMessage(params: {
  threadUid: string;
  customerName: string;
  customerEmail?: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
}): void {
  const trimmed = params.content.trim();
  if (!trimmed) return;
  const db = loadDb();
  const now = new Date().toISOString();
  const isClient = params.senderRole === 'client';

  const existingThread = db.supportThreads.find((t) => t.id === params.threadUid);
  if (existingThread) {
    existingThread.lastMessage = trimmed;
    existingThread.lastSenderRole = params.senderRole;
    existingThread.unreadByStaff = isClient;
    existingThread.unreadByCustomer = !isClient;
    existingThread.updatedAt = now;
  } else {
    db.supportThreads.unshift({
      id: params.threadUid,
      customerUid: params.threadUid,
      customerName: params.customerName,
      customerEmail: params.customerEmail,
      lastMessage: trimmed,
      lastSenderRole: params.senderRole,
      unreadByStaff: isClient,
      unreadByCustomer: !isClient,
      createdAt: now,
      updatedAt: now,
    });
  }

  db.supportThreads.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));

  const list = db.supportMessages[params.threadUid] ?? [];
  list.push({
    id: makeId('msg'),
    threadId: params.threadUid,
    senderUid: params.senderUid,
    senderName: params.senderName,
    senderRole: params.senderRole,
    content: trimmed,
    createdAt: now,
  });
  db.supportMessages[params.threadUid] = list;
  emit();
}

export function demoMarkThreadRead(threadUid: string, readerRole: UserRole): void {
  const db = loadDb();
  const thread = db.supportThreads.find((t) => t.id === threadUid);
  if (!thread) return;
  const changed =
    readerRole === 'client' ? thread.unreadByCustomer : thread.unreadByStaff;
  if (!changed) return;
  if (readerRole === 'client') {
    thread.unreadByCustomer = false;
  } else {
    thread.unreadByStaff = false;
  }
  emit();
}

function syncDemoStaffPublic(db: DemoDatabase): void {
  db.staffPublic = db.users
    .filter((u) => u.role === 'staff' || u.role === 'admin')
    .map((u) => ({
      uid: u.uid,
      displayName: `${u.firstName} ${u.lastName}`,
      specialty: u.specialty || 'Especialista de Lavagem',
      isActive: u.isActive,
      updatedAt: u.updatedAt,
    }));
}

export function demoAdminCreateUser(params: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredPaymentMethod: PaymentMethod;
  loyaltyPoints: number;
  specialty?: string;
  fleetId?: string;
  isActive: boolean;
}): string {
  const db = loadDb();
  const uid = makeId(params.role === 'client' ? 'demo_cli' : 'demo_emp');
  const now = new Date().toISOString();
  const clean = params.firstName.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4).padEnd(4, 'X');
  db.users.push({
    uid,
    firstName: params.firstName.trim(),
    lastName: params.lastName.trim(),
    email: params.email.trim(),
    phone: params.phone.trim(),
    role: params.role,
    preferredPaymentMethod: params.preferredPaymentMethod,
    loyaltyPoints: Math.max(0, Math.round(Number(params.loyaltyPoints) || 0)),
    referralCode: `AQUA-${clean}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    specialty: params.specialty?.trim() || undefined,
    fleetId: params.fleetId?.trim() || undefined,
    isActive: params.isActive,
    createdAt: now,
    updatedAt: now,
  });
  syncDemoStaffPublic(db);
  emit();
  return uid;
}

export function demoAdminUpdateUser(params: {
  targetUser: UserProfile;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredPaymentMethod: PaymentMethod;
  loyaltyPoints: number;
  specialty?: string;
  fleetId?: string;
  isActive: boolean;
}): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.users = db.users.map((u) =>
    u.uid === params.targetUser.uid
      ? {
          ...u,
          firstName: params.firstName.trim(),
          lastName: params.lastName.trim(),
          email: params.email.trim(),
          phone: params.phone.trim(),
          role: params.role,
          preferredPaymentMethod: params.preferredPaymentMethod,
          loyaltyPoints: Math.max(0, Math.round(Number(params.loyaltyPoints) || 0)),
          specialty: params.specialty?.trim() || undefined,
          fleetId: params.fleetId?.trim() || undefined,
          isActive: params.isActive,
          updatedAt: now,
        }
      : u,
  );
  syncDemoStaffPublic(db);
  emit();
}

export function demoAdminDeleteUser(targetUser: UserProfile): void {
  const db = loadDb();
  db.users = db.users.filter((u) => u.uid !== targetUser.uid);
  syncDemoStaffPublic(db);
  emit();
}

export function demoAdminUpdateUserRole(params: {
  targetUser: UserProfile;
  role: UserRole;
  isActive: boolean;
  specialty?: string;
}): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.users = db.users.map((u) =>
    u.uid === params.targetUser.uid
      ? {
          ...u,
          role: params.role,
          isActive: params.isActive,
          specialty: params.specialty ?? u.specialty,
          updatedAt: now,
        }
      : u,
  );
  syncDemoStaffPublic(db);
  emit();
}

export function demoAdminUpdateFleetStatus(
  fleetId: string,
  status: FleetAccount['status'],
): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.fleets = db.fleets.map((f) =>
    f.id === fleetId ? { ...f, status, updatedAt: now } : f,
  );
  emit();
}

export function demoAdminSaveService(service: ServicePackage): void {
  const db = loadDb();
  const id = service.id || makeId('svc');
  const existingIdx = db.services.findIndex((s) => s.id === id);
  const next: ServicePackage = {
    id,
    name: service.name.trim(),
    description: service.description.trim(),
    category: service.category,
    basePriceEur: Math.max(1, Number(service.basePriceEur)),
    durationMinutes: Math.max(5, Number(service.durationMinutes)),
    pointsReward: Math.max(0, Number(service.pointsReward)),
    isActive: service.isActive,
  };
  if (existingIdx >= 0) {
    db.services[existingIdx] = next;
  } else {
    db.services.push(next);
  }
  emit();
}

export function demoAdminDeleteService(serviceId: string): void {
  const db = loadDb();
  db.services = db.services.filter((s) => s.id !== serviceId);
  emit();
}

export function demoAdminSaveSaasPlan(plan: SaasPlan): void {
  const db = loadDb();
  const id = plan.id || makeId('plan');
  const cleanFeatures = plan.features.map((f) => f.trim()).filter(Boolean).slice(0, 15);
  const next: SaasPlan = {
    ...plan,
    id,
    features: cleanFeatures.length > 0 ? cleanFeatures : ['Acesso completo ao portal AquaFrota'],
  };
  const existingIdx = db.saasPlans.findIndex((p) => p.id === id);
  if (existingIdx >= 0) {
    db.saasPlans[existingIdx] = next;
  } else {
    db.saasPlans.push(next);
  }
  emit();
}

export function demoAdminDeleteSaasPlan(planId: string): void {
  const db = loadDb();
  db.saasPlans = db.saasPlans.filter((p) => p.id !== planId);
  emit();
}

export function demoSaveTenant(tenant: CarWashTenant): void {
  const db = loadDb();
  const now = new Date().toISOString();
  const id = tenant.id || makeId('tnt');
  const existingIdx = db.carWashTenants.findIndex((t) => t.id === id);
  const next: CarWashTenant = {
    ...tenant,
    id,
    businessName: tenant.businessName.trim(),
    ownerName: tenant.ownerName.trim(),
    email: tenant.email.trim().toLowerCase(),
    phone: tenant.phone.trim(),
    nif: tenant.nif.trim(),
    city: tenant.city.trim(),
    baysCount: Math.max(1, Number(tenant.baysCount) || 1),
    monthlyPriceEur: Math.max(0, Number(tenant.monthlyPriceEur) || 0),
    discountPercent: Math.min(100, Math.max(0, Number(tenant.discountPercent) || 0)),
    createdAt: existingIdx >= 0 ? db.carWashTenants[existingIdx].createdAt : now,
    updatedAt: now,
  };
  if (existingIdx >= 0) {
    db.carWashTenants[existingIdx] = next;
  } else {
    db.carWashTenants.unshift(next);
    if (next.referredByCode && next.referredByCode.trim().toUpperCase() === db.saasReferral.code.toUpperCase()) {
      db.saasReferral.totalCreditsEur += db.saasReferral.creditPerReferralEur;
    }
  }
  emit();
}

export function demoDeleteTenant(tenantId: string): void {
  const db = loadDb();
  db.carWashTenants = db.carWashTenants.filter((t) => t.id !== tenantId);
  emit();
}

export function demoUpdateSaasReferral(partial: Partial<SaasReferralConfig>): void {
  const db = loadDb();
  db.saasReferral = {
    ...db.saasReferral,
    ...partial,
    code: (partial.code ?? db.saasReferral.code).trim().toUpperCase(),
  };
  emit();
}

export function demoCreateTenantVoucher(params: {
  ownerUid: string;
  code: string;
  discountPercent: number;
  discountFixedEur: number;
  expiresAt: string;
  description?: string;
  maxUses?: number;
}): Voucher {
  const db = loadDb();
  const cleanCode = params.code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (cleanCode.length < 4) {
    throw new Error('O código do voucher deve ter pelo menos 4 caracteres (letras, números ou hífen).');
  }
  if (db.vouchers.some((v) => v.code.toUpperCase() === cleanCode)) {
    throw new Error('Já existe um voucher com esse código.');
  }
  if (!params.expiresAt) {
    throw new Error('Defina uma data de validade para o voucher.');
  }
  const now = new Date().toISOString();
  const voucher: Voucher = {
    id: makeId('vch_tnt'),
    code: cleanCode,
    ownerUid: params.ownerUid,
    type: 'tenant_promo',
    discountPercent: Math.min(100, Math.max(0, Number(params.discountPercent) || 0)),
    discountFixedEur: Math.max(0, Number(params.discountFixedEur) || 0),
    pointsCost: 0,
    status: 'active',
    expiresAt: params.expiresAt,
    description: params.description?.trim() || 'Desconto promocional do lavajato',
    maxUses: params.maxUses && params.maxUses > 0 ? Math.floor(params.maxUses) : undefined,
    usedCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  db.vouchers.unshift(voucher);
  emit();
  return voucher;
}

export function demoUpdateVoucherStatus(voucherId: string, status: VoucherStatus): void {
  const db = loadDb();
  const now = new Date().toISOString();
  db.vouchers = db.vouchers.map((v) =>
    v.id === voucherId ? { ...v, status, updatedAt: now } : v,
  );
  emit();
}

export function demoDeleteVoucher(voucherId: string): void {
  const db = loadDb();
  db.vouchers = db.vouchers.filter((v) => v.id !== voucherId);
  emit();
}

