import { useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Building2,
  Check,
  Edit3,
  Layers,
  Plus,
  Search,
  Ticket,
  Trash2,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  adminCreatePromoVoucher,
  adminCreateUser,
  adminDeleteSaasPlan,
  adminDeleteService,
  adminDeleteUser,
  adminSaveSaasPlan,
  adminSaveService,
  adminUpdateFleetStatus,
  adminUpdateUser,
  adminUpdateUserRole,
  ensureSaasPlansSeeded,
  ensureServicesSeeded,
} from '../lib/firestoreService';
import {
  formatEur,
  PAYMENT_LABELS,
  ROLE_LABELS,
  type FleetAccount,
  type PaymentMethod,
  type SaasPlan,
  type ServicePackage,
  type UserProfile,
  type UserRole,
} from '../types';

interface AdminManagementViewProps {
  currentUser: UserProfile;
  users: UserProfile[];
  fleets: FleetAccount[];
  services: ServicePackage[];
  saasPlans: SaasPlan[];
}

type AdminSection = 'employees' | 'clients' | 'plans' | 'fleets_vouchers' | 'services';

interface UserDraft {
  mode: 'create' | 'edit';
  targetUser?: UserProfile;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredPaymentMethod: PaymentMethod;
  loyaltyPoints: number;
  specialty: string;
  fleetId: string;
  isActive: boolean;
}

const EMPTY_PLAN: SaasPlan = {
  id: '',
  name: '',
  audience: '',
  monthlyEur: 79,
  annualEur: 63,
  highlight: false,
  ctaLabel: 'Começar Agora',
  sortOrder: 4,
  isActive: true,
  features: ['Baías operacionais em tempo real', 'Agendamento online por matrícula'],
  baysLimit: '4 baías',
  bookingsLimit: '500 / mês',
  staffLimit: '6 contas',
  fleetsLimit: 'Até 2 empresas',
  analyticsLevel: 'Completo',
  supportLevel: 'Multi-operador',
};

export function AdminManagementView({
  currentUser,
  users,
  fleets,
  services,
  saasPlans,
}: AdminManagementViewProps) {
  const [section, setSection] = useState<AdminSection>('employees');
  const [roleBusyUid, setRoleBusyUid] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters & search for employees and clients
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState<'all' | 'staff' | 'admin' | 'inactive'>('all');
  const [clientSearch, setClientSearch] = useState('');
  const [clientFilter, setClientFilter] = useState<'all' | 'individual' | 'fleet' | 'inactive'>('all');

  // User CRUD modal & delete confirmation
  const [userDraft, setUserDraft] = useState<UserDraft | null>(null);
  const [userBusy, setUserBusy] = useState(false);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<UserProfile | null>(null);

  // Plan editor state
  const [editingPlan, setEditingPlan] = useState<SaasPlan | null>(null);
  const [newFeatureText, setNewFeatureText] = useState('');
  const [planBusy, setPlanBusy] = useState(false);

  // Service CRUD state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [svcName, setSvcName] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcCat, setSvcCat] = useState<ServicePackage['category']>('express');
  const [svcPrice, setSvcPrice] = useState('22');
  const [svcMinutes, setSvcMinutes] = useState('35');
  const [svcPoints, setSvcPoints] = useState('25');
  const [svcBusy, setSvcBusy] = useState(false);

  // Promo Voucher form
  const [voucherOwnerUid, setVoucherOwnerUid] = useState(() => users[0]?.uid ?? currentUser.uid);
  const [voucherPercent, setVoucherPercent] = useState('15');
  const [voucherFixed, setVoucherFixed] = useState('0');
  const [voucherDays, setVoucherDays] = useState('30');
  const [voucherBusy, setVoucherBusy] = useState(false);

  const sortedPlans = [...saasPlans].sort((a, b) => a.sortOrder - b.sortOrder);

  const employeeUsers = users.filter((u) => u.role === 'staff' || u.role === 'admin');
  const clientUsers = users.filter((u) => u.role === 'client');

  const filteredEmployees = employeeUsers.filter((u) => {
    const q = employeeSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q) ||
      (u.specialty ?? '').toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (employeeFilter === 'staff') return u.role === 'staff';
    if (employeeFilter === 'admin') return u.role === 'admin';
    if (employeeFilter === 'inactive') return !u.isActive;
    return true;
  });

  const filteredClients = clientUsers.filter((u) => {
    const q = clientSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.phone.toLowerCase().includes(q) ||
      u.referralCode.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (clientFilter === 'individual') return !u.fleetId;
    if (clientFilter === 'fleet') return Boolean(u.fleetId);
    if (clientFilter === 'inactive') return !u.isActive;
    return true;
  });

  const openCreateUser = (defaultRole: UserRole) => {
    setErrorMessage(null);
    setUserDraft({
      mode: 'create',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      role: defaultRole,
      preferredPaymentMethod: 'mbway',
      loyaltyPoints: 0,
      specialty: defaultRole === 'client' ? '' : 'Lavagem & Detalhe',
      fleetId: '',
      isActive: true,
    });
  };

  const openEditUser = (u: UserProfile) => {
    setErrorMessage(null);
    setUserDraft({
      mode: 'edit',
      targetUser: u,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email,
      phone: u.phone,
      role: u.role,
      preferredPaymentMethod: u.preferredPaymentMethod,
      loyaltyPoints: u.loyaltyPoints,
      specialty: u.specialty ?? '',
      fleetId: u.fleetId ?? '',
      isActive: u.isActive,
    });
  };

  const handleSaveUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!userDraft) return;
    setErrorMessage(null);

    if (
      userDraft.firstName.trim().length < 1 ||
      userDraft.lastName.trim().length < 1 ||
      userDraft.email.trim().length < 3 ||
      userDraft.phone.trim().length < 6
    ) {
      setErrorMessage('Preencha Nome, Sobrenome, Email e Telemóvel (mínimo 6 dígitos).');
      return;
    }

    setUserBusy(true);
    setStatusMessage(null);
    try {
      if (userDraft.mode === 'create') {
        await adminCreateUser({
          firstName: userDraft.firstName,
          lastName: userDraft.lastName,
          email: userDraft.email,
          phone: userDraft.phone,
          role: userDraft.role,
          preferredPaymentMethod: userDraft.preferredPaymentMethod,
          loyaltyPoints: userDraft.loyaltyPoints,
          specialty: userDraft.specialty,
          fleetId: userDraft.fleetId,
          isActive: userDraft.isActive,
        });
        setStatusMessage(
          `${ROLE_LABELS[userDraft.role]} ${userDraft.firstName} ${userDraft.lastName} criado com sucesso.`,
        );
      } else if (userDraft.targetUser) {
        await adminUpdateUser({
          targetUser: userDraft.targetUser,
          firstName: userDraft.firstName,
          lastName: userDraft.lastName,
          email: userDraft.email,
          phone: userDraft.phone,
          role: userDraft.role,
          preferredPaymentMethod: userDraft.preferredPaymentMethod,
          loyaltyPoints: userDraft.loyaltyPoints,
          specialty: userDraft.specialty,
          fleetId: userDraft.fleetId,
          isActive: userDraft.isActive,
        });
        setStatusMessage(
          `Registo de ${userDraft.firstName} ${userDraft.lastName} atualizado.`,
        );
      }
      setUserDraft(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao guardar registo.');
    } finally {
      setUserBusy(false);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!confirmDeleteTarget) return;
    setUserBusy(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await adminDeleteUser(confirmDeleteTarget);
      setStatusMessage(
        `Registo de ${confirmDeleteTarget.firstName} ${confirmDeleteTarget.lastName} eliminado.`,
      );
      setConfirmDeleteTarget(null);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Erro ao eliminar registo.');
    } finally {
      setUserBusy(false);
    }
  };

  const handleQuickStatusToggle = async (user: UserProfile) => {
    setRoleBusyUid(user.uid);
    setStatusMessage(null);
    try {
      await adminUpdateUserRole({
        targetUser: user,
        role: user.role,
        isActive: !user.isActive,
        specialty: user.specialty,
      });
      setStatusMessage(
        `${user.firstName} ${user.lastName} marcado como ${!user.isActive ? 'Ativo' : 'Suspenso'}.`,
      );
    } finally {
      setRoleBusyUid(null);
    }
  };

  const handleSavePlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPlan || !editingPlan.name.trim()) return;
    setPlanBusy(true);
    setStatusMessage(null);
    try {
      await adminSaveSaasPlan(editingPlan);
      setStatusMessage(
        `Plano "${editingPlan.name}" guardado e publicado na Landing Page.`,
      );
      setEditingPlan(null);
    } finally {
      setPlanBusy(false);
    }
  };

  const handleDeletePlan = async (plan: SaasPlan) => {
    setPlanBusy(true);
    setStatusMessage(null);
    try {
      await adminDeleteSaasPlan(plan.id);
      setStatusMessage(`Plano "${plan.name}" removido.`);
    } finally {
      setPlanBusy(false);
    }
  };

  const handleAddFeatureToPlan = () => {
    if (!editingPlan || !newFeatureText.trim()) return;
    if (editingPlan.features.length >= 15) return;
    setEditingPlan({
      ...editingPlan,
      features: [...editingPlan.features, newFeatureText.trim()],
    });
    setNewFeatureText('');
  };

  const handleMoveFeature = (idx: number, dir: -1 | 1) => {
    if (!editingPlan) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= editingPlan.features.length) return;
    const copy = [...editingPlan.features];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    setEditingPlan({ ...editingPlan, features: copy });
  };

  const handleSaveService = async (e: FormEvent) => {
    e.preventDefault();
    if (!svcName.trim() || !svcDesc.trim()) return;
    setSvcBusy(true);
    setStatusMessage(null);
    try {
      const existing = services.find((s) => s.id === editingServiceId);
      await adminSaveService({
        id: editingServiceId ?? '',
        name: svcName.trim(),
        description: svcDesc.trim(),
        category: svcCat,
        basePriceEur: Number(svcPrice) || 15,
        durationMinutes: Number(svcMinutes) || 30,
        pointsReward: Number(svcPoints) || 15,
        isActive: existing ? existing.isActive : true,
      });
      setEditingServiceId(null);
      setSvcName('');
      setSvcDesc('');
      setSvcPrice('22');
      setSvcMinutes('35');
      setSvcPoints('25');
      setStatusMessage(
        editingServiceId ? 'Serviço atualizado no catálogo.' : 'Serviço adicionado ao catálogo.',
      );
    } finally {
      setSvcBusy(false);
    }
  };

  const startEditService = (s: ServicePackage) => {
    setEditingServiceId(s.id);
    setSvcName(s.name);
    setSvcDesc(s.description);
    setSvcCat(s.category);
    setSvcPrice(String(s.basePriceEur));
    setSvcMinutes(String(s.durationMinutes));
    setSvcPoints(String(s.pointsReward));
  };

  const handleIssueVoucher = async (e: FormEvent) => {
    e.preventDefault();
    setVoucherBusy(true);
    setStatusMessage(null);
    try {
      const code = await adminCreatePromoVoucher({
        ownerUid: voucherOwnerUid || currentUser.uid,
        discountPercent: Number(voucherPercent) || 0,
        discountFixedEur: Number(voucherFixed) || 0,
        daysValid: Number(voucherDays) || 30,
      });
      setStatusMessage(`Voucher promocional ${code} emitido com sucesso.`);
    } finally {
      setVoucherBusy(false);
    }
  };

  const fleetNameById = (fleetId?: string) => {
    if (!fleetId) return null;
    return fleets.find((f) => f.id === fleetId)?.companyName ?? fleetId;
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">Administração & RBAC</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
          Gestão de Clientes, Funcionários, Planos SaaS e Serviços
        </h1>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            ['employees', `Funcionários (${employeeUsers.length})`],
            ['clients', `Clientes (${clientUsers.length})`],
            ['plans', 'Planos SaaS & Funcionalidades'],
            ['fleets_vouchers', 'Frotas & Vouchers'],
            ['services', 'Serviços de Lavagem'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSection(key)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              section === key
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {statusMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between gap-4">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-emerald-700 hover:text-emerald-900"
            aria-label="Fechar aviso"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMessage && !userDraft && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      {/* SECTION 1: EMPLOYEES CRUD */}
      {section === 'employees' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Gestão de Funcionários e Administradores ({filteredEmployees.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Adicione colaboradores, edite especialidades e permissões ou suspenda contas operacionais.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openCreateUser('staff')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              Novo Funcionário
            </button>
          </div>

          <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={employeeSearch}
                onChange={(e) => setEmployeeSearch(e.target.value)}
                placeholder="Pesquisar funcionário, email ou especialidade..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg w-fit">
              {(
                [
                  ['all', 'Todos'],
                  ['staff', 'Funcionários'],
                  ['admin', 'Administradores'],
                  ['inactive', 'Suspensos'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setEmployeeFilter(key)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    employeeFilter === key
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredEmployees.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Nenhum funcionário encontrado com os filtros atuais.
              </p>
              <button
                type="button"
                onClick={() => openCreateUser('staff')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <UserPlus className="w-4 h-4" />
                Registar Primeiro Funcionário
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Nome & Contacto</th>
                    <th className="py-3 px-4">Papel</th>
                    <th className="py-3 px-4">Especialidade</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredEmployees.map((u) => {
                    const isSelf = u.uid === currentUser.uid;
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">
                            {u.firstName} {u.lastName}
                            {isSelf && (
                              <span className="ml-2 text-xs font-normal text-blue-600">
                                (Sessão atual)
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            {u.email} · {u.phone}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                          {ROLE_LABELS[u.role]}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {u.specialty?.trim() || 'Operador de Baía'}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={roleBusyUid === u.uid || isSelf}
                            onClick={() => handleQuickStatusToggle(u)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md disabled:opacity-50 ${
                              u.isActive
                                ? 'text-emerald-700 bg-emerald-50'
                                : 'text-red-700 bg-red-50'
                            }`}
                          >
                            {u.isActive ? 'Ativo' : 'Suspenso'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Editar
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => setConfirmDeleteTarget(u)}
                              aria-label={`Eliminar ${u.firstName} ${u.lastName}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md disabled:opacity-30"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SECTION 2: CLIENTS CRUD */}
      {section === 'clients' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Diretório de Clientes Particulares & Frotas ({filteredClients.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Crie fichas de clientes, edite contactos, ajuste pontos de fidelidade ou associe contas a frotas B2B.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => openCreateUser('client')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              Novo Cliente
            </button>
          </div>

          <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Pesquisar nome, email, telemóvel ou código..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg w-fit">
              {(
                [
                  ['all', 'Todos'],
                  ['individual', 'Particulares'],
                  ['fleet', 'Com Frota B2B'],
                  ['inactive', 'Suspensos'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setClientFilter(key)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    clientFilter === key
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredClients.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Nenhum cliente encontrado com os critérios selecionados.
              </p>
              <button
                type="button"
                onClick={() => openCreateUser('client')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <UserPlus className="w-4 h-4" />
                Registar Primeiro Cliente
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Cliente & Contacto</th>
                    <th className="py-3 px-4">Pagamento Preferido</th>
                    <th className="py-3 px-4">Frota / Código Indicação</th>
                    <th className="py-3 px-4 text-right">Fidelidade</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredClients.map((u) => {
                    const fleetLabel = fleetNameById(u.fleetId);
                    return (
                      <tr key={u.uid} className="hover:bg-slate-50">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-slate-900">
                            {u.firstName} {u.lastName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {u.email} · {u.phone}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {PAYMENT_LABELS[u.preferredPaymentMethod]}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {fleetLabel ? `${fleetLabel} · ` : 'Particular · '}
                          <span className="font-mono text-slate-800">{u.referralCode}</span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                          {u.loyaltyPoints} pts
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            disabled={roleBusyUid === u.uid}
                            onClick={() => handleQuickStatusToggle(u)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md disabled:opacity-50 ${
                              u.isActive
                                ? 'text-emerald-700 bg-emerald-50'
                                : 'text-red-700 bg-red-50'
                            }`}
                          >
                            {u.isActive ? 'Ativo' : 'Suspenso'}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTarget(u)}
                              aria-label={`Eliminar cliente ${u.firstName} ${u.lastName}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* SECTION 3: SAAS PLANS & FEATURES */}
      {section === 'plans' && (
        <section className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Layers className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Planos SaaS & Funcionalidades da Landing Page ({sortedPlans.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Crie novos planos, altere preços em EUR, destaque o plano recomendado e personalize funcionalidades em tempo real.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {sortedPlans.length === 0 && (
                <button
                  type="button"
                  onClick={() => ensureSaasPlansSeeded(true)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
                >
                  Carregar 3 Planos Padrão
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingPlan({ ...EMPTY_PLAN, sortOrder: sortedPlans.length + 1 });
                  setNewFeatureText('');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Criar Novo Plano
              </button>
            </div>
          </div>

          {sortedPlans.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              Ainda não existem planos gravados na base de dados. Clique em &ldquo;Carregar 3 Planos Padrão&rdquo; ou crie um plano personalizado.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
              {sortedPlans.map((plan) => (
                <div
                  key={plan.id}
                  className={`bg-white rounded-xl p-6 border flex flex-col justify-between space-y-5 ${
                    plan.highlight ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500">
                          Ordem #{plan.sortOrder} · {plan.isActive ? 'Visível na Landing' : 'Oculto'}
                          {plan.highlight ? ' · Recomendado' : ''}
                        </p>
                        <h3 className="font-display text-lg font-bold text-slate-900 mt-1">
                          {plan.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">{plan.audience}</p>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-4 pb-3 border-b border-slate-200">
                      <div>
                        <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                          {formatEur(plan.monthlyEur)}
                        </span>
                        <span className="text-xs text-slate-500"> /mês</span>
                      </div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        Anual: <strong className="text-slate-800">{formatEur(plan.annualEur)}/mês</strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <span>Baías: <strong className="text-slate-900">{plan.baysLimit}</strong></span>
                      <span>Agenda: <strong className="text-slate-900">{plan.bookingsLimit}</strong></span>
                      <span>Equipa: <strong className="text-slate-900">{plan.staffLimit}</strong></span>
                      <span>Frotas: <strong className="text-slate-900">{plan.fleetsLimit}</strong></span>
                    </div>

                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {plan.features.map((feat, i) => (
                        <li key={`${plan.id}_feat_${i}`} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlan({ ...plan, features: [...plan.features] });
                        setNewFeatureText('');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Editar Plano & Funcionalidades
                    </button>
                    <button
                      type="button"
                      disabled={planBusy}
                      onClick={() => handleDeletePlan(plan)}
                      aria-label={`Remover plano ${plan.name}`}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* SECTION 4: FLEETS & VOUCHERS */}
      {section === 'fleets_vouchers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2.5">
              <Building2 className="w-5 h-5 text-blue-600" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Frotas B2B Registadas ({fleets.length})
              </h2>
            </div>
            {fleets.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">Nenhuma frota empresarial registada.</div>
            ) : (
              <div className="divide-y divide-slate-200">
                {fleets.map((f) => (
                  <div key={f.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{f.companyName}</p>
                      <p className="text-xs text-slate-500">
                        NIF {f.nif} · Plafond {formatEur(f.monthlyLimitEur)}
                      </p>
                    </div>
                    <select
                      value={f.status}
                      onChange={(e) =>
                        adminUpdateFleetStatus(f.id, e.target.value as FleetAccount['status'])
                      }
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    >
                      <option value="active">Ativa</option>
                      <option value="pending">Pendente</option>
                      <option value="suspended">Suspensa</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Ticket className="w-5 h-5 text-blue-600" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Emitir Voucher Promocional
              </h2>
            </div>

            <form onSubmit={handleIssueVoucher} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Destinatário</label>
                <select
                  value={voucherOwnerUid}
                  onChange={(e) => setVoucherOwnerUid(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.firstName} {u.lastName} ({u.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Desconto (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={voucherPercent}
                    onChange={(e) => setVoucherPercent(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Fixo (EUR)</label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={voucherFixed}
                    onChange={(e) => setVoucherFixed(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Validade (dias)</label>
                  <input
                    type="number"
                    min={7}
                    max={365}
                    value={voucherDays}
                    onChange={(e) => setVoucherDays(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={voucherBusy}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50"
              >
                {voucherBusy ? 'A emitir...' : 'Gerar & Atribuir Voucher'}
              </button>
            </form>
          </section>
        </div>
      )}

      {/* SECTION 5: SERVICES CATALOG */}
      {section === 'services' && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div className="flex items-center gap-2.5">
              <Wrench className="w-5 h-5 text-blue-600" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Catálogo de Serviços de Lavagem ({services.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Defina tarifas base em EUR, duração e pontos atribuídos
                </p>
              </div>
            </div>
            {services.length === 0 && (
              <button
                type="button"
                onClick={() => ensureServicesSeeded(true)}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                Carregar Pacotes Padrão
              </button>
            )}
          </div>

          <form onSubmit={handleSaveService} className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Nome do Pacote *</label>
              <input
                type="text"
                required
                value={svcName}
                onChange={(e) => setSvcName(e.target.value)}
                placeholder="Ex.: Lavagem Motor & Chassi"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Descrição *</label>
              <input
                type="text"
                required
                value={svcDesc}
                onChange={(e) => setSvcDesc(e.target.value)}
                placeholder="Descrição breve do serviço"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Preço Base (€)</label>
              <input
                type="number"
                min={1}
                value={svcPrice}
                onChange={(e) => setSvcPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={svcBusy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
              >
                <Plus className="w-4 h-4" />
                {editingServiceId ? 'Guardar' : 'Adicionar'}
              </button>
              {editingServiceId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingServiceId(null);
                    setSvcName('');
                    setSvcDesc('');
                  }}
                  className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Categoria</label>
              <select
                value={svcCat}
                onChange={(e) => setSvcCat(e.target.value as ServicePackage['category'])}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="express">Express</option>
                <option value="completa">Completa</option>
                <option value="detalhe">Detalhe</option>
                <option value="frota">Frota</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Duração (min)</label>
              <input
                type="number"
                min={5}
                value={svcMinutes}
                onChange={(e) => setSvcMinutes(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Pontos</label>
              <input
                type="number"
                min={0}
                value={svcPoints}
                onChange={(e) => setSvcPoints(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </form>

          {services.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
              {services.map((s) => (
                <div
                  key={s.id}
                  className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{s.name}</p>
                      <span className="font-mono text-sm font-bold text-blue-600 tabular-nums">
                        {formatEur(s.basePriceEur)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{s.description}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
                    <span>
                      {s.durationMinutes} min · +{s.pointsReward} pts
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => adminSaveService({ ...s, isActive: !s.isActive })}
                        className={`font-semibold ${s.isActive ? 'text-emerald-700' : 'text-slate-400'}`}
                      >
                        {s.isActive ? 'Ativo' : 'Inativo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditService(s)}
                        className="p-1 text-slate-400 hover:text-slate-800"
                        aria-label={`Editar ${s.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => adminDeleteService(s.id)}
                        className="p-1 text-slate-400 hover:text-red-600"
                        aria-label={`Remover ${s.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* CLIENT / EMPLOYEE CREATE & EDIT MODAL */}
      {userDraft && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveUser}
            className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {userDraft.mode === 'create'
                    ? userDraft.role === 'client'
                      ? 'Registar Novo Cliente'
                      : 'Registar Novo Funcionário'
                    : `Editar ${userDraft.firstName} ${userDraft.lastName}`}
                </h3>
                <p className="text-xs text-slate-500">
                  Dados pessoais, permissões operacionais e programa de fidelidade
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUserDraft(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {errorMessage}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nome *</label>
                <input
                  type="text"
                  required
                  value={userDraft.firstName}
                  onChange={(e) => setUserDraft({ ...userDraft, firstName: e.target.value })}
                  placeholder="Ex.: Diogo"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Sobrenome *</label>
                <input
                  type="text"
                  required
                  value={userDraft.lastName}
                  onChange={(e) => setUserDraft({ ...userDraft, lastName: e.target.value })}
                  placeholder="Ex.: Almeida"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={userDraft.email}
                  onChange={(e) => setUserDraft({ ...userDraft, email: e.target.value })}
                  placeholder="nome@empresa.pt"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Telemóvel *</label>
                <input
                  type="tel"
                  required
                  value={userDraft.phone}
                  onChange={(e) => setUserDraft({ ...userDraft, phone: e.target.value })}
                  placeholder="+351 910 000 000"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Papel (Role)</label>
                <select
                  disabled={userDraft.targetUser?.uid === currentUser.uid}
                  value={userDraft.role}
                  onChange={(e) =>
                    setUserDraft({ ...userDraft, role: e.target.value as UserRole })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg disabled:opacity-60"
                >
                  <option value="client">Cliente</option>
                  <option value="staff">Funcionário</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Pagamento Preferido</label>
                <select
                  value={userDraft.preferredPaymentMethod}
                  onChange={(e) =>
                    setUserDraft({
                      ...userDraft,
                      preferredPaymentMethod: e.target.value as PaymentMethod,
                    })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((method) => (
                    <option key={method} value={method}>
                      {PAYMENT_LABELS[method]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Pontos Fidelidade</label>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  value={userDraft.loyaltyPoints}
                  onChange={(e) =>
                    setUserDraft({ ...userDraft, loyaltyPoints: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {userDraft.role !== 'client' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Especialidade Operacional
                  </label>
                  <input
                    type="text"
                    value={userDraft.specialty}
                    onChange={(e) => setUserDraft({ ...userDraft, specialty: e.target.value })}
                    placeholder="Ex.: Detalhe Cerâmico & Ozono"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Frota B2B Associada (Opcional)
                  </label>
                  <select
                    value={userDraft.fleetId}
                    onChange={(e) => setUserDraft({ ...userDraft, fleetId: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="">Cliente Particular (Sem frota)</option>
                    {fleets.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.companyName} (NIF {f.nif})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={userDraft.targetUser?.uid === currentUser.uid}
                    checked={userDraft.isActive}
                    onChange={(e) => setUserDraft({ ...userDraft, isActive: e.target.checked })}
                    className="rounded border-slate-300 text-blue-600"
                  />
                  <span>Conta ativa na plataforma</span>
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setUserDraft(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={userBusy}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50"
              >
                {userBusy ? 'A guardar...' : userDraft.mode === 'create' ? 'Criar Registo' : 'Guardar Alterações'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE USER CONFIRMATION MODAL */}
      {confirmDeleteTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Eliminar {ROLE_LABELS[confirmDeleteTarget.role]}
            </h3>
            <p className="text-sm text-slate-600">
              Tem a certeza de que pretende eliminar permanentemente o registo de{' '}
              <strong className="text-slate-900">
                {confirmDeleteTarget.firstName} {confirmDeleteTarget.lastName}
              </strong>{' '}
              ({confirmDeleteTarget.email})?
            </p>
            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                disabled={userBusy}
                onClick={() => setConfirmDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={userBusy}
                onClick={handleConfirmDeleteUser}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50"
              >
                {userBusy ? 'A eliminar...' : 'Confirmar Eliminação'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PLAN & FEATURES EDITOR MODAL */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSavePlan}
            className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-5 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {editingPlan.id ? `Editar Plano: ${editingPlan.name}` : 'Criar Novo Plano SaaS'}
                </h3>
                <p className="text-xs text-slate-500">
                  As alterações refletem-se imediatamente na Landing Page e tabela comparativa
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nome do Plano *</label>
                <input
                  type="text"
                  required
                  value={editingPlan.name}
                  onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                  placeholder="Ex.: Profissional"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Público-Alvo *</label>
                <input
                  type="text"
                  required
                  value={editingPlan.audience}
                  onChange={(e) => setEditingPlan({ ...editingPlan, audience: e.target.value })}
                  placeholder="Ex.: Para centros de detalhe"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mensal (EUR) *</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={editingPlan.monthlyEur}
                  onChange={(e) =>
                    setEditingPlan({ ...editingPlan, monthlyEur: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Anual (EUR/mês) *</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={editingPlan.annualEur}
                  onChange={(e) =>
                    setEditingPlan({ ...editingPlan, annualEur: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Ordem</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={editingPlan.sortOrder}
                  onChange={(e) =>
                    setEditingPlan({ ...editingPlan, sortOrder: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Texto Botão CTA</label>
                <input
                  type="text"
                  required
                  value={editingPlan.ctaLabel}
                  onChange={(e) => setEditingPlan({ ...editingPlan, ctaLabel: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-700">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPlan.highlight}
                  onChange={(e) => setEditingPlan({ ...editingPlan, highlight: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Destacar como plano recomendado</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPlan.isActive}
                  onChange={(e) => setEditingPlan({ ...editingPlan, isActive: e.target.checked })}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span>Visível na Landing Page</span>
              </label>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <p className="text-xs font-semibold text-slate-800">
                Limites Técnicos (Tabela Comparativa)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Baías Simultâneas</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.baysLimit}
                    onChange={(e) => setEditingPlan({ ...editingPlan, baysLimit: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Agendamentos</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.bookingsLimit}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, bookingsLimit: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Funcionários RBAC</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.staffLimit}
                    onChange={(e) => setEditingPlan({ ...editingPlan, staffLimit: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Frotas B2B</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.fleetsLimit}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, fleetsLimit: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Relatórios</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.analyticsLevel}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, analyticsLevel: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Chat de Suporte</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.supportLevel}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, supportLevel: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-800">
                  Funcionalidades Incluídas ({editingPlan.features.length}/15)
                </p>
              </div>

              <div className="space-y-2">
                {editingPlan.features.map((feat, idx) => (
                  <div key={`edit_feat_${idx}`} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={feat}
                      onChange={(e) => {
                        const updated = [...editingPlan.features];
                        updated[idx] = e.target.value;
                        setEditingPlan({ ...editingPlan, features: updated });
                      }}
                      className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleMoveFeature(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      aria-label="Mover para cima"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveFeature(idx, 1)}
                      disabled={idx === editingPlan.features.length - 1}
                      className="p-1.5 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                      aria-label="Mover para baixo"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={editingPlan.features.length <= 1}
                      onClick={() =>
                        setEditingPlan({
                          ...editingPlan,
                          features: editingPlan.features.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30"
                      aria-label="Remover funcionalidade"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newFeatureText}
                  onChange={(e) => setNewFeatureText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddFeatureToPlan();
                    }
                  }}
                  placeholder="Adicionar nova funcionalidade ao plano..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleAddFeatureToPlan}
                  disabled={!newFeatureText.trim() || editingPlan.features.length >= 15}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-200 hover:bg-slate-300 rounded-lg disabled:opacity-50"
                >
                  Adicionar
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={planBusy}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50"
              >
                {planBusy ? 'A guardar...' : 'Guardar Plano'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
