import { useState, type FormEvent } from 'react';
import { Building2, Car, Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  addVehicle,
  createFleetAccount,
  deleteFleetAccount,
  removeVehicle,
  updateFleetAccount,
  updateVehicle,
} from '../lib/firestoreService';
import {
  formatEur,
  VEHICLE_TYPE_LABELS,
  type FleetAccount,
  type UserProfile,
  type Vehicle,
  type VehicleType,
} from '../types';

interface GarageFleetViewProps {
  profile: UserProfile;
  vehicles: Vehicle[];
  fleet: FleetAccount | null;
}

export function GarageFleetView({ profile, vehicles, fleet }: GarageFleetViewProps) {
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [licensePlate, setLicensePlate] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('ligeiro');
  const [brandModel, setBrandModel] = useState('');
  const [color, setColor] = useState('');
  const [assignToFleet, setAssignToFleet] = useState(Boolean(fleet));
  const [vehBusy, setVehBusy] = useState(false);
  const [vehError, setVehError] = useState<string | null>(null);
  const [confirmDeleteVehId, setConfirmDeleteVehId] = useState<string | null>(null);

  const [editingFleet, setEditingFleet] = useState(false);
  const [confirmDeleteFleet, setConfirmDeleteFleet] = useState(false);
  const [companyName, setCompanyName] = useState(fleet?.companyName ?? '');
  const [nif, setNif] = useState(fleet?.nif ?? '');
  const [contactEmail, setContactEmail] = useState(fleet?.contactEmail ?? profile.email);
  const [monthlyLimitEur, setMonthlyLimitEur] = useState(String(fleet?.monthlyLimitEur ?? 600));
  const [fleetBusy, setFleetBusy] = useState(false);
  const [fleetMsg, setFleetMsg] = useState<string | null>(null);

  const resetVehicleForm = () => {
    setEditingVehicleId(null);
    setLicensePlate('');
    setVehicleType('ligeiro');
    setBrandModel('');
    setColor('');
    setAssignToFleet(Boolean(fleet));
    setVehError(null);
  };

  const startEditVehicle = (veh: Vehicle) => {
    setEditingVehicleId(veh.id);
    setLicensePlate(veh.licensePlate);
    setVehicleType(veh.vehicleType);
    setBrandModel(veh.brandModel);
    setColor(veh.color ?? '');
    setAssignToFleet(Boolean(veh.fleetId));
    setVehError(null);
  };

  const handleSaveVehicle = async (e: FormEvent) => {
    e.preventDefault();
    setVehError(null);
    const plate = licensePlate.trim().toUpperCase();
    if (!/^[A-Z0-9-]{4,16}$/.test(plate)) {
      setVehError('Matrícula inválida. Utilize letras, números e hífen (ex.: AA-00-BB).');
      return;
    }
    if (brandModel.trim().length < 2) {
      setVehError('Indique a marca e modelo do veículo.');
      return;
    }
    setVehBusy(true);
    try {
      if (editingVehicleId) {
        await updateVehicle(editingVehicleId, {
          licensePlate: plate,
          vehicleType,
          brandModel: brandModel.trim(),
          color: color.trim(),
          fleetId: assignToFleet && fleet ? fleet.id : undefined,
        });
      } else {
        await addVehicle({
          ownerUid: profile.uid,
          fleetId: assignToFleet && fleet ? fleet.id : undefined,
          licensePlate: plate,
          vehicleType,
          brandModel: brandModel.trim(),
          color: color.trim(),
        });
      }
      resetVehicleForm();
    } catch (err) {
      setVehError(err instanceof Error ? err.message : 'Erro ao guardar veículo.');
    } finally {
      setVehBusy(false);
    }
  };

  const handleSaveFleet = async (e: FormEvent) => {
    e.preventDefault();
    setFleetMsg(null);
    if (companyName.trim().length < 2 || nif.trim().length < 9) {
      setFleetMsg('Preencha o nome da empresa e um NIF válido (mínimo 9 dígitos).');
      return;
    }
    setFleetBusy(true);
    try {
      if (fleet && editingFleet) {
        await updateFleetAccount(fleet.id, {
          companyName: companyName.trim(),
          nif: nif.trim(),
          contactEmail: contactEmail.trim() || profile.email,
          monthlyLimitEur: Number(monthlyLimitEur) || 500,
        });
        setEditingFleet(false);
        setFleetMsg('Dados da Frota B2B atualizados com sucesso.');
      } else {
        await createFleetAccount({
          ownerUid: profile.uid,
          companyName: companyName.trim(),
          nif: nif.trim(),
          contactEmail: contactEmail.trim() || profile.email,
          monthlyLimitEur: Number(monthlyLimitEur) || 500,
        });
        setFleetMsg('Conta de Frota B2B ativada! Já pode associar matrículas à sua empresa.');
      }
    } catch (err) {
      setFleetMsg(err instanceof Error ? err.message : 'Não foi possível guardar a frota.');
    } finally {
      setFleetBusy(false);
    }
  };

  const handleDeleteFleet = async () => {
    if (!fleet) return;
    setFleetBusy(true);
    try {
      await deleteFleetAccount(fleet.id, profile.uid);
      setConfirmDeleteFleet(false);
      setEditingFleet(false);
      setCompanyName('');
      setNif('');
      setFleetMsg('Conta de frota removida.');
    } finally {
      setFleetBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-slate-500">Garagem & Frotas B2B</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
          Veículos, Matrículas e Frota Empresarial
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add / Edit Vehicle Form */}
        <form
          onSubmit={handleSaveVehicle}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Car className="w-5 h-5 text-blue-600" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                {editingVehicleId ? 'Editar Veículo' : 'Registar Novo Veículo'}
              </h2>
            </div>
            {editingVehicleId && (
              <button
                type="button"
                onClick={resetVehicleForm}
                className="text-xs text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                Cancelar
              </button>
            )}
          </div>

          {vehError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
              {vehError}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Matrícula *</label>
              <input
                type="text"
                required
                value={licensePlate}
                onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                placeholder="AA-42-XP"
                className="w-full px-3 py-2 text-sm font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Tipo de Veículo *
              </label>
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {(Object.keys(VEHICLE_TYPE_LABELS) as VehicleType[]).map((type) => (
                  <option key={type} value={type}>
                    {VEHICLE_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Marca e Modelo *
              </label>
              <input
                type="text"
                required
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="Ex.: Mercedes Sprinter"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Cor</label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="Branco"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {fleet && (
            <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={assignToFleet}
                onChange={(e) => setAssignToFleet(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Associar à frota empresarial ({fleet.companyName})</span>
            </label>
          )}

          <button
            type="submit"
            disabled={vehBusy}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {vehBusy
              ? 'A guardar...'
              : editingVehicleId
                ? 'Guardar Alterações'
                : 'Adicionar Veículo'}
          </button>
        </form>

        {/* Vehicle List Table */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Os Meus Veículos ({vehicles.length})
            </h2>
          </div>

          {vehicles.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Ainda não adicionou nenhuma matrícula. Utilize o formulário ao lado para registar o seu primeiro veículo.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Matrícula</th>
                    <th className="py-3 px-4">Modelo</th>
                    <th className="py-3 px-4">Tipo</th>
                    <th className="py-3 px-4">Segmento</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {vehicles.map((veh) => (
                    <tr key={veh.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {veh.licensePlate}
                      </td>
                      <td className="py-3 px-4 text-slate-700">
                        {veh.brandModel}
                        {veh.color ? ` · ${veh.color}` : ''}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {VEHICLE_TYPE_LABELS[veh.vehicleType]}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {veh.fleetId ? 'Frota B2B' : 'Particular'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {confirmDeleteVehId === veh.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await removeVehicle(veh.id);
                                setConfirmDeleteVehId(null);
                              }}
                              className="px-2 py-1 text-xs font-semibold text-white bg-red-600 rounded"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteVehId(null)}
                              className="px-2 py-1 text-xs text-slate-600 bg-slate-100 rounded"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditVehicle(veh)}
                              aria-label={`Editar ${veh.licensePlate}`}
                              className="p-1.5 text-slate-400 hover:text-blue-600 rounded-md transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteVehId(veh.id)}
                              aria-label={`Remover ${veh.licensePlate}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Corporate Fleet B2B Section */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <Building2 className="w-5 h-5 text-blue-600 shrink-0" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {fleet ? `Conta Empresarial: ${fleet.companyName}` : 'Ativar Conta de Frota B2B'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {fleet
                  ? `Estado: ${fleet.status === 'active' ? 'Ativa' : fleet.status} · Plafond mensal: ${formatEur(fleet.monthlyLimitEur)}`
                  : 'Associe a sua empresa para agendamentos em lote e faturação mensal consolidada.'}
              </p>
            </div>
          </div>

          {fleet && !editingFleet && (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCompanyName(fleet.companyName);
                  setNif(fleet.nif);
                  setContactEmail(fleet.contactEmail);
                  setMonthlyLimitEur(String(fleet.monthlyLimitEur));
                  setEditingFleet(true);
                  setFleetMsg(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Editar Frota
              </button>
              {confirmDeleteFleet ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={fleetBusy}
                    onClick={handleDeleteFleet}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg"
                  >
                    Confirmar Remoção
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteFleet(false)}
                    className="px-2.5 py-1.5 text-xs text-slate-600 bg-slate-100 rounded-lg"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteFleet(true)}
                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                  aria-label="Eliminar conta de frota"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {fleetMsg && (
          <p className="mt-4 text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg p-3">
            {fleetMsg}
          </p>
        )}

        {fleet && !editingFleet ? (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 pt-5 text-sm">
            <div>
              <p className="text-xs text-slate-500">Empresa</p>
              <p className="font-semibold text-slate-900 mt-0.5">{fleet.companyName}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">NIF</p>
              <p className="font-mono font-medium text-slate-900 mt-0.5 tabular-nums">{fleet.nif}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Email Faturação</p>
              <p className="text-slate-900 mt-0.5 truncate">{fleet.contactEmail}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Veículos na Frota</p>
              <p className="font-mono font-semibold text-blue-600 mt-0.5 tabular-nums">
                {vehicles.filter((v) => v.fleetId === fleet.id).length} viaturas
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveFleet} className="pt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nome da Empresa *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Transportes Atlântico Lda"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">NIF *</label>
                <input
                  type="text"
                  required
                  value={nif}
                  onChange={(e) => setNif(e.target.value)}
                  placeholder="509123456"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email Faturação *
                </label>
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Plafond Mensal (EUR)
                </label>
                <input
                  type="number"
                  min={50}
                  step={50}
                  value={monthlyLimitEur}
                  onChange={(e) => setMonthlyLimitEur(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={fleetBusy}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
              >
                {fleetBusy
                  ? 'A guardar...'
                  : editingFleet
                    ? 'Guardar Dados da Frota'
                    : 'Ativar Conta Empresarial de Frota'}
              </button>
              {editingFleet && (
                <button
                  type="button"
                  onClick={() => setEditingFleet(false)}
                  className="px-4 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
