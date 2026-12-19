import { useState, type FormEvent } from 'react';
import {
  Award,
  Check,
  Copy,
  Gift,
  Plus,
  RefreshCw,
  Ticket,
  Trash2,
} from 'lucide-react';
import {
  createTenantPromoVoucher,
  deleteVoucher,
  redeemPointsForVoucher,
  updateVoucherStatus,
} from '../lib/firestoreService';
import {
  formatDateTimePt,
  formatEur,
  VOUCHER_TIERS,
  type LoyaltyTransaction,
  type UserProfile,
  type Voucher,
} from '../types';

interface LoyaltyVouchersViewProps {
  profile: UserProfile;
  vouchers: Voucher[];
  transactions: LoyaltyTransaction[];
}

function futureDateIso(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export function LoyaltyVouchersView({
  profile,
  vouchers,
  transactions,
}: LoyaltyVouchersViewProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [busyTier, setBusyTier] = useState<string | null>(null);
  const [busyCreate, setBusyCreate] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Tenant Voucher Creator Form State
  const [voucherCode, setVoucherCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState('15');
  const [expiresAt, setExpiresAt] = useState(() => futureDateIso(30));
  const [maxUses, setMaxUses] = useState('');
  const [description, setDescription] = useState('');

  const todayIso = new Date().toISOString().slice(0, 10);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleGenerateRandomCode = () => {
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    setVoucherCode(`PROMO-${suffix}`);
  };

  const handleCreateCustomVoucher = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    const numVal = Number(discountValue);
    if (!Number.isFinite(numVal) || numVal <= 0) {
      setError('Indique um valor de desconto superior a zero.');
      return;
    }
    if (!expiresAt) {
      setError('Escolha uma data de validade para o voucher.');
      return;
    }

    setBusyCreate(true);
    try {
      const code =
        voucherCode.trim() || `PROMO-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const created = await createTenantPromoVoucher({
        ownerUid: profile.uid,
        code,
        discountPercent: discountType === 'percent' ? Math.min(100, numVal) : 0,
        discountFixedEur: discountType === 'fixed' ? numVal : 0,
        expiresAt,
        description: description.trim() || 'Campanha promocional do lavajato',
        maxUses: maxUses ? Number(maxUses) : undefined,
      });
      setMessage(
        `Voucher ${created.code} criado com validade até ${created.expiresAt}! Pronto a partilhar com os seus clientes.`,
      );
      setVoucherCode('');
      setDescription('');
      setMaxUses('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar voucher de desconto.');
    } finally {
      setBusyCreate(false);
    }
  };

  const handleRedeem = async (tierId: string) => {
    setBusyTier(tierId);
    setMessage(null);
    setError(null);
    try {
      const code = await redeemPointsForVoucher({ user: profile, tierId });
      setMessage(`Voucher ${code} gerado com sucesso! Já pode utilizá-lo no próximo agendamento.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao gerar voucher.');
    } finally {
      setBusyTier(null);
    }
  };

  const handleToggleVoucher = async (v: Voucher) => {
    const nextStatus = v.status === 'active' ? 'expired' : 'active';
    await updateVoucherStatus(v.id, nextStatus);
  };

  const handleDeleteVoucher = async (v: Voucher) => {
    await deleteVoucher(v.id);
    setMessage(`Voucher ${v.code} eliminado.`);
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-blue-600">Campanhas & Retenção de Clientes</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
          Vouchers de Desconto com Validade & Fidelidade
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Crie cupões promocionais para os clientes do seu lavajato definindo o desconto e a data de expiração.
        </p>
      </div>

      {message && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Custom Discount Voucher Creator with Expiry */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Criar Novo Voucher de Desconto
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Defina código, desconto (% ou €), data de validade e limite de utilizações
            </p>
          </div>
          <Ticket className="w-5 h-5 text-blue-600 shrink-0" />
        </div>

        <form onSubmit={handleCreateCustomVoucher} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Código do Voucher *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="Ex.: VERAO15"
                  className="flex-1 px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={handleGenerateRandomCode}
                  title="Gerar código aleatório"
                  className="p-2.5 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tipo de Desconto
              </label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="percent">Percentagem (%)</option>
                <option value="fixed">Valor Fixo (€)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Valor ({discountType === 'percent' ? '%' : '€'}) *
              </label>
              <input
                type="number"
                required
                min={1}
                max={discountType === 'percent' ? 100 : 500}
                step={discountType === 'percent' ? 1 : 0.5}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Data de Validade *
              </label>
              <input
                type="date"
                required
                min={todayIso}
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Validade rápida:</span>
            {[7, 30, 60, 90].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setExpiresAt(futureDateIso(days))}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-md transition-colors"
              >
                +{days} dias
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Descrição / Campanha (opcional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex.: Promoção lavagem completa de fim de semana"
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Limite de Utilizações (opcional)
              </label>
              <input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                placeholder="Ilimitado"
                className="w-full px-3 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={busyCreate}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {busyCreate ? 'A criar...' : 'Criar Voucher'}
              </button>
            </div>
          </div>
        </form>
      </section>

      {/* Vouchers Wallet & Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Vouchers Emitidos ({vouchers.length})
            </h2>
            <span className="text-xs text-slate-500">
              {vouchers.filter((v) => v.status === 'active').length} ativo(s)
            </span>
          </div>
          {vouchers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Ainda não criou nenhum voucher de desconto. Utilize o formulário acima.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {vouchers.map((v) => {
                const isDateExpired = Boolean(v.expiresAt && v.expiresAt < todayIso);
                const effectiveStatus =
                  v.status === 'used'
                    ? 'used'
                    : isDateExpired || v.status === 'expired'
                      ? 'expired'
                      : 'active';

                return (
                  <div
                    key={v.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {v.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(v.code)}
                          className="text-slate-400 hover:text-blue-600"
                          aria-label={`Copiar ${v.code}`}
                        >
                          {copiedCode === v.code ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="text-xs text-slate-600">
                        <strong className="text-slate-900">
                          {v.discountPercent > 0
                            ? `${v.discountPercent}% de desconto`
                            : `${formatEur(v.discountFixedEur)} de desconto`}
                        </strong>
                        {' · '}
                        Validade:{' '}
                        <span className={`font-mono ${isDateExpired ? 'text-red-600 font-semibold' : ''}`}>
                          {v.expiresAt}
                        </span>
                        {v.maxUses ? ` · Máx. ${v.maxUses} usos` : ''}
                      </p>
                      {v.description && (
                        <p className="text-[11px] text-slate-500 truncate">{v.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`text-xs font-semibold whitespace-nowrap ${
                          effectiveStatus === 'active'
                            ? 'text-emerald-700'
                            : effectiveStatus === 'used'
                              ? 'text-slate-500'
                              : 'text-red-600'
                        }`}
                      >
                        {effectiveStatus === 'active'
                          ? 'Ativo'
                          : effectiveStatus === 'used'
                            ? 'Utilizado'
                            : 'Expirado'}
                      </span>

                      {v.status !== 'used' && (
                        <button
                          type="button"
                          onClick={() => handleToggleVoucher(v)}
                          className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                        >
                          {v.status === 'active' ? 'Desativar' : 'Reativar'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDeleteVoucher(v)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                        aria-label={`Eliminar ${v.code}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Extrato de Pontos
            </h2>
            <span className="font-mono text-xs font-bold text-blue-600 tabular-nums">
              {profile.loyaltyPoints} pts
            </span>
          </div>
          {transactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Sem movimentos registados.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {transactions.map((tx) => (
                <div key={tx.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-800">{tx.reason}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {formatDateTimePt(tx.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-sm font-bold tabular-nums whitespace-nowrap ${
                      tx.pointsDelta >= 0 ? 'text-emerald-700' : 'text-slate-700'
                    }`}
                  >
                    {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Points Redemption + Client Referral */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Programa de Pontos</span>
            <Award className="w-5 h-5 text-blue-600" />
          </div>
          <div className="space-y-2.5">
            {VOUCHER_TIERS.map((tier) => {
              const canRedeem = profile.loyaltyPoints >= tier.pointsCost;
              return (
                <div
                  key={tier.id}
                  className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{tier.label}</p>
                    <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                      {tier.pointsCost} pts · validade 60 dias
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canRedeem || busyTier === tier.id}
                    onClick={() => handleRedeem(tier.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                      canRedeem
                        ? 'bg-slate-900 hover:bg-slate-800 text-white'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {busyTier === tier.id ? 'A gerar...' : 'Trocar'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-blue-600">Código do Lavajato</span>
              <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                Partilhe com os Seus Clientes
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-xl">
                Clientes indicados recebem desconto na primeira lavagem e o seu lavajato fideliza ainda mais viaturas recorrentes.
              </p>
            </div>
            <Gift className="w-6 h-6 text-blue-600 shrink-0" />
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
            <div className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-base font-bold text-slate-900 tracking-wider">
              {profile.referralCode}
            </div>
            <button
              type="button"
              onClick={() => handleCopy(profile.referralCode)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
            >
              {copiedCode === profile.referralCode ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  Copiado
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copiar Código
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
