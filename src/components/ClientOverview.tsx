import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CalendarPlus,
  Car,
  Columns3,
  ListOrdered,
  MessageSquare,
  Star,
  Ticket,
} from 'lucide-react';
import { ClientKanbanBoard } from './ClientKanbanBoard';
import {
  formatDateTimePt,
  formatEur,
  PAYMENT_LABELS,
  STATUS_LABELS,
  type Booking,
  type FleetAccount,
  type UserProfile,
  type Vehicle,
  type Voucher,
  type WashReview,
} from '../types';

interface ClientOverviewProps {
  profile: UserProfile;
  vehicles: Vehicle[];
  fleet: FleetAccount | null;
  bookings: Booking[];
  vouchers: Voucher[];
  publicReviews: WashReview[];
  onNavigate: (tab: 'book' | 'garage' | 'history' | 'loyalty') => void;
  onOpenChat: () => void;
}

const FLEET_IMAGE = '/src/assets/images/fleet_vans_lineup_1797447282079.jpg';

export function ClientOverview({
  profile,
  vehicles,
  fleet,
  bookings,
  vouchers,
  publicReviews,
  onNavigate,
  onOpenChat,
}: ClientOverviewProps) {
  const [fleetImgError, setFleetImgError] = useState(false);
  const [trackingView, setTrackingView] = useState<'kanban' | 'list'>('kanban');

  const activeBookings = bookings.filter((b) =>
    ['scheduled', 'waiting', 'washing', 'finishing'].includes(b.status),
  );
  const completedBookings = bookings.filter((b) => b.status === 'completed');
  const activeVouchers = vouchers.filter((v) => v.status === 'active');

  return (
    <div className="space-y-8">
      {/* Header Welcome Strip */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Área do Cliente · {PAYMENT_LABELS[profile.preferredPaymentMethod]}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Olá, {profile.firstName} {profile.lastName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-4 h-4 text-blue-600" />
            Suporte em Tempo Real
          </button>
          <button
            type="button"
            onClick={() => onNavigate('book')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <CalendarPlus className="w-4 h-4" />
            Agendar Lavagem
          </button>
        </div>
      </div>

      {/* 4-Column KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Lavagens Concluídas</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {completedBookings.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {activeBookings.length} em curso ou agendada(s)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pontos de Fidelidade</p>
          <p className="font-display text-2xl font-bold text-blue-600 tabular-nums mt-2">
            {profile.loyaltyPoints} pts
          </p>
          <button
            type="button"
            onClick={() => onNavigate('loyalty')}
            className="text-xs font-medium text-slate-600 hover:text-blue-600 mt-1 inline-flex items-center gap-1"
          >
            Converter em vouchers <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Vouchers Ativos</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {activeVouchers.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Prontos a usar no agendamento</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Veículos Registados</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {vehicles.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {fleet ? `Frota ${fleet.companyName}` : 'Conta Particular'}
          </p>
        </div>
      </div>

      {/* Live Queue / Active Bookings */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Acompanhamento em Tempo Real
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Arraste os cartões com o rato ou utilize as setas para navegar entre etapas
            </p>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => setTrackingView('kanban')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  trackingView === 'kanban'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                Kanban
              </button>
              <button
                type="button"
                onClick={() => setTrackingView('list')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  trackingView === 'list'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ListOrdered className="w-3.5 h-3.5" />
                Progresso
              </button>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap shrink-0"
            >
              Ver histórico
            </button>
          </div>
        </div>

        {activeBookings.length === 0 && completedBookings.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <Car className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-medium text-slate-900">
              Sem lavagens registadas neste momento
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Escolha um dos seus veículos ou adicione uma nova matrícula para agendar a próxima lavagem.
            </p>
            <button
              type="button"
              onClick={() => onNavigate(vehicles.length === 0 ? 'garage' : 'book')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              {vehicles.length === 0 ? 'Adicionar Primeiro Veículo' : 'Novo Agendamento'}
            </button>
          </div>
        ) : trackingView === 'kanban' ? (
          <ClientKanbanBoard bookings={bookings} />
        ) : activeBookings.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <Car className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-medium text-slate-900">
              Sem lavagens ativas neste momento
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Alterne para a vista Kanban ou consulte o histórico para ver as lavagens concluídas.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {activeBookings.map((booking) => {
              const steps = ['scheduled', 'waiting', 'washing', 'finishing', 'completed'];
              const currentIdx = steps.indexOf(booking.status);
              return (
                <div key={booking.id} className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-slate-900 text-sm">
                          {booking.licensePlate}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{booking.serviceName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {booking.scheduledDate} às {booking.scheduledSlot}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {booking.bayNumber ? `Baía ${booking.bayNumber}` : 'Baía a atribuir'}
                        {' · '}
                        {booking.assignedStaffName
                          ? `Operador: ${booking.assignedStaffName}`
                          : 'A aguardar atribuição de operador'}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatEur(booking.totalEur)}
                      </span>
                      <span className="text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md whitespace-nowrap">
                        {STATUS_LABELS[booking.status]}
                      </span>
                    </div>
                  </div>

                  {/* Step Progress Bar */}
                  <div className="grid grid-cols-5 gap-2">
                    {steps.map((stepKey, idx) => {
                      const done = idx <= currentIdx;
                      return (
                        <div key={stepKey} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              done ? 'bg-blue-600' : 'bg-slate-200'
                            }`}
                          />
                          <p
                            className={`text-[11px] truncate ${
                              done ? 'font-medium text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {STATUS_LABELS[stepKey as Booking['status']]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Fleet B2B & Public Reviews Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Fleet Card */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="h-44 relative bg-slate-100">
            {!fleetImgError ? (
              <img
                src={FLEET_IMAGE}
                alt="Frota empresarial de viaturas AquaFrota"
                referrerPolicy="no-referrer"
                onError={() => setFleetImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center">
                <Car className="w-10 h-10 text-slate-500" />
              </div>
            )}
          </div>
          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
            <div>
              <p className="text-xs font-medium text-blue-600">Solução Empresarial B2B</p>
              <h3 className="font-display text-lg font-bold text-slate-900 mt-1">
                {fleet ? `Frota Ativa: ${fleet.companyName}` : 'Controle a sua Frota Automóvel'}
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {fleet
                  ? `NIF ${fleet.nif} · Plafond mensal de ${formatEur(fleet.monthlyLimitEur)} com agendamento em lote para todas as matrículas associadas.`
                  : 'Agrupe viaturas comerciais e ligeiras sob um NIF único, defina plafond mensal e agende lavagens simultâneas em lote.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('garage')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
              >
                {fleet ? 'Gerir Viaturas da Frota' : 'Configurar Frota B2B'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('loyalty')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 hover:text-blue-600 whitespace-nowrap"
              >
                <Ticket className="w-4 h-4" />
                Indicar e ganhar € 5,00
              </button>
            </div>
          </div>
        </div>

        {/* Public Reviews Snapshot */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Avaliações Públicas da Equipa
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Feedback real verificado após lavagens concluídas
                </p>
              </div>
              <Award className="w-5 h-5 text-blue-600 shrink-0" />
            </div>

            {publicReviews.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                Ainda não existem avaliações públicas registadas. Conclua uma lavagem para ser o primeiro a avaliar o operador!
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {publicReviews.slice(0, 3).map((rev) => (
                  <div key={rev.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <span className="font-semibold text-slate-900">{rev.customerName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rev.staffName ? `Operador: ${rev.staffName}` : rev.serviceName}</span>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= rev.rating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                            }`}
                          />
                        ))}
                        <span className="ml-1 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                          {rev.rating}/5
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                    <p className="text-[11px] text-slate-400">
                      {rev.serviceName} · {formatDateTimePt(rev.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {completedBookings.some((b) => !b.hasReview)
                ? 'Tem lavagens concluídas por avaliar.'
                : 'Todas as suas lavagens concluídas foram avaliadas.'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap"
            >
              Avaliar ou Ver Todas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
