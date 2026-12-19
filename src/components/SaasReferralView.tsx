import { useState, type FormEvent } from 'react';
import { Check, Copy, Gift, Link2, RefreshCw } from 'lucide-react';
import { updateSaasReferral } from '../lib/firestoreService';
import {
  CAR_WASH_TYPE_LABELS,
  formatEur,
  TENANT_STATUS_LABELS,
  type CarWashTenant,
  type SaasReferralConfig,
} from '../types';

interface SaasReferralViewProps {
  referral: SaasReferralConfig;
  tenants: CarWashTenant[];
}

export function SaasReferralView({ referral, tenants }: SaasReferralViewProps) {
  const [copiedKey, setCopiedKey] = useState<'link' | 'code' | null>(null);
  const [inviterDiscount, setInviterDiscount] = useState(referral.inviterDiscountPercent);
  const [inviteeDiscount, setInviteeDiscount] = useState(referral.inviteeDiscountPercent);
  const [creditEur, setCreditEur] = useState(referral.creditPerReferralEur);
  const [codeDraft, setCodeDraft] = useState(referral.code);
  const [message, setMessage] = useState<string | null>(null);

  const referralUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://aquafrota.pt'}/?ref=${encodeURIComponent(referral.code)}`;
  const referredTenants = tenants.filter(
    (t) => t.referredByCode?.trim().toUpperCase() === referral.code.toUpperCase(),
  );
  const convertedCount = referredTenants.filter((t) => t.status === 'active').length;

  const copyText = async (value: string, key: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSaveRules = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = codeDraft.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (cleanCode.length < 4) return;
    await updateSaasReferral({
      code: cleanCode,
      inviterDiscountPercent: Math.min(100, Math.max(0, Number(inviterDiscount) || 0)),
      inviteeDiscountPercent: Math.min(100, Math.max(0, Number(inviteeDiscount) || 0)),
      creditPerReferralEur: Math.max(0, Number(creditEur) || 0),
    });
    setCodeDraft(cleanCode);
    setMessage('Regras e link de indicação atualizados.');
  };

  const handleGenerateCode = () => {
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    setCodeDraft(`AQUAFROTA-${rand}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-blue-600">Crescimento & Parceiros</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
          Link de Indicação e Descontos SaaS
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Partilhe o seu link com donos de lavajatos para oferecer desconto na subscrição e acumular créditos.
        </p>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
          {message}
        </div>
      )}

      {/* Shareable Link Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              O Seu Link Exclusivo de Indicação
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-2xl">
              Lavajatos que aderirem por este link recebem{' '}
              <strong className="text-slate-900">{referral.inviteeDiscountPercent}% de desconto</strong>{' '}
              na subscrição e você acumula{' '}
              <strong className="text-slate-900">
                {referral.inviterDiscountPercent}% de desconto / {formatEur(referral.creditPerReferralEur)}
              </strong>{' '}
              de crédito por cada conversão.
            </p>
          </div>
          <Link2 className="w-6 h-6 text-blue-600 shrink-0" />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg font-mono text-xs sm:text-sm text-slate-900 truncate">
            {referralUrl}
          </div>
          <button
            type="button"
            onClick={() => copyText(referralUrl, 'link')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copiedKey === 'link' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copiedKey === 'link' ? 'Link Copiado' : 'Copiar Link'}
          </button>
          <button
            type="button"
            onClick={() => copyText(referral.code, 'code')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copiedKey === 'code' ? <Check className="w-4 h-4" /> : <Gift className="w-4 h-4" />}
            {copiedKey === 'code' ? 'Código Copiado' : referral.code}
          </button>
        </div>
      </section>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Lavajatos Indicados</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1.5">
            {referredTenants.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Conversões Ativas</p>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1.5">
            {convertedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Créditos Acumulados</p>
          <p className="font-display text-2xl font-bold text-blue-600 tabular-nums mt-1.5">
            {formatEur(referral.totalCreditsEur)}
          </p>
        </div>
      </div>

      {/* Config + Referred List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveRules}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <h2 className="font-display text-base font-semibold text-slate-900">
            Configurar Regras de Desconto
          </h2>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Código</label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={codeDraft}
                onChange={(e) => setCodeDraft(e.target.value.toUpperCase())}
                className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={handleGenerateCode}
                title="Gerar novo código"
                className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Desconto Indicador (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={inviterDiscount}
                onChange={(e) => setInviterDiscount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Desconto Convidado (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={inviteeDiscount}
                onChange={(e) => setInviteeDiscount(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Crédito por Lavajato Convertido (€)
            </label>
            <input
              type="number"
              min={0}
              step="1"
              value={creditEur}
              onChange={(e) => setCreditEur(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
          >
            Guardar Regras de Indicação
          </button>
        </form>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Lavajatos Convertidos por Indicação ({referredTenants.length})
            </h2>
          </div>

          {referredTenants.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Ainda não existem lavajatos associados ao código atual.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {referredTenants.map((t) => (
                <div
                  key={t.id}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{t.businessName}</p>
                    <p className="text-xs text-slate-500">
                      {CAR_WASH_TYPE_LABELS[t.washType]} · {t.city} · Plano {t.planName}
                    </p>
                  </div>
                  <div className="text-right text-xs shrink-0">
                    <p className="font-semibold text-emerald-700">
                      -{t.discountPercent ?? 0}% aplicado
                    </p>
                    <p className="text-slate-500">{TENANT_STATUS_LABELS[t.status]}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
