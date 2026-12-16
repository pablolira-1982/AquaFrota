import { useState } from 'react';
import { Award, Check, Copy, Gift, Ticket } from 'lucide-react';
import { redeemPointsForVoucher } from '../lib/firestoreService';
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

export function LoyaltyVouchersView({
  profile,
  vouchers,
  transactions,
}: LoyaltyVouchersViewProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [busyTier, setBusyTier] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // ignore clipboard errors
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

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-slate-500">Fidelidade, Indicação & Vouchers</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
          Pontos de Fidelidade e Programa de Indicação
        </h1>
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

      {/* Points Balance + Referral Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Saldo Atual de Pontos</span>
            <Award className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="font-display text-4xl font-bold text-slate-900 tabular-nums">
              {profile.loyaltyPoints}{' '}
              <span className="text-base font-medium text-slate-500">pts</span>
            </p>
            <p className="text-xs text-slate-600 mt-2 leading-relaxed">
              Acumule pontos em cada lavagem concluída. Converta-os em vales de desconto em EUR ou aplique diretamente no checkout.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-blue-600">Convide e Ganhe</span>
              <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                O Seu Código de Indicação
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-xl">
                Partilhe este código com amigos ou colegas gestores de frotas: o convidado recebe 15% de desconto na primeira lavagem e você ganha +150 pontos mais um voucher de € 5,00 após a conclusão.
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

      {/* Voucher Generator */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">Gerar Novo Voucher</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Troque os seus pontos por um voucher instantâneo com validade de 60 dias
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {VOUCHER_TIERS.map((tier) => {
            const canRedeem = profile.loyaltyPoints >= tier.pointsCost;
            return (
              <div
                key={tier.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
                      {tier.pointsCost} pts
                    </span>
                    <Ticket className="w-4 h-4 text-slate-400" />
                  </div>
                  <p className="font-display text-xl font-bold text-slate-900 mt-2 tabular-nums">
                    {tier.label}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Desconto direto em qualquer pacote de lavagem
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canRedeem || busyTier === tier.id}
                  onClick={() => handleRedeem(tier.id)}
                  className={`w-full py-2.5 px-4 text-xs font-semibold rounded-lg transition-colors ${
                    canRedeem
                      ? 'bg-blue-600 hover:bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {busyTier === tier.id
                    ? 'A gerar...'
                    : canRedeem
                      ? 'Gerar Voucher'
                      : `Faltam ${tier.pointsCost - profile.loyaltyPoints} pts`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Vouchers Wallet & Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Os Meus Vouchers ({vouchers.length})
            </h2>
          </div>
          {vouchers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Ainda não possui vouchers gerados. Acumule pontos ou partilhe o seu código de indicação.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {vouchers.map((v) => (
                <div key={v.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">{v.code}</span>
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
                    <p className="text-xs text-slate-500 mt-0.5">
                      {v.discountPercent > 0
                        ? `${v.discountPercent}% de desconto`
                        : `${formatEur(v.discountFixedEur)} de desconto`}
                      {' · '}
                      Validade: {v.expiresAt}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold whitespace-nowrap ${
                      v.status === 'active'
                        ? 'text-emerald-700'
                        : v.status === 'used'
                          ? 'text-slate-500'
                          : 'text-red-600'
                    }`}
                  >
                    {v.status === 'active' ? 'Ativo' : v.status === 'used' ? 'Utilizado' : 'Expirado'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Extrato de Pontos
            </h2>
          </div>
          {transactions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Sem movimentos registados. Os pontos serão creditados após a sua primeira lavagem concluída.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {transactions.map((tx) => (
                <div key={tx.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-800">{tx.reason}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatDateTimePt(tx.createdAt)}</p>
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
    </div>
  );
}
