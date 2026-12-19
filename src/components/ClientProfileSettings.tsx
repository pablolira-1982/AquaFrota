import { useState, type FormEvent } from 'react';
import { CheckCircle2, Trash2, UserCheck } from 'lucide-react';
import { logOut } from '../lib/firebase';
import { deleteOwnUserAccount, updateUserProfile } from '../lib/firestoreService';
import {
  CAR_WASH_TYPE_LABELS,
  formatEur,
  PAYMENT_LABELS,
  ROLE_LABELS,
  TENANT_STATUS_LABELS,
  type CarWashTenant,
  type PaymentMethod,
  type UserProfile,
} from '../types';

interface ClientProfileSettingsProps {
  profile: UserProfile;
  tenant?: CarWashTenant | null;
}

export function ClientProfileSettings({ profile, tenant }: ClientProfileSettingsProps) {
  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [phone, setPhone] = useState(profile.phone);
  const [preferredPaymentMethod, setPreferredPaymentMethod] = useState<PaymentMethod>(
    profile.preferredPaymentMethod,
  );
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (!firstName.trim() || !lastName.trim() || phone.trim().length < 6) {
      setError('Verifique os campos Nome, Sobrenome e Telemóvel.');
      return;
    }
    setBusy(true);
    try {
      await updateUserProfile(profile.uid, {
        firstName,
        lastName,
        phone,
        preferredPaymentMethod,
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar perfil.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteOwnAccount = async () => {
    setBusy(true);
    setError(null);
    try {
      await deleteOwnUserAccount(profile);
      await logOut();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao eliminar conta.');
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-medium text-blue-600">Subscrição & Dados do Lavajato</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
          Meu Plano SaaS e Dados da Conta
        </h1>
      </div>

      {tenant && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">
              {CAR_WASH_TYPE_LABELS[tenant.washType]} · {tenant.city} · {tenant.baysCount} baía(s)
            </p>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {tenant.businessName}
            </h2>
            <p className="text-xs text-slate-600">
              NIF <span className="font-mono">{tenant.nif}</span> · Plano contratado:{' '}
              <strong className="text-slate-900">{tenant.planName}</strong> ({tenant.billingCycle === 'annual' ? 'anual' : 'mensal'})
            </p>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <p className="font-display text-xl font-bold text-blue-600 tabular-nums">
              {formatEur(tenant.monthlyPriceEur * (1 - (tenant.discountPercent ?? 0) / 100))}
              <span className="text-xs font-normal text-slate-500">/mês</span>
            </p>
            <p className="text-xs font-semibold text-emerald-700 mt-0.5">
              {TENANT_STATUS_LABELS[tenant.status]}
            </p>
          </div>
        </section>
      )}

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 text-xs text-slate-500">
          <span>Email da conta: {profile.email}</span>
          <span className="font-semibold text-slate-800">{ROLE_LABELS[profile.role]}</span>
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
            {error}
          </p>
        )}
        {saved && (
          <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Dados atualizados com sucesso.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Nome *</label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Sobrenome *</label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Telemóvel *</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Método de Pagamento Preferido *
            </label>
            <select
              value={preferredPaymentMethod}
              onChange={(e) => setPreferredPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((method) => (
                <option key={method} value={method}>
                  {PAYMENT_LABELS[method]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
        >
          <UserCheck className="w-4 h-4" />
          {busy ? 'A guardar...' : 'Guardar Alterações'}
        </button>
      </form>

      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Eliminar Perfil de Cliente
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Remove os seus dados pessoais e o código de indicação associados à sua sessão.
          </p>
        </div>

        {confirmDeleteOpen ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={handleDeleteOwnAccount}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
            >
              Confirmar Eliminação
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(false)}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Eliminar Conta
          </button>
        )}
      </section>
    </div>
  );
}
