import { useMemo, useState, type FormEvent } from 'react';
import { Building2, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { deleteCarWashTenant, saveCarWashTenant } from '../lib/firestoreService';
import {
  CAR_WASH_TYPE_LABELS,
  formatEur,
  TENANT_STATUS_LABELS,
  type CarWashTenant,
  type CarWashType,
  type SaasPlan,
  type SaasReferralConfig,
  type TenantStatus,
} from '../types';

interface SaasTenantsViewProps {
  tenants: CarWashTenant[];
  plans: SaasPlan[];
  referral: SaasReferralConfig;
}

const WASH_TYPES = Object.keys(CAR_WASH_TYPE_LABELS) as CarWashType[];
const TENANT_STATUSES = Object.keys(TENANT_STATUS_LABELS) as TenantStatus[];

function emptyTenant(plans: SaasPlan[]): CarWashTenant {
  const defaultPlan = plans.find((p) => p.highlight) ?? plans[0];
  return {
    id: '',
    businessName: '',
    washType: 'manual',
    ownerName: '',
    email: '',
    phone: '',
    nif: '',
    city: '',
    baysCount: 2,
    planId: defaultPlan?.id ?? 'plan_default_1',
    planName: defaultPlan?.name ?? 'Essencial',
    billingCycle: 'monthly',
    monthlyPriceEur: defaultPlan?.monthlyEur ?? 49,
    status: 'active',
    referredByCode: '',
    discountPercent: 0,
    notes: '',
    createdAt: '',
    updatedAt: '',
  };
}

export function SaasTenantsView({ tenants, plans, referral }: SaasTenantsViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | CarWashType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TenantStatus>('all');
  const [editing, setEditing] = useState<CarWashTenant | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      if (typeFilter !== 'all' && t.washType !== typeFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.businessName.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.city.toLowerCase().includes(q) ||
        t.nif.toLowerCase().includes(q)
      );
    });
  }, [tenants, search, typeFilter, statusFilter]);

  const handlePlanChange = (planId: string) => {
    if (!editing) return;
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return;
    setEditing({
      ...editing,
      planId: plan.id,
      planName: plan.name,
      monthlyPriceEur:
        editing.billingCycle === 'annual' ? plan.annualEur : plan.monthlyEur,
    });
  };

  const handleCycleChange = (cycle: 'monthly' | 'annual') => {
    if (!editing) return;
    const plan = plans.find((p) => p.id === editing.planId);
    setEditing({
      ...editing,
      billingCycle: cycle,
      monthlyPriceEur: plan
        ? cycle === 'annual'
          ? plan.annualEur
          : plan.monthlyEur
        : editing.monthlyPriceEur,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await saveCarWashTenant(editing);
      setMessage(
        editing.id
          ? `Lavajato "${editing.businessName}" atualizado com sucesso.`
          : `Lavajato "${editing.businessName}" cadastrado manualmente com sucesso.`,
      );
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar lavajato.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (tenant: CarWashTenant) => {
    setError(null);
    setMessage(null);
    await deleteCarWashTenant(tenant.id);
    setMessage(`Lavajato "${tenant.businessName}" removido da plataforma.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-600">Carteira de Clientes SaaS</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Lavajatos Clientes (Independentes)
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Cadastre manualmente novos lavajatos, escolha o tipo de operação e atribua o plano SaaS adequado.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setMessage(null);
            setEditing(emptyTenant(plans));
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Cadastrar Lavajato Manual
        </button>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Search & Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar lavajato, proprietário, cidade ou NIF..."
            className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'all' | CarWashType)}
            className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">Todos os tipos de lavajato</option>
            {WASH_TYPES.map((type) => (
              <option key={type} value={type}>
                {CAR_WASH_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | TenantStatus)}
            className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">Todos os estados</option>
            {TENANT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {TENANT_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">
              Nenhum lavajato encontrado com os filtros aplicados
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Lavajato & Tipo</th>
                  <th className="py-3 px-4">Proprietário</th>
                  <th className="py-3 px-4">Cidade & Baías</th>
                  <th className="py-3 px-4">Plano SaaS</th>
                  <th className="py-3 px-4 text-right">Mensalidade</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((t) => {
                  const netPrice = t.monthlyPriceEur * (1 - (t.discountPercent ?? 0) / 100);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{t.businessName}</p>
                        <p className="text-xs text-slate-500">
                          {CAR_WASH_TYPE_LABELS[t.washType]} · NIF {t.nif}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-slate-800">{t.ownerName}</p>
                        <p className="text-xs text-slate-500">{t.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {t.city} · <span className="font-mono tabular-nums">{t.baysCount}</span> baía(s)
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="text-xs font-semibold text-slate-800">{t.planName}</p>
                        <p className="text-[11px] text-slate-500">
                          {t.billingCycle === 'annual' ? 'Faturação anual' : 'Faturação mensal'}
                          {t.referredByCode ? ` · Indicação` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <p className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatEur(netPrice)}
                        </p>
                        {(t.discountPercent ?? 0) > 0 && (
                          <p className="text-[11px] text-emerald-700 font-mono tabular-nums">
                            -{t.discountPercent}% desc.
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold">
                        <span
                          className={
                            t.status === 'active'
                              ? 'text-emerald-700'
                              : t.status === 'trial'
                                ? 'text-blue-700'
                                : t.status === 'past_due'
                                  ? 'text-amber-700'
                                  : 'text-red-600'
                          }
                        >
                          {TENANT_STATUS_LABELS[t.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditing({ ...t })}
                            className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-md"
                            aria-label={`Editar ${t.businessName}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t)}
                            className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md"
                            aria-label={`Eliminar ${t.businessName}`}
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

      {/* Manual Register / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {editing.id ? 'Editar Lavajato Cliente' : 'Cadastrar Lavajato Manualmente'}
                </h2>
                <p className="text-xs text-slate-500">
                  Negócio independente com subscrição própria AquaFrota
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nome do Lavajato *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.businessName}
                    onChange={(e) => setEditing({ ...editing, businessName: e.target.value })}
                    placeholder="Ex.: Brilho Express Lisboa"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tipo de Lavajato *
                  </label>
                  <select
                    value={editing.washType}
                    onChange={(e) =>
                      setEditing({ ...editing, washType: e.target.value as CarWashType })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {WASH_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {CAR_WASH_TYPE_LABELS[type]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Proprietário / Responsável *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.ownerName}
                    onChange={(e) => setEditing({ ...editing, ownerName: e.target.value })}
                    placeholder="Nome completo"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={editing.email}
                    onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                    placeholder="contato@lavajato.pt"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Telemóvel *
                  </label>
                  <input
                    type="tel"
                    required
                    value={editing.phone}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                    placeholder="+351 9..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">NIF *</label>
                  <input
                    type="text"
                    required
                    value={editing.nif}
                    onChange={(e) => setEditing({ ...editing, nif: e.target.value })}
                    placeholder="509..."
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Cidade *</label>
                  <input
                    type="text"
                    required
                    value={editing.city}
                    onChange={(e) => setEditing({ ...editing, city: e.target.value })}
                    placeholder="Lisboa"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Baías</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editing.baysCount}
                    onChange={(e) =>
                      setEditing({ ...editing, baysCount: Number(e.target.value) || 1 })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Plano SaaS *
                  </label>
                  <select
                    value={editing.planId}
                    onChange={(e) => handlePlanChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatEur(p.monthlyEur)}/mês)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ciclo</label>
                  <select
                    value={editing.billingCycle}
                    onChange={(e) =>
                      handleCycleChange(e.target.value as 'monthly' | 'annual')
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="monthly">Mensal</option>
                    <option value="annual">Anual (com desconto)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Valor Mensal (€)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editing.monthlyPriceEur}
                    onChange={(e) =>
                      setEditing({ ...editing, monthlyPriceEur: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Estado da Subscrição
                  </label>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({ ...editing, status: e.target.value as TenantStatus })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {TENANT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {TENANT_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Código de Indicação (opcional)
                  </label>
                  <input
                    type="text"
                    value={editing.referredByCode ?? ''}
                    onChange={(e) =>
                      setEditing({ ...editing, referredByCode: e.target.value.toUpperCase() })
                    }
                    placeholder={referral.code}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Desconto (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editing.discountPercent ?? 0}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        discountPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notas internas
                </label>
                <textarea
                  rows={2}
                  value={editing.notes ?? ''}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                  placeholder="Observações comerciais, condições de migração ou contacto preferencial..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50"
                >
                  {busy
                    ? 'A guardar...'
                    : editing.id
                      ? 'Guardar Alterações'
                      : 'Cadastrar Lavajato'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
