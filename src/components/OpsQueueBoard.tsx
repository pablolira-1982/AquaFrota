import { useState } from 'react';
import { ArrowRight, CheckCircle2, Play, Wrench } from 'lucide-react';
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

const ACTIVE_STAGES: { status: BookingStatus; nextStatus: BookingStatus; actionLabel: string }[] = [
  { status: 'scheduled', nextStatus: 'waiting', actionLabel: 'Check-in / Espera' },
  { status: 'waiting', nextStatus: 'washing', actionLabel: 'Iniciar Lavagem' },
  { status: 'washing', nextStatus: 'finishing', actionLabel: 'Passar a Acabamento' },
  { status: 'finishing', nextStatus: 'completed', actionLabel: 'Concluir & Pontuar' },
];

export function OpsQueueBoard({ profile, bookings, staffList }: OpsQueueBoardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [baySelections, setBaySelections] = useState<Record<string, number>>({});
  const [staffSelections, setStaffSelections] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const activeStaff = staffList.filter((s) => s.isActive);
  const today = new Date().toISOString().slice(0, 10);

  const handleAdvance = async (booking: Booking, nextStatus: BookingStatus) => {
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

  const todayCount = bookings.filter((b) => b.scheduledDate === today && b.status !== 'cancelled').length;
  const inProgressCount = bookings.filter((b) => ['waiting', 'washing', 'finishing'].includes(b.status)).length;
  const completedToday = bookings.filter((b) => b.scheduledDate === today && b.status === 'completed').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Operações em Tempo Real</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
            Fluxo de Atendimento e Baías de Lavagem
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 bg-white border border-slate-200 rounded-xl px-4 py-2.5">
          <span>
            Hoje: <strong className="font-mono text-slate-900 tabular-nums">{todayCount}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Em baía: <strong className="font-mono text-blue-600 tabular-nums">{inProgressCount}</strong>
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

      {/* 4-Column Operational Kanban */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {ACTIVE_STAGES.map((stage) => {
          const items = bookings
            .filter((b) => b.status === stage.status)
            .sort((a, b) => `${a.scheduledDate}${a.scheduledSlot}`.localeCompare(`${b.scheduledDate}${b.scheduledSlot}`));

          return (
            <section
              key={stage.status}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  {STATUS_LABELS[stage.status]}
                </h2>
                <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
                  {items.length}
                </span>
              </div>

              <div className="p-3 space-y-3 min-h-[220px]">
                {items.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-10">
                    Sem veículos nesta etapa
                  </p>
                ) : (
                  items.map((booking) => {
                    const selectedStaffUid =
                      staffSelections[booking.id] ?? booking.assignedStaffUid ?? profile.uid;
                    const selectedBay = baySelections[booking.id] ?? booking.bayNumber ?? 1;

                    return (
                      <div
                        key={booking.id}
                        className="border border-slate-200 rounded-xl p-3.5 space-y-3 bg-white"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-sm font-bold text-slate-900">
                              {booking.licensePlate}
                            </p>
                            <p className="text-xs text-slate-500">
                              {VEHICLE_TYPE_LABELS[booking.vehicleType]} · {booking.customerName}
                            </p>
                          </div>
                          <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums shrink-0">
                            {booking.scheduledSlot}
                          </span>
                        </div>

                        <div className="text-xs text-slate-700 space-y-0.5">
                          <p className="font-medium">{booking.serviceName}</p>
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
                        <div className="grid grid-cols-2 gap-2 pt-1">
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

                        <button
                          type="button"
                          disabled={busyId === booking.id}
                          onClick={() => handleAdvance(booking, stage.nextStatus)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 ${
                            stage.nextStatus === 'completed'
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          {stage.nextStatus === 'completed' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : stage.nextStatus === 'washing' ? (
                            <Play className="w-3.5 h-3.5" />
                          ) : (
                            <Wrench className="w-3.5 h-3.5" />
                          )}
                          <span>{busyId === booking.id ? 'A atualizar...' : stage.actionLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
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
