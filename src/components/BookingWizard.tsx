import { useMemo, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Clock, CreditCard, Sparkles, Ticket } from 'lucide-react';
import { createBookings, ensureServicesSeeded } from '../lib/firestoreService';
import {
  DEFAULT_SERVICES,
  formatEur,
  PAYMENT_LABELS,
  TIME_SLOTS,
  VEHICLE_MULTIPLIER,
  VEHICLE_TYPE_LABELS,
  type PaymentMethod,
  type ServicePackage,
  type UserProfile,
  type Vehicle,
  type Voucher,
} from '../types';

interface BookingWizardProps {
  profile: UserProfile;
  vehicles: Vehicle[];
  services: ServicePackage[];
  vouchers: Voucher[];
  onGoToGarage: () => void;
  onBookingCompleted: () => void;
}

export function BookingWizard({
  profile,
  vehicles,
  services,
  vouchers,
  onGoToGarage,
  onBookingCompleted,
}: BookingWizardProps) {
  const activeServices = useMemo(() => {
    const list = services.filter((s) => s.isActive);
    return list;
  }, [services]);

  const [selectedVehicleIds, setSelectedVehicleIds] = useState<string[]>(() =>
    vehicles[0] ? [vehicles[0].id] : [],
  );
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    () => activeServices[0]?.id ?? '',
  );
  const [scheduledDate, setScheduledDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [scheduledSlot, setScheduledSlot] = useState(TIME_SLOTS[2]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(profile.preferredPaymentMethod);
  const [selectedVoucherId, setSelectedVoucherId] = useState<string>('');
  const [usePointsDiscount, setUsePointsDiscount] = useState(false);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const effectiveService =
    activeServices.find((s) => s.id === selectedServiceId) ?? activeServices[0] ?? null;

  const selectedVehicles = vehicles.filter((v) => selectedVehicleIds.includes(v.id));
  const activeVouchers = vouchers.filter((v) => v.status === 'active');
  const chosenVoucher = activeVouchers.find((v) => v.id === selectedVoucherId) ?? null;

  const pricingSummary = useMemo(() => {
    if (!effectiveService || selectedVehicles.length === 0) {
      return { subtotal: 0, discount: 0, total: 0, pointsEarned: 0 };
    }
    let subtotal = 0;
    selectedVehicles.forEach((v) => {
      subtotal += effectiveService.basePriceEur * (VEHICLE_MULTIPLIER[v.vehicleType] ?? 1);
    });
    subtotal = Number(subtotal.toFixed(2));

    const firstVehSubtotal =
      effectiveService.basePriceEur *
      (VEHICLE_MULTIPLIER[selectedVehicles[0].vehicleType] ?? 1);

    let discount = 0;
    if (chosenVoucher) {
      if (chosenVoucher.discountPercent > 0) {
        discount = Number(((firstVehSubtotal * chosenVoucher.discountPercent) / 100).toFixed(2));
      } else {
        discount = Math.min(firstVehSubtotal, chosenVoucher.discountFixedEur);
      }
    } else if (usePointsDiscount && profile.loyaltyPoints >= 100) {
      discount = Math.min(firstVehSubtotal, 2.5);
    }

    const total = Number(Math.max(0, subtotal - discount).toFixed(2));
    const pointsEarned = effectiveService.pointsReward * selectedVehicles.length;
    return { subtotal, discount, total, pointsEarned };
  }, [effectiveService, selectedVehicles, chosenVoucher, usePointsDiscount, profile.loyaltyPoints]);

  const toggleVehicle = (id: string) => {
    setSelectedVehicleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (selectedVehicles.length === 0) {
      setError('Selecione pelo menos um veículo.');
      return;
    }
    if (!effectiveService) {
      setError('O catálogo de serviços ainda não foi inicializado.');
      return;
    }

    setBusy(true);
    try {
      await createBookings({
        user: profile,
        vehicles: selectedVehicles,
        service: effectiveService,
        scheduledDate,
        scheduledSlot,
        paymentMethod,
        voucher: chosenVoucher,
        usePointsDiscount: !chosenVoucher && usePointsDiscount,
        notes,
        multiplierMap: VEHICLE_MULTIPLIER,
      });
      setSuccessMsg(
        `Agendamento confirmado para ${selectedVehicles.length} veículo(s) no dia ${scheduledDate} às ${scheduledSlot}.`,
      );
      setSelectedVoucherId('');
      setUsePointsDiscount(false);
      setNotes('');
      onBookingCompleted();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar agendamento.');
    } finally {
      setBusy(false);
    }
  };

  if (vehicles.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">
          Registe primeiro um veículo para agendar
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Precisamos da matrícula e do tipo de veículo (Ligeiro, SUV, Comercial, etc.) para calcular a tarifa exata em EUR.
        </p>
        <button
          type="button"
          onClick={onGoToGarage}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
        >
          Ir para a Garagem & Frotas
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">Agendamento Online</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
          Marcar Lavagem Individual ou em Lote de Frota
        </h1>
      </div>

      {activeServices.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-900">
          <span>
            O catálogo de serviços está vazio. {profile.role === 'admin' ? 'Clique para carregar os pacotes padrão.' : 'Aguarde que o administrador inicialize os pacotes de lavagem.'}
          </span>
          {profile.role === 'admin' && (
            <button
              type="button"
              onClick={() => ensureServicesSeeded(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
            >
              Carregar {DEFAULT_SERVICES.length} Serviços Padrão
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: Select Vehicle(s) */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900">
                1. Selecionar Veículo(s) / Matrículas
              </h2>
              <span className="text-xs text-slate-500">
                Pode selecionar vários para agendamento de frota
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {vehicles.map((veh) => {
                const checked = selectedVehicleIds.includes(veh.id);
                return (
                  <button
                    key={veh.id}
                    type="button"
                    onClick={() => toggleVehicle(veh.id)}
                    className={`text-left p-4 rounded-xl border transition-colors ${
                      checked
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900">
                        {veh.licensePlate}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {VEHICLE_TYPE_LABELS[veh.vehicleType]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {veh.brandModel}
                      {veh.fleetId ? ' · Frota B2B' : ''}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Select Wash Package */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              2. Escolher Pacote de Lavagem
            </h2>
            <div className="space-y-3">
              {activeServices.map((svc) => {
                const isSelected = effectiveService?.id === svc.id;
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => setSelectedServiceId(svc.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-900">{svc.name}</p>
                      <p className="text-xs text-slate-600">{svc.description}</p>
                      <p className="text-xs text-slate-500">
                        Duração média: {svc.durationMinutes} min · +{svc.pointsReward} pts fidelidade
                      </p>
                    </div>
                    <div className="sm:text-right shrink-0">
                      <p className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        {formatEur(svc.basePriceEur)}
                      </p>
                      <p className="text-[11px] text-slate-500">base ligeiro</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 3: Date, Slot & Payment */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              3. Data, Horário e Pagamento
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  Data da Lavagem
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().slice(0, 10)}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                  Método de Pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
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

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-2">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                Horário Disponível
              </label>
              <div className="flex flex-wrap gap-2">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setScheduledSlot(slot)}
                    className={`px-3 py-1.5 text-xs font-mono font-medium rounded-lg border transition-colors ${
                      scheduledSlot === slot
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Observações para o operador (opcional)
              </label>
              <input
                type="text"
                maxLength={250}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex.: Cuidado especial com jantes pretas ou cadeira de criança"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </section>
        </div>

        {/* Right Sticky Summary */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5 lg:sticky lg:top-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Resumo do Agendamento
          </h2>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Veículos selecionados</span>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {selectedVehicles.length}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Pacote</span>
              <span className="font-medium text-slate-900 text-right truncate max-w-[180px]">
                {effectiveService?.name ?? '—'}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Data & Hora</span>
              <span className="font-mono text-slate-900 tabular-nums">
                {scheduledDate} · {scheduledSlot}
              </span>
            </div>
          </div>

          {/* Voucher & Loyalty Redemption */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1">
                <Ticket className="w-3.5 h-3.5 text-blue-600" />
                Aplicar Voucher ({activeVouchers.length} disponíveis)
              </label>
              <select
                value={selectedVoucherId}
                onChange={(e) => {
                  setSelectedVoucherId(e.target.value);
                  if (e.target.value) setUsePointsDiscount(false);
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Sem voucher aplicado</option>
                {activeVouchers.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.code} —{' '}
                    {v.discountPercent > 0
                      ? `${v.discountPercent}% desconto`
                      : `${formatEur(v.discountFixedEur)} desconto`}
                  </option>
                ))}
              </select>
            </div>

            {!selectedVoucherId && profile.loyaltyPoints >= 100 && (
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={usePointsDiscount}
                  onChange={(e) => setUsePointsDiscount(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Usar 100 pontos de fidelidade (-€ 2,50)</span>
              </label>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatEur(pricingSummary.subtotal)}</span>
            </div>
            {pricingSummary.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Desconto</span>
                <span className="font-mono tabular-nums">-{formatEur(pricingSummary.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
              <span>Total a Pagar</span>
              <span className="font-mono tabular-nums">{formatEur(pricingSummary.total)}</span>
            </div>
            <p className="text-xs text-blue-600 flex items-center gap-1.5 pt-1">
              <Sparkles className="w-3.5 h-3.5" />
              Ganha +{pricingSummary.pointsEarned} pontos após conclusão
            </p>
          </div>

          <button
            type="submit"
            disabled={busy || !effectiveService || selectedVehicles.length === 0}
            className="w-full py-3 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {busy ? 'A confirmar...' : 'Confirmar Agendamento'}
          </button>
        </aside>
      </form>
    </div>
  );
}
