import { useState } from 'react';
import { ArrowRight, Check, Menu, Star, X } from 'lucide-react';
import {
  DEFAULT_SAAS_PLANS,
  formatDateTimePt,
  formatEur,
  type SaasPlan,
  type WashReview,
} from '../types';

interface LandingPageProps {
  plans: SaasPlan[];
  publicReviews: WashReview[];
  isAuthenticated: boolean;
  onEnterApp: () => void;
  onSelectPlan: (planName: string) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_wash_bay_1797447280772.jpg';
const FLEET_IMAGE = '/src/assets/images/fleet_vans_lineup_1797447282079.jpg';

export function LandingPage({
  plans,
  publicReviews,
  isAuthenticated,
  onEnterApp,
  onSelectPlan,
}: LandingPageProps) {
  const [billing, setBilling] = useState<'monthly' | 'annual'>('annual');
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [fleetImgErr, setFleetImgErr] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const visiblePlans: SaasPlan[] =
    plans.filter((p) => p.isActive).length > 0
      ? plans.filter((p) => p.isActive).sort((a, b) => a.sortOrder - b.sortOrder)
      : DEFAULT_SAAS_PLANS.map((p, i) => ({ ...p, id: `default_${i}` }));

  const comparisonRows: { label: string; getter: (p: SaasPlan) => string }[] = [
    { label: 'Baías operacionais simultâneas', getter: (p) => p.baysLimit },
    { label: 'Agendamentos online mensais', getter: (p) => p.bookingsLimit },
    { label: 'Contas de funcionário & RBAC', getter: (p) => p.staffLimit },
    { label: 'Gestão de frotas B2B com NIF', getter: (p) => p.fleetsLimit },
    { label: 'Relatórios financeiros & gráficos', getter: (p) => p.analyticsLevel },
    { label: 'Chat de suporte em tempo real', getter: (p) => p.supportLevel },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Menu de navegação"
            className="md:hidden p-1.5 -ml-1.5 text-slate-700 hover:bg-slate-100 rounded-lg"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="#topo"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AquaFrota
          </a>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#capacidades" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Funcionalidades
          </a>
          <a href="#frotas" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Frotas B2B
          </a>
          <a href="#planos" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Planos
          </a>
          <a href="#avaliacoes" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Avaliações
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onEnterApp}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {isAuthenticated ? 'Aceder ao Painel' : 'Entrar no Portal'}
          </button>
        </div>
      </header>

      {mobileNavOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 px-6 py-4 flex flex-col gap-3 text-sm font-medium text-slate-700">
          <a href="#capacidades" onClick={() => setMobileNavOpen(false)} className="py-1.5">
            Funcionalidades
          </a>
          <a href="#frotas" onClick={() => setMobileNavOpen(false)} className="py-1.5">
            Frotas B2B
          </a>
          <a href="#planos" onClick={() => setMobileNavOpen(false)} className="py-1.5">
            Planos
          </a>
          <a href="#avaliacoes" onClick={() => setMobileNavOpen(false)} className="py-1.5">
            Avaliações
          </a>
        </div>
      )}

      <main id="topo" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-10 pb-12 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-medium text-blue-700">
                Plataforma SaaS · Portugal · Faturação em EUR (€)
              </p>
              <h1
                className="font-display font-bold text-slate-900 tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)' }}
              >
                O software SaaS completo para todos os tipos de lavajatos.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Seja lavagem manual, auto-lavagem, detalhe, móvel, vapor ou pesados — gere o seu próprio negócio independente com Kanban drag & drop, vouchers de desconto com validade, clientes e frotas num só plano mensal em EUR.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectPlan(visiblePlans.find((p) => p.highlight)?.name ?? visiblePlans[0]?.name ?? 'Profissional')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Começar Agora</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#planos"
                  className="px-4 py-3 text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap"
                >
                  Ver planos e preços
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[280px] lg:min-h-[420px]">
              {!heroImgErr ? (
                <img
                  src={HERO_IMAGE}
                  alt="Estúdio moderno de lavagem automóvel AquaFrota"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgErr(true)}
                  className="w-full h-full lg:h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-800 to-blue-950" />
              )}
            </div>
          </div>

          {/* 4-Column Operational Proof Row */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                4 Etapas
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Sincronização instantânea entre baía e cliente
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                MB WAY · B2B
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Preferência de pagamento guardada por conta
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="font-display text-2xl font-bold text-blue-600 tabular-nums">
                0–5 ★
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Avaliação pública de lavagens por funcionário
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                100% Web
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Otimizado para telemóvel, tablet e desktop
              </p>
            </div>
          </div>
        </section>

        {/* Capabilities Asymmetric Bento */}
        <section id="capacidades" className="border-t border-slate-200 bg-white py-14 lg:py-16">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 space-y-10">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-blue-600">Arquitetura Operacional</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                Duas áreas integradas para clientes, operadores e administração.
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6 bg-slate-50/50">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-500">
                    01. Portal do Cliente & Agendamento Online
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    Matrículas, histórico completo, fidelidade e vouchers automáticos
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Os clientes registam Nome, Sobrenome, email, telemóvel e método de pagamento preferido, gerem os seus veículos por matrícula e agendam lavagens individuais ou em lote com aplicação direta de pontos e cupões de indicação.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">Tipologia Automática</p>
                    <p className="text-slate-500 mt-0.5">Ligeiro, SUV, Comercial, Mota e Pesado</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Indicação & Vouchers</p>
                    <p className="text-slate-500 mt-0.5">Código pessoal + vales de € 3 a € 20</p>
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">Chat Direto</p>
                    <p className="text-slate-500 mt-0.5">Conversa ao vivo com a equipa de pista</p>
                  </div>
                </div>
              </div>

              <div
                id="frotas"
                className="lg:col-span-5 border border-slate-200 rounded-xl overflow-hidden flex flex-col bg-white"
              >
                <div className="h-48 bg-slate-100">
                  {!fleetImgErr ? (
                    <img
                      src={FLEET_IMAGE}
                      alt="Viaturas comerciais de frota empresarial"
                      referrerPolicy="no-referrer"
                      onError={() => setFleetImgErr(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-slate-200" />
                  )}
                </div>
                <div className="p-6 space-y-2">
                  <p className="text-xs font-semibold text-blue-600">
                    02. Controlo de Frotas B2B
                  </p>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    NIF único, plafond mensal e lavagens em lote
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Empresas centralizam viaturas comerciais e ligeiras sob um limite mensal em EUR e agendam múltiplas matrículas numa única operação.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 border border-slate-200 rounded-xl p-6 space-y-3 bg-white">
                <p className="text-xs font-semibold text-slate-500">
                  03. Painel Operacional em Tempo Real
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Fluxo de baías ao vivo para os funcionários
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Os operadores atribuem a baía (1–4), assumem o serviço e avançam o veículo entre Agendado, Em Espera, Em Lavagem, Acabamento e Concluído, creditando pontos automaticamente.
                </p>
              </div>

              <div className="lg:col-span-7 border border-slate-200 rounded-xl p-6 space-y-3 bg-white">
                <p className="text-xs font-semibold text-slate-500">
                  04. Administração Financeira, RBAC & Desempenho
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Gráficos de linhas, barras e tarte com métricas por funcionário
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Acompanhe a evolução da receita em EUR, compare serviços entre particulares e frotas, analise métodos de pagamento e monitorize o desempenho de cada funcionário com base nas avaliações públicas de 0 a 5 estrelas.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Dynamic SaaS Plans & Pricing Section */}
        <section id="planos" className="border-t border-slate-200 bg-slate-50 py-14 lg:py-16">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-600">Subscrição SaaS Transparente</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                  Planos flexíveis para cada operação de lavagem
                </h2>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg self-start">
                <button
                  type="button"
                  onClick={() => setBilling('monthly')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    billing === 'monthly'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Faturação Mensal
                </button>
                <button
                  type="button"
                  onClick={() => setBilling('annual')}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    billing === 'annual'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Anual (-20%)
                </button>
              </div>
            </div>

            {/* Pricing Cards Grid */}
            <div
              className={`grid grid-cols-1 gap-6 items-stretch ${
                visiblePlans.length === 1
                  ? 'lg:grid-cols-1 max-w-md'
                  : visiblePlans.length === 2
                    ? 'lg:grid-cols-2'
                    : 'lg:grid-cols-3'
              }`}
            >
              {visiblePlans.map((plan) => {
                const price = billing === 'annual' ? plan.annualEur : plan.monthlyEur;
                return (
                  <div
                    key={plan.id}
                    className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between bg-white border ${
                      plan.highlight ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs font-medium text-blue-600">{plan.audience}</p>
                        <h3 className="font-display text-xl font-bold text-slate-900 mt-1">
                          {plan.name}
                        </h3>
                      </div>

                      <div className="pb-4 border-b border-slate-200">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-display text-3xl font-bold text-slate-900 tabular-nums">
                            {formatEur(price)}
                          </span>
                          <span className="text-xs text-slate-500">/ mês</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {billing === 'annual'
                            ? `Faturado anualmente (${formatEur(price * 12)}/ano)`
                            : 'Sem fidelização · cancele a qualquer momento'}
                        </p>
                      </div>

                      <ul className="space-y-2.5 text-sm text-slate-700">
                        {plan.features.map((item, idx) => (
                          <li key={`${plan.id}_f_${idx}`} className="flex items-start gap-2.5">
                            <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectPlan(plan.name)}
                      className={`mt-8 w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        plan.highlight
                          ? 'bg-blue-600 hover:bg-blue-700 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      {plan.ctaLabel}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Dynamic Limits Comparison Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Comparativo Técnico de Limites por Plano
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4">Capacidade</th>
                      {visiblePlans.map((p) => (
                        <th
                          key={p.id}
                          className={`py-3 px-4 ${p.highlight ? 'text-blue-700' : 'text-slate-700'}`}
                        >
                          {p.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {comparisonRows.map((row) => (
                      <tr key={row.label} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-medium text-slate-900">{row.label}</td>
                        {visiblePlans.map((p) => (
                          <td
                            key={`${p.id}_${row.label}`}
                            className={`py-3 px-4 font-mono text-xs tabular-nums ${
                              p.highlight ? 'font-semibold text-slate-900' : 'text-slate-700'
                            }`}
                          >
                            {row.getter(p)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* Verified Public Reviews Section */}
        <section id="avaliacoes" className="border-t border-slate-200 bg-white py-14">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Qualidade Verificada</p>
                <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                  Avaliações Reais de Clientes
                </h2>
              </div>
              <button
                type="button"
                onClick={onEnterApp}
                className="text-sm font-semibold text-blue-600 hover:underline whitespace-nowrap self-start sm:self-auto"
              >
                Aceder ao portal para avaliar lavagens
              </button>
            </div>

            {publicReviews.length === 0 ? (
              <div className="border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                As avaliações públicas enviadas pelos clientes após a conclusão de cada lavagem são apresentadas aqui automaticamente.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {publicReviews.slice(0, 6).map((rev) => (
                  <div
                    key={rev.id}
                    className="border border-slate-200 rounded-xl p-5 space-y-3 bg-slate-50/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {rev.customerName}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= rev.rating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                            }`}
                          />
                        ))}
                        <span className="ml-1 font-mono text-xs font-bold text-slate-900 tabular-nums">
                          {rev.rating}/5
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                    <p className="text-xs text-slate-500 pt-2 border-t border-slate-200">
                      {rev.staffName ? `Funcionário: ${rev.staffName}` : rev.serviceName} ·{' '}
                      {formatDateTimePt(rev.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 px-6 lg:px-10 py-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-display font-bold text-sm text-slate-900">AquaFrota</span>
            <span>Português de Portugal · EUR (€)</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#capacidades" className="hover:text-slate-900">
              Funcionalidades
            </a>
            <a href="#planos" className="hover:text-slate-900">
              Planos
            </a>
            <button
              type="button"
              onClick={onEnterApp}
              className="font-semibold text-blue-600 hover:underline"
            >
              {isAuthenticated ? 'Voltar ao Painel' : 'Entrar / Registar'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
