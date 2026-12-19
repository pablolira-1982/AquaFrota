import { useState, type FormEvent } from 'react';
import { Check, Edit3, Plus, Trash2, X } from 'lucide-react';
import { adminDeleteSaasPlan, adminSaveSaasPlan } from '../lib/firestoreService';
import { formatEur, type SaasPlan } from '../types';

interface SaasPlansManagerViewProps {
  plans: SaasPlan[];
}

function emptyPlan(nextOrder: number): SaasPlan {
  return {
    id: '',
    name: '',
    audience: '',
    monthlyEur: 79,
    annualEur: 65,
    highlight: false,
    ctaLabel: 'Escolher Plano',
    sortOrder: nextOrder,
    isActive: true,
    features: [''],
    baysLimit: '4 baías',
    bookingsLimit: 'Ilimitados',
    staffLimit: '6 contas',
    fleetsLimit: 'Até 3 empresas',
    analyticsLevel: 'Completo',
    supportLevel: 'Prioritário',
  };
}

export function SaasPlansManagerView({ plans }: SaasPlansManagerViewProps) {
  const [editing, setEditing] = useState<SaasPlan | null>(null);
  const [featuresText, setFeaturesText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openEditor = (plan: SaasPlan) => {
    setEditing({ ...plan });
    setFeaturesText(plan.features.join('\n'));
    setMessage(null);
    setError(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const features = featuresText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      await adminSaveSaasPlan({
        ...editing,
        features: features.length > 0 ? features : ['Acesso ao portal AquaFrota'],
      });
      setMessage(`Plano "${editing.name}" guardado com sucesso.`);
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao guardar plano.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (plan: SaasPlan) => {
    await adminDeleteSaasPlan(plan.id);
    setMessage(`Plano "${plan.name}" eliminado.`);
  };

  const sortedPlans = [...plans].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-600">Catálogo Comercial SaaS</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Planos & Funcionalidades
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Crie e personalize os planos que os lavajatos subscrevem na página pública e no painel.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openEditor(emptyPlan(plans.length + 1))}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Criar Novo Plano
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

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {sortedPlans.map((plan) => (
          <article
            key={plan.id}
            className={`bg-white rounded-xl border p-6 flex flex-col justify-between space-y-5 ${
              plan.highlight ? 'border-blue-500 ring-1 ring-blue-500/20' : 'border-slate-200'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">{plan.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{plan.audience}</p>
                </div>
                <span
                  className={`text-[11px] font-semibold whitespace-nowrap ${
                    plan.isActive ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {plan.isActive ? 'Ativo' : 'Oculto'}
                </span>
              </div>

              <div className="pt-1 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {formatEur(plan.monthlyEur)}
                </span>
                <span className="text-xs text-slate-500">/mês · anual {formatEur(plan.annualEur)}</span>
              </div>

              <div className="text-[11px] text-slate-600 grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100">
                <span>Baías: <strong className="text-slate-900">{plan.baysLimit}</strong></span>
                <span>Contas: <strong className="text-slate-900">{plan.staffLimit}</strong></span>
                <span>Reservas: <strong className="text-slate-900">{plan.bookingsLimit}</strong></span>
                <span>Suporte: <strong className="text-slate-900">{plan.supportLevel}</strong></span>
              </div>

              <ul className="space-y-1.5 pt-2 border-t border-slate-100">
                {plan.features.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    <Check className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => openEditor(plan)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Editar Plano
              </button>
              <button
                type="button"
                onClick={() => handleDelete(plan)}
                className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg"
                aria-label={`Eliminar plano ${plan.name}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editing.id ? `Editar Plano: ${editing.name}` : 'Criar Novo Plano SaaS'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nome do Plano *
                  </label>
                  <input
                    type="text"
                    required
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="Ex.: Crescimento"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Texto do Botão (CTA)
                  </label>
                  <input
                    type="text"
                    value={editing.ctaLabel}
                    onChange={(e) => setEditing({ ...editing, ctaLabel: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Público-alvo *
                </label>
                <input
                  type="text"
                  required
                  value={editing.audience}
                  onChange={(e) => setEditing({ ...editing, audience: e.target.value })}
                  placeholder="Ex.: Para centros de detalhe e lavajatos manuais"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mensal (€)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editing.monthlyEur}
                    onChange={(e) =>
                      setEditing({ ...editing, monthlyEur: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Anual (€/mês)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={editing.annualEur}
                    onChange={(e) =>
                      setEditing({ ...editing, annualEur: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Ordem</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={editing.sortOrder}
                    onChange={(e) =>
                      setEditing({ ...editing, sortOrder: Number(e.target.value) || 1 })
                    }
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Baías</label>
                  <input
                    type="text"
                    value={editing.baysLimit}
                    onChange={(e) => setEditing({ ...editing, baysLimit: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Agendamentos
                  </label>
                  <input
                    type="text"
                    value={editing.bookingsLimit}
                    onChange={(e) => setEditing({ ...editing, bookingsLimit: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Equipa</label>
                  <input
                    type="text"
                    value={editing.staffLimit}
                    onChange={(e) => setEditing({ ...editing, staffLimit: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Funcionalidades (uma por linha)
                </label>
                <textarea
                  rows={5}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center gap-6 pt-1 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.isActive}
                    onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                  />
                  <span>Visível na Landing Page</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.highlight}
                    onChange={(e) => setEditing({ ...editing, highlight: e.target.checked })}
                  />
                  <span>Plano em destaque</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50"
                >
                  {busy ? 'A guardar...' : 'Guardar Plano'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
