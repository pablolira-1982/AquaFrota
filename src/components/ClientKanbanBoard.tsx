import { useState, type DragEvent } from 'react';
import { ArrowLeft, ArrowRight, GripVertical } from 'lucide-react';
import { isDemoSessionActive } from '../lib/demoStore';
import { advanceBookingOperation, cancelBooking } from '../lib/firestoreService';
import {
  formatEur,
  STATUS_LABELS,
  VEHICLE_TYPE_LABELS,
  type Booking,
  type BookingStatus,
} from '../types';

interface ClientKanbanBoardProps {
  bookings: Booking[];
}

const CLIENT_STAGES: BookingStatus[] = [
  'scheduled',
  'waiting',
  'washing',
  'finishing',
  'completed',
];

export function ClientKanbanBoard({ bookings }: ClientKanbanBoardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<BookingStatus | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const demoMode = isDemoSessionActive();

  const canMoveCard = (booking: Booking): boolean => {
    if (booking.status === 'cancelled') return false;
    return demoMode || booking.status === 'scheduled';
  };

  const handleMove = async (booking: Booking, nextStatus: BookingStatus) => {
    if (booking.status === nextStatus) return;

    if (!demoMode) {
      if (nextStatus === 'cancelled' && booking.status === 'scheduled') {
        setBusyId(booking.id);
        setNotice(null);
        try {
          await cancelBooking(booking.id);
        } catch (err) {
          setNotice(err instanceof Error ? err.message : 'Não foi possível cancelar o agendamento.');
        } finally {
          setBusyId(null);
        }
        return;
      }
      setNotice(
        'Na versão em produção apenas a equipa de operações altera etapas na baía. Pode testar a movimentação livremente no modo demonstração ou arrastar agendamentos pendentes para Cancelar.',
      );
      return;
    }

    setBusyId(booking.id);
    setNotice(null);
    try {
      await advanceBookingOperation({
        booking,
        nextStatus,
        staffUid: booking.assignedStaffUid,
        staffName: booking.assignedStaffName,
        bayNumber: booking.bayNumber ?? (nextStatus === 'scheduled' ? undefined : 1),
      });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Erro ao atualizar etapa.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, booking: Booking) => {
    if (!canMoveCard(booking)) {
      e.preventDefault();
      return;
    }
    setDraggedId(booking.id);
    e.dataTransfer.setData('text/plain', booking.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: DragEvent<HTMLElement>, status: BookingStatus) => {
    if (!draggedId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== status) {
      setDragOverStage(status);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLElement>, targetStatus: BookingStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedId;
    setDragOverStage(null);
    setDraggedId(null);
    if (!id) return;
    const booking = bookings.find((b) => b.id === id);
    if (!booking || booking.status === targetStatus) return;
    await handleMove(booking, targetStatus);
  };

  const handleDragEnd = () => {
    setDraggedId(null);
    setDragOverStage(null);
  };

  const columns: BookingStatus[] = demoMode ? CLIENT_STAGES : [...CLIENT_STAGES, 'cancelled'];

  return (
    <div className="p-4 sm:p-5 space-y-3">
      {notice && (
        <div className="px-3.5 py-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
          {notice}
        </div>
      )}

      <div className="flex gap-3 overflow-x-auto pb-2 items-start">
        {columns.map((stage, stageIdx) => {
          const isCancelCol = stage === 'cancelled';
          const isCompletedCol = stage === 'completed';
          const prevStatus =
            !isCancelCol && stageIdx > 0 ? CLIENT_STAGES[stageIdx - 1] : null;
          const nextStatus =
            !isCancelCol && stageIdx < CLIENT_STAGES.length - 1
              ? CLIENT_STAGES[stageIdx + 1]
              : null;

          const sortKey = (b: Booking): string => {
            if (typeof b.updatedAt === 'string') return b.updatedAt;
            if (
              b.updatedAt &&
              typeof b.updatedAt === 'object' &&
              'toDate' in b.updatedAt &&
              typeof (b.updatedAt as { toDate?: unknown }).toDate === 'function'
            ) {
              return (b.updatedAt as { toDate: () => Date }).toDate().toISOString();
            }
            return `${b.scheduledDate}T${b.scheduledSlot}`;
          };

          const rawItems = bookings.filter((b) => b.status === stage);
          const items =
            isCompletedCol || isCancelCol
              ? rawItems
                  .sort((a, b) => sortKey(b).localeCompare(sortKey(a)))
                  .slice(0, 6)
              : rawItems.sort((a, b) =>
                  `${a.scheduledDate}${a.scheduledSlot}`.localeCompare(
                    `${b.scheduledDate}${b.scheduledSlot}`,
                  ),
                );

          const isDropTarget = dragOverStage === stage && draggedId !== null;
          const draggedBooking = draggedId ? bookings.find((b) => b.id === draggedId) : null;
          const showDropHighlight = isDropTarget && draggedBooking?.status !== stage;

          return (
            <section
              key={stage}
              onDragOver={(e) => handleDragOver(e, stage)}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDragOverStage((cur) => (cur === stage ? null : cur));
                }
              }}
              onDrop={(e) => handleDrop(e, stage)}
              className={`w-[240px] shrink-0 xl:flex-1 xl:min-w-[205px] rounded-xl border overflow-hidden transition-colors ${
                showDropHighlight
                  ? isCancelCol
                    ? 'border-red-400 bg-red-50/40 ring-2 ring-red-400/20'
                    : 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="px-3.5 py-2.5 border-b border-slate-200 bg-white flex items-center justify-between gap-2">
                <h3 className="font-display text-xs font-semibold text-slate-900 truncate">
                  {STATUS_LABELS[stage]}
                </h3>
                <span className="font-mono text-xs font-bold text-slate-600 tabular-nums shrink-0">
                  {rawItems.length}
                </span>
              </div>

              <div className="p-2.5 space-y-2.5 min-h-[168px]">
                {items.length === 0 ? (
                  <div
                    className={`border border-dashed rounded-lg py-7 px-2 text-center text-[11px] transition-colors ${
                      showDropHighlight
                        ? isCancelCol
                          ? 'border-red-400 text-red-700 bg-red-50/60'
                          : 'border-blue-400 text-blue-700 bg-blue-50/60'
                        : 'border-slate-200 text-slate-400'
                    }`}
                  >
                    {showDropHighlight ? 'Largue aqui' : 'Sem viaturas'}
                  </div>
                ) : (
                  items.map((booking) => {
                    const movable = canMoveCard(booking);
                    const isDragging = draggedId === booking.id;
                    const isBusy = busyId === booking.id;

                    return (
                      <div
                        key={booking.id}
                        draggable={movable && !isBusy}
                        onDragStart={(e) => handleDragStart(e, booking)}
                        onDragEnd={handleDragEnd}
                        className={`bg-white border rounded-lg p-3 space-y-2 transition-all ${
                          movable && !isBusy
                            ? 'cursor-grab active:cursor-grabbing hover:border-slate-300'
                            : ''
                        } ${
                          isDragging
                            ? 'opacity-45 scale-[0.98] border-blue-400'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="flex items-start gap-1 min-w-0">
                            {movable && (
                              <GripVertical
                                className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-mono text-xs font-bold text-slate-900 truncate">
                                {booking.licensePlate}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {VEHICLE_TYPE_LABELS[booking.vehicleType]}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums shrink-0">
                            {booking.scheduledSlot}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-600 space-y-0.5">
                          <p className="font-medium text-slate-800 leading-snug line-clamp-2">
                            {booking.serviceName}
                          </p>
                          <p className="flex items-center justify-between gap-1 pt-0.5">
                            <span className="truncate">
                              {booking.bayNumber ? `Baía ${booking.bayNumber}` : booking.scheduledDate}
                            </span>
                            <span className="font-mono font-semibold text-slate-800 tabular-nums shrink-0">
                              {formatEur(booking.totalEur)}
                            </span>
                          </p>
                        </div>

                        {!isCancelCol && (prevStatus || nextStatus) && (demoMode || stage === 'scheduled') && (
                          <div className="flex items-center gap-1.5 pt-0.5">
                            {prevStatus && demoMode && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleMove(booking, prevStatus)}
                                title={`Recuar para ${STATUS_LABELS[prevStatus]}`}
                                aria-label={`Recuar para ${STATUS_LABELS[prevStatus]}`}
                                className="inline-flex items-center justify-center py-1.5 px-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors disabled:opacity-50 shrink-0"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {nextStatus && demoMode && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleMove(booking, nextStatus)}
                                title={`Avançar para ${STATUS_LABELS[nextStatus]}`}
                                aria-label={`Avançar para ${STATUS_LABELS[nextStatus]}`}
                                className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors disabled:opacity-50 whitespace-nowrap ${
                                  nextStatus === 'completed'
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                }`}
                              >
                                <span className="truncate">
                                  {isBusy ? 'A mover...' : STATUS_LABELS[nextStatus]}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                              </button>
                            )}
                            {!demoMode && stage === 'scheduled' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleMove(booking, 'cancelled')}
                                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
                              >
                                <span>{isBusy ? 'A cancelar...' : 'Cancelar'}</span>
                                <ArrowRight className="w-3 h-3 shrink-0" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
