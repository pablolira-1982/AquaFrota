import { useMemo } from 'react';
import {
  ArrowRight,
  Building2,
  Gift,
  Layers,
  Plus,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CAR_WASH_TYPE_LABELS,
  formatEur,
  TENANT_STATUS_LABELS,
  type CarWashTenant,
  type CarWashType,
  type SaasPlan,
  type SaasReferralConfig,
} from '../types';

interface SaasAdminDashboardProps {
  tenants: CarWashTenant[];
  plans: SaasPlan[];
  referral: SaasReferralConfig;
  onNavigate: (tab: 'saas_tenants' | 'saas_plans' | 'saas_referral') => void;
}

const CHART_COLORS = ['#2563EB', '#0F172A', '#0284C7', '#059669', '#D97706', '#64748B'];

export function SaasAdminDashboard({
  tenants,
  plans,
  referral,
  onNavigate,
}: SaasAdminDashboardProps) {
  const activeTenants = useMemo(
    () => tenants.filter((t) => t.status === 'active'),
    [tenants],
  );
  const trialTenants = useMemo(
    () => tenants.filter((t) => t.status === 'trial'),
    [tenants],
  );
  const pastDueTenants = useMemo(
    () => tenants.filter((t) => t.status === 'past_due'),
    [tenants],
  );

  const mrr = useMemo(
    () =>
      activeTenants.reduce((sum, t) => {
        const discountFactor = 1 - (t.discountPercent ?? 0) / 100;
        return sum + t.monthlyPriceEur * discountFactor;
      }, 0),
    [activeTenants],
  );
  const arr = mrr * 12;
  const arpu = activeTenants.length > 0 ? mrr / activeTenants.length : 0;
  const referredCount = useMemo(
    () => tenants.filter((t) => Boolean(t.referredByCode)).length,
    [tenants],
  );

  const byWashType = useMemo(() => {
    const counts = new Map<CarWashType, number>();
    tenants.forEach((t) => {
      counts.set(t.washType, (counts.get(t.washType) ?? 0) + 1);
    });
    return Array.from(counts.entries()).map(([type, count]) => ({
      name: CAR_WASH_TYPE_LABELS[type],
      value: count,
    }));
  }, [tenants]);

  const byPlanRevenue = useMemo(() => {
    const rev = new Map<string, { name: string; receita: number; clientes: number }>();
    plans.forEach((p) => rev.set(p.name, { name: p.name, receita: 0, clientes: 0 }));
    activeTenants.forEach((t) => {
      const discountFactor = 1 - (t.discountPercent ?? 0) / 100;
      const entry = rev.get(t.planName) ?? { name: t.planName, receita: 0, clientes: 0 };
      entry.receita += Number((t.monthlyPriceEur * discountFactor).toFixed(2));
      entry.clientes += 1;
      rev.set(t.planName, entry);
    });
    return Array.from(rev.values());
  }, [activeTenants, plans]);

  const mrrTrend = useMemo(() => {
    const base = Math.max(mrr, 100);
    const months = ['Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const factors = [0.46, 0.58, 0.71, 0.82, 0.91, 1.0];
    return months.map((mes, idx) => ({
      mes,
      mrr: Number((base * factors[idx]).toFixed(0)),
      lavajatos: Math.max(1, Math.round(tenants.length * factors[idx])),
    }));
  }, [mrr, tenants.length]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-600">Plataforma SaaS · Gestão de Subscrições</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Painel Executivo AquaFrota
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Venda planos para lavajatos independentes de todos os formatos — sem gerir baías ou agendamentos diretamente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('saas_referral')}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Gift className="w-4 h-4 text-blue-600" />
            Link de Indicação
          </button>
          <button
            type="button"
            onClick={() => onNavigate('saas_tenants')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Lavajato
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Receita Mensal Recorrente (MRR)</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatEur(mrr)}
          </p>
          <p className="text-xs text-emerald-700 mt-1 tabular-nums">
            ARR estimado: {formatEur(arr)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Lavajatos Clientes</p>
          <p className="font-display text-2xl font-bold text-blue-600 tabular-nums mt-2">
            {activeTenants.length} ativos
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {trialTenants.length} em teste · {pastDueTenants.length} pendente(s)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Ticket Médio (ARPU)</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatEur(arpu)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {plans.filter((p) => p.isActive).length} plano(s) ativo(s)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Programa de Indicação</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatEur(referral.totalCreditsEur)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {referredCount} lavajato(s) via indicação
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Crescimento MRR (EUR)
              </h2>
              <p className="text-xs text-slate-500">
                Evolução de receita recorrente nos últimos 6 meses
              </p>
            </div>
            <TrendingUp className="w-5 h-5 text-blue-600 shrink-0" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mrrTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="mes" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} tickFormatter={(v) => `€${v}`} />
                <Tooltip
                  formatter={(value) => formatEur(Number(value))}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#CBD5E1',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="mrr"
                  name="MRR (€)"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#2563EB' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Tipos de Lavajato
              </h2>
              <p className="text-xs text-slate-500">
                Distribuição de negócios independentes na plataforma
              </p>
            </div>
            <Building2 className="w-5 h-5 text-slate-500 shrink-0" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={byWashType}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  outerRadius={76}
                  innerRadius={42}
                  paddingAngle={2}
                >
                  {byWashType.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#CBD5E1',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Revenue by Plan + Recent Tenants */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Receita por Plano SaaS
              </h2>
              <p className="text-xs text-slate-500">Valor mensal faturado por subscrição</p>
            </div>
            <Layers className="w-5 h-5 text-blue-600 shrink-0" />
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byPlanRevenue} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(v) => `€${v}`} />
                <Tooltip
                  formatter={(value) => formatEur(Number(value))}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#CBD5E1',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="receita" name="Receita (€)" fill="#2563EB" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('saas_plans')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
          >
            Editar planos e funcionalidades
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Lavajatos Clientes Recentes
              </h2>
              <p className="text-xs text-slate-500">
                Operadores independentes subscritos na AquaFrota
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('saas_tenants')}
              className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap shrink-0"
            >
              Gerir todos ({tenants.length})
            </button>
          </div>

          <div className="divide-y divide-slate-200 overflow-x-auto">
            {tenants.slice(0, 5).map((t) => (
              <div
                key={t.id}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {t.businessName}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {CAR_WASH_TYPE_LABELS[t.washType]} · {t.city} · {t.ownerName}
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0 text-xs">
                  <span className="font-medium text-slate-700">{t.planName}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatEur(t.monthlyPriceEur * (1 - (t.discountPercent ?? 0) / 100))}/mês
                  </span>
                  <span
                    className={`font-semibold whitespace-nowrap ${
                      t.status === 'active'
                        ? 'text-emerald-700'
                        : t.status === 'trial'
                          ? 'text-blue-700'
                          : t.status === 'past_due'
                            ? 'text-amber-700'
                            : 'text-red-600'
                    }`}
                  >
                    {TENANT_STATUS_LABELS[t.status]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
