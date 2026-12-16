import { useMemo, useState, type FormEvent } from 'react';
import { Receipt, Search, Star, X } from 'lucide-react';
import { cancelBooking, submitWashReview } from '../lib/firestoreService';
import {
  formatDateTimePt,
  formatEur,
  PAYMENT_LABELS,
  STATUS_LABELS,
  VEHICLE_TYPE_LABELS,
  type Booking,
  type WashReview,
} from '../types';

interface WashHistoryReviewsProps {
  bookings: Booking[];
  publicReviews: WashReview[];
}

export function WashHistoryReviews({ bookings, publicReviews }: WashHistoryReviewsProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');
  const [search, setSearch] = useState('');
  const [reviewTarget, setReviewTarget] = useState<Booking | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<Booking | null>(null);
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (filter === 'active' && !['scheduled', 'waiting', 'washing', 'finishing'].includes(b.status)) {
        return false;
      }
      if (filter === 'completed' && b.status !== 'completed') return false;
      if (filter === 'cancelled' && b.status !== 'cancelled') return false;

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          b.licensePlate.toLowerCase().includes(q) ||
          b.serviceName.toLowerCase().includes(q) ||
          (b.assignedStaffName ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookings, filter, search]);

  const handleOpenReview = (booking: Booking) => {
    setReviewTarget(booking);
    setRating(5);
    setComment('');
    setError(null);
  };

  const handleSubmitReview = async (e: FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    if (comment.trim().length < 2) {
      setError('Escreva um breve comentário público sobre a lavagem.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await submitWashReview({
        booking: reviewTarget,
        rating,
        comment,
      });
      setReviewTarget(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível publicar a avaliação.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Histórico & Avaliações</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Histórico de Lavagens e Feedback Público
          </h1>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              ['all', 'Todas'],
              ['active', 'Em Curso'],
              ['completed', 'Concluídas'],
              ['cancelled', 'Canceladas'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Pesquisar matrícula ou serviço..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* History Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Nenhum serviço encontrado com os filtros selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Data / Hora</th>
                  <th className="py-3 px-4">Matrícula & Tipo</th>
                  <th className="py-3 px-4">Serviço</th>
                  <th className="py-3 px-4">Funcionário</th>
                  <th className="py-3 px-4">Pagamento</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {b.scheduledDate} · {b.scheduledSlot}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-mono font-semibold text-slate-900">
                        {b.licensePlate}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {VEHICLE_TYPE_LABELS[b.vehicleType]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-800">{b.serviceName}</td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {b.assignedStaffName ?? 'Por atribuir'}
                      {b.bayNumber ? ` · Baía ${b.bayNumber}` : ''}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {PAYMENT_LABELS[b.paymentMethod]}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 text-right tabular-nums whitespace-nowrap">
                      {formatEur(b.totalEur)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          b.status === 'completed'
                            ? 'text-emerald-700'
                            : b.status === 'cancelled'
                              ? 'text-red-600'
                              : 'text-blue-700'
                        }
                      >
                        {STATUS_LABELS[b.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReceiptTarget(b)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          Recibo
                        </button>
                        {b.status === 'scheduled' && (
                          <button
                            type="button"
                            onClick={() => cancelBooking(b.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md"
                          >
                            Cancelar
                          </button>
                        )}
                        {b.status === 'completed' && !b.hasReview && (
                          <button
                            type="button"
                            onClick={() => handleOpenReview(b)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md"
                          >
                            <Star className="w-3.5 h-3.5" />
                            Avaliar
                          </button>
                        )}
                        {b.status === 'completed' && b.hasReview && (
                          <span className="text-xs text-emerald-700 font-medium">Avaliada</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Public Reviews Gallery */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Mural Público de Avaliações por Funcionário
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparência de qualidade com classificações de 0 a 5 estrelas e comentários verificados
          </p>
        </div>

        {publicReviews.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">Ainda sem avaliações públicas publicadas.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicReviews.map((rev) => (
              <div
                key={rev.id}
                className="border border-slate-200 rounded-xl p-4 space-y-2.5 bg-slate-50/40"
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
                    <span className="ml-1 font-mono text-xs font-bold text-slate-800 tabular-nums">
                      {rev.rating}/5
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>
                <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200 flex items-center justify-between gap-2">
                  <span className="truncate">
                    {rev.staffName ? `Funcionário: ${rev.staffName}` : rev.serviceName}
                  </span>
                  <span className="shrink-0">{formatDateTimePt(rev.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Review Modal (0-5 stars) */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Avaliar Lavagem
              </h3>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <p>
                <span className="font-semibold text-slate-900">{reviewTarget.licensePlate}</span> ·{' '}
                {reviewTarget.serviceName}
              </p>
              <p>
                Funcionário responsável:{' '}
                <span className="font-semibold text-slate-900">
                  {reviewTarget.assignedStaffName ?? 'Equipa AquaFrota'}
                </span>
              </p>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              {error && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                  {error}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Classificação (0 a 5 estrelas):{' '}
                  <span className="font-mono font-bold text-slate-900">{rating}/5</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setRating(0)}
                    className={`px-2.5 py-1.5 text-xs font-mono rounded-md border ${
                      rating === 0
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-300'
                    }`}
                  >
                    0
                  </button>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      className="p-1.5 rounded-md hover:bg-slate-100 transition-colors"
                      aria-label={`${value} estrelas`}
                    >
                      <Star
                        className={`w-6 h-6 ${
                          value <= rating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Comentário público *
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={600}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Partilhe a sua experiência com o atendimento e acabamento do veículo..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg disabled:opacity-50"
                >
                  {busy ? 'A publicar...' : 'Publicar Avaliação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {receiptTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="text-xs text-slate-500">Comprovativo de Serviço</p>
                <h3 className="font-display text-lg font-bold text-slate-900">AquaFrota</h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Referência</span>
                <span className="font-mono text-xs text-slate-900">{receiptTarget.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Cliente</span>
                <span className="text-slate-900 font-medium">{receiptTarget.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Matrícula</span>
                <span className="font-mono font-semibold text-slate-900">
                  {receiptTarget.licensePlate}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Serviço</span>
                <span className="text-slate-900">{receiptTarget.serviceName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Data & Hora</span>
                <span className="font-mono tabular-nums text-slate-900">
                  {receiptTarget.scheduledDate} · {receiptTarget.scheduledSlot}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pagamento</span>
                <span className="text-slate-900">{PAYMENT_LABELS[receiptTarget.paymentMethod]}</span>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatEur(receiptTarget.subtotalEur)}</span>
              </div>
              {receiptTarget.discountEur > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Desconto aplicado</span>
                  <span className="font-mono tabular-nums">
                    -{formatEur(receiptTarget.discountEur)}
                  </span>
                </div>
              )}
              <div className="flex justify-between font-bold text-slate-900 text-base pt-1">
                <span>Total Pago</span>
                <span className="font-mono tabular-nums">{formatEur(receiptTarget.totalEur)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
