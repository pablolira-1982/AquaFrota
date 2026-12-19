import { useState, type DragEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GripVertical,
  Play,
  Wrench,
} from 'lucide-react';
import { advanceBookingOperation } from '../lib/firestoreService';
import {
  formatEur,
  PAYMENT_LABELS,
  STATUS_LABELS,
  VEHICLE_TYPE_LABELS,
  type Booking,
  type BookingStatus,
  type StaffPublic,
  type UserProfile,
} from '../types';

interface OpsQueueBoardProps {
  profile: UserProfile;
  bookings: Booking[];
  staffList: StaffPublic[];
}

interface StageConfig {
  status: BookingStatus;
  actionLabel?: string;
}

const KANBAN_STAGES: StageConfig[] = [
  { status: 'scheduled', actionLabel: 'Check-in / Espera' },
  { status: 'waiting', actionLabel: 'Iniciar Lavagem' },
  { status: 'washing', actionLabel: 'Passar a Acabamento' },
  { status: 'finishing', actionLabel: 'Concluir & Pontuar' },
  { status: 'completed' },
];

export function OpsQueueBoard({ profile, bookings, staffList }: OpsQueueBoardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [baySelections, setBaySelections] = useState<Record<string, number>>({});
  const [staffSelections, setStaffSelections] = useState<Record<string, string>>({});
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<BookingStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeStaff = staffList.filter((s) => s.isActive);
  const today = new Date().toISOString().slice(0, 10);

  const canMoveBooking = (booking: Booking): boolean => {
    if (booking.status === 'cancelled') return false;
    if (booking.status === 'completed' && profile.role !== 'admin') return false;
    return true;
  };

  const handleMove = async (booking: Booking, nextStatus: BookingStatus) => {
    if (booking.status === nextStatus || !canMoveBooking(booking)) return;
    setBusyId(booking.id);
    setError(null);
    try {
      const chosenStaffUid =
        staffSelections[booking.id] ?? booking.assignedStaffUid ?? profile.uid;
      const chosenStaff = activeStaff.find((s) => s.uid === chosenStaffUid);
      const chosenStaffName =
        chosenStaff?.displayName ??
        booking.assignedStaffName ??
        `${profile.firstName} ${profile.lastName}`;
      const bayNumber = baySelections[booking.id] ?? booking.bayNumber ?? 1;

      await advanceBookingOperation({
        booking,
        nextStatus,
        staffUid: chosenStaffUid,
        staffName: chosenStaffName,
        bayNumber,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar estado operacional.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, booking: Booking) => {
    if (!canMoveBooking(booking)) {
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

  const todayCount = bookings.filter(
    (b) => b.scheduledDate === today && b.status !== 'cancelled',
  ).length;
  const inProgressCount = bookings.filter((b) =>
    ['waiting', 'washing', 'finishing'].includes(b.status),
  ).length;
  const completedToday = bookings.filter(
    (b) => b.scheduledDate === today && b.status === 'completed',
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Operações em Tempo Real</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Fluxo de Atendimento e Baías de Lavagem
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Arraste os cartões com o rato entre colunas ou utilize as setas para avançar e recuar etapas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shrink-0">
          <span>
            Hoje: <strong className="font-mono text-slate-900 tabular-nums">{todayCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Em baía:{' '}
            <strong className="font-mono text-blue-600 tabular-nums">{inProgressCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Concluídas hoje:{' '}
            <strong className="font-mono text-emerald-700 tabular-nums">{completedToday}</strong>
          </span>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* 5-Column Drag-and-Drop + Arrow Operational Kanban */}
      <div className="flex gap-3.5 overflow-x-auto pb-3 items-start 2xl:grid 2xl:grid-cols-5 2xl:overflow-visible">
        {KANBAN_STAGES.map((stage, stageIdx) => {
          const prevStatus = stageIdx > 0 ? KANBAN_STAGES[stageIdx - 1].status : null;
          const nextStatus =
            stageIdx < KANBAN_STAGES.length - 1 ? KANBAN_STAGES[stageIdx + 1].status : null;
          const isCompletedCol = stage.status === 'completed';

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

          const rawItems = bookings.filter((b) => b.status === stage.status);
          const items = isCompletedCol
            ? rawItems
                .sort((a, b) => sortKey(b).localeCompare(sortKey(a)))
                .slice(0, 8)
            : rawItems.sort((a, b) =>
                `${a.scheduledDate}${a.scheduledSlot}`.localeCompare(
                  `${b.scheduledDate}${b.scheduledSlot}`,
                ),
              );

          const isDropTarget = dragOverStage === stage.status && draggedId !== null;
          const draggedBooking = draggedId ? bookings.find((b) => b.id === draggedId) : null;
          const showDropHighlight = isDropTarget && draggedBooking?.status !== stage.status;

          return (
            <section
              key={stage.status}
              onDragOver={(e) => handleDragOver(e, stage.status)}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setDragOverStage((cur) => (cur === stage.status ? null : cur));
                }
              }}
              onDrop={(e) => handleDrop(e, stage.status)}
              className={`w-[272px] shrink-0 2xl:w-auto rounded-xl overflow-hidden flex flex-col border transition-colors ${
                showDropHighlight
                  ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900 truncate">
                  {STATUS_LABELS[stage.status]}
                </h2>
                <span className="font-mono text-xs font-bold text-slate-600 tabular-nums shrink-0">
                  {isCompletedCol && rawItems.length > items.length
                    ? `${items.length}/${rawItems.length}`
                    : items.length}
                </span>
              </div>

              <div className="p-3 space-y-3 min-h-[260px]">
                {items.length === 0 ? (
                  <div
                    className={`border border-dashed rounded-lg py-10 px-3 text-center text-xs transition-colors ${
                      showDropHighlight
                        ? 'border-blue-400 text-blue-700 bg-blue-50/60'
                        : 'border-slate-200 text-slate-400'
                    }`}
                  >
                    {showDropHighlight ? 'Largue aqui para mover' : 'Sem veículos nesta etapa'}
                  </div>
                ) : (
                  items.map((booking) => {
                    const selectedStaffUid =
                      staffSelections[booking.id] ?? booking.assignedStaffUid ?? profile.uid;
                    const selectedBay = baySelections[booking.id] ?? booking.bayNumber ?? 1;
                    const movable = canMoveBooking(booking);
                    const isDragging = draggedId === booking.id;
                    const isBusy = busyId === booking.id;

                    return (
                      <div
                        key={booking.id}
                        draggable={movable && !isBusy}
                        onDragStart={(e) => handleDragStart(e, booking)}
                        onDragEnd={handleDragEnd}
                        className={`border rounded-xl p-3.5 space-y-3 bg-white transition-all ${
                          movable && !isBusy
                            ? 'cursor-grab active:cursor-grabbing hover:border-slate-300'
                            : ''
                        } ${
                          isDragging
                            ? 'opacity-45 scale-[0.98] border-blue-400'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-1.5 min-w-0">
                            {movable && (
                              <GripVertical
                                className="w-4 h-4 text-slate-300 shrink-0 mt-0.5"
                                aria-hidden="true"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-mono text-sm font-bold text-slate-900 truncate">
                                {booking.licensePlate}
                              </p>
                              <p className="text-xs text-slate-500 truncate">
                                {VEHICLE_TYPE_LABELS[booking.vehicleType]} · {booking.customerName}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                            {booking.scheduledSlot}
                          </span>
                        </div>

                        <div className="text-xs text-slate-700 space-y-0.5">
                          <p className="font-medium leading-snug">{booking.serviceName}</p>
                          <p className="text-slate-500">
                            {booking.scheduledDate} · {PAYMENT_LABELS[booking.paymentMethod]} ·{' '}
                            <span className="font-mono tabular-nums font-semibold text-slate-800">
                              {formatEur(booking.totalEur)}
                            </span>
                          </p>
                          {booking.notes && (
                            <p className="text-amber-700 pt-1">Nota: {booking.notes}</p>
                          )}
                        </div>

                        {/* Bay & Staff Assignment */}
                        {!isCompletedCol ? (
                          <div className="grid grid-cols-2 gap-2 pt-0.5">
                            <div>
                              <label className="block text-[11px] text-slate-500 mb-0.5">Baía</label>
                              <select
                                value={selectedBay}
                                onChange={(e) =>
                                  setBaySelections((prev) => ({
                                    ...prev,
                                    [booking.id]: Number(e.target.value),
                                  }))
                                }
                                className="w-full px-2 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md"
                              >
                                {[1, 2, 3, 4].map((num) => (
                                  <option key={num} value={num}>
                                    Baía {num}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] text-slate-500 mb-0.5">
                                Operador
                              </label>
                              <select
                                value={selectedStaffUid}
                                onChange={(e) =>
                                  setStaffSelections((prev) => ({
                                    ...prev,
                                    [booking.id]: e.target.value,
                                  }))
                                }
                                className="w-full px-2 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md truncate"
                              >
                                {activeStaff.length === 0 ? (
                                  <option value={profile.uid}>
                                    {profile.firstName} {profile.lastName}
                                  </option>
                                ) : (
                                  activeStaff.map((st) => (
                                    <option key={st.uid} value={st.uid}>
                                      {st.displayName}
                                    </option>
                                  ))
                                )}
                              </select>
                            </div>
                          </div>
                        ) : (
                          <p className="text-[11px] text-emerald-700 font-medium">
                            {booking.bayNumber ? `Baía ${booking.bayNumber}` : 'Concluída'}
                            {booking.assignedStaffName ? ` · ${booking.assignedStaffName}` : ''}
                          </p>
                        )}

                        {/* Backward & Forward Arrow Controls */}
                        {movable && (prevStatus || nextStatus) && (
                          <div className="flex items-center gap-1.5 pt-0.5">
                            {prevStatus && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleMove(booking, prevStatus)}
                                title={`Recuar para ${STATUS_LABELS[prevStatus]}`}
                                aria-label={`Recuar para ${STATUS_LABELS[prevStatus]}`}
                                className={`inline-flex items-center justify-center gap-1 py-2 px-2.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50 ${
                                  !nextStatus ? 'flex-1' : 'shrink-0'
                                }`}
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                {!nextStatus && <span>Reabrir em {STATUS_LABELS[prevStatus]}</span>}
                              </button>
                            )}
                            {nextStatus && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleMove(booking, nextStatus)}
                                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap ${
                                  nextStatus === 'completed'
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                                }`}
                              >
                                {nextStatus === 'completed' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                ) : nextStatus === 'washing' ? (
                                  <Play className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <Wrench className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span className="truncate">
                                  {isBusy ? 'A atualizar...' : stage.actionLabel}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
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
