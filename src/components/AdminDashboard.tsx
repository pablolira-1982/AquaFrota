import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import {
  formatEur,
  PAYMENT_LABELS,
  VEHICLE_TYPE_LABELS,
  type Booking,
  type PaymentMethod,
  type VehicleType,
} from '../types';

interface AdminDashboardProps {
  bookings: Booking[];
}

const CHART_COLORS = ['#2563EB', '#0F172A', '#16A34A', '#D97706', '#64748B'];

export function AdminDashboard({ bookings }: AdminDashboardProps) {
  const [periodDays, setPeriodDays] = useState<7 | 30 | 90 | 365>(30);

  const filteredBookings = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - periodDays);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    return bookings.filter((b) => b.status !== 'cancelled' && b.scheduledDate >= cutoffStr);
  }, [bookings, periodDays]);

  const metrics = useMemo(() => {
    const completed = filteredBookings.filter((b) => b.status === 'completed');
    const revenueSource = completed.length > 0 ? completed : filteredBookings;
    const totalRevenue = revenueSource.reduce((acc, b) => acc + b.totalEur, 0);
    const avgTicket = revenueSource.length > 0 ? totalRevenue / revenueSource.length : 0;
    const fleetRevenue = revenueSource
      .filter((b) => b.segment === 'fleet')
      .reduce((acc, b) => acc + b.totalEur, 0);
    const totalDiscounts = revenueSource.reduce((acc, b) => acc + b.discountEur, 0);

    return {
      totalRevenue,
      completedCount: completed.length,
      activeCount: filteredBookings.filter((b) => b.status !== 'completed').length,
      avgTicket,
      fleetRevenue,
      totalDiscounts,
    };
  }, [filteredBookings]);

  // Line Chart: Daily revenue & volume
  const dailySeries = useMemo(() => {
    const map = new Map<string, { date: string; receita: number; lavagens: number }>();
    filteredBookings.forEach((b) => {
      const current = map.get(b.scheduledDate) ?? {
        date: b.scheduledDate.slice(5),
        receita: 0,
        lavagens: 0,
      };
      current.receita = Number((current.receita + b.totalEur).toFixed(2));
      current.lavagens += 1;
      map.set(b.scheduledDate, current);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
  }, [filteredBookings]);

  // Bar Chart: Revenue by service & segment
  const serviceSeries = useMemo(() => {
    const map = new Map<string, { name: string; particular: number; frota: number }>();
    filteredBookings.forEach((b) => {
      const key = b.serviceName.split(' ').slice(0, 2).join(' ');
      const current = map.get(key) ?? { name: key, particular: 0, frota: 0 };
      if (b.segment === 'fleet') {
        current.frota = Number((current.frota + b.totalEur).toFixed(2));
      } else {
        current.particular = Number((current.particular + b.totalEur).toFixed(2));
      }
      map.set(key, current);
    });
    return Array.from(map.values());
  }, [filteredBookings]);

  // Pie Chart 1: Payment Methods
  const paymentPieData = useMemo(() => {
    const map = new Map<PaymentMethod, number>();
    filteredBookings.forEach((b) => {
      map.set(b.paymentMethod, Number(((map.get(b.paymentMethod) ?? 0) + b.totalEur).toFixed(2)));
    });
    return Array.from(map.entries()).map(([method, value]) => ({
      name: PAYMENT_LABELS[method],
      value,
    }));
  }, [filteredBookings]);

  // Pie Chart 2: Vehicle Types
  const vehiclePieData = useMemo(() => {
    const map = new Map<VehicleType, number>();
    filteredBookings.forEach((b) => {
      map.set(b.vehicleType, (map.get(b.vehicleType) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([type, value]) => ({
      name: VEHICLE_TYPE_LABELS[type],
      value,
    }));
  }, [filteredBookings]);

  const handleExportCsv = () => {
    const headers = [
      'ID',
      'Data',
      'Hora',
      'Cliente',
      'Segmento',
      'Matricula',
      'TipoVeiculo',
      'Servico',
      'Operador',
      'Pagamento',
      'SubtotalEUR',
      'DescontoEUR',
      'TotalEUR',
      'Estado',
    ];
    const rows = filteredBookings.map((b) => [
      b.id,
      b.scheduledDate,
      b.scheduledSlot,
      `"${b.customerName.replace(/"/g, '""')}"`,
      b.segment,
      b.licensePlate,
      b.vehicleType,
      `"${b.serviceName.replace(/"/g, '""')}"`,
      `"${(b.assignedStaffName ?? '').replace(/"/g, '""')}"`,
      b.paymentMethod,
      b.subtotalEur.toFixed(2),
      b.discountEur.toFixed(2),
      b.totalEur.toFixed(2),
      b.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aquafrota-relatorio-${periodDays}d.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Administração Financeira</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            Dashboard Financeiro e Métricas de Serviço
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {([7, 30, 90, 365] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setPeriodDays(days)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  periodDays === days
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {days === 365 ? '1 Ano' : `${days} Dias`}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredBookings.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Receita do Período</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatEur(metrics.totalRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Descontos aplicados: {formatEur(metrics.totalDiscounts)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Lavagens Concluídas</p>
          <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-2">
            {metrics.completedCount}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.activeCount} em agenda / baía
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Ticket Médio</p>
          <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatEur(metrics.avgTicket)}
          </p>
          <p className="text-xs text-slate-500 mt-1">Valor médio por serviço</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Receita Frotas B2B</p>
          <p className="font-display text-2xl font-bold text-blue-600 tabular-nums mt-2">
            {formatEur(metrics.fleetRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.totalRevenue > 0
              ? `${Math.round((metrics.fleetRevenue / metrics.totalRevenue) * 100)}% do total`
              : '0% do total'}
          </p>
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-sm text-slate-500">
          Sem dados financeiros registados neste período. Assim que forem criados agendamentos ou concluídas lavagens, os gráficos de linhas, barras e tarte serão atualizados automaticamente.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Line & Bar Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Line Chart */}
            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Evolução de Receita e Volume (Linhas)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Receita faturada em EUR e número de lavagens por data
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip
                      formatter={(value, name) =>
                        name === 'receita' ? [formatEur(Number(value)), 'Receita'] : [value, 'Lavagens']
                      }
                    />
                    <Legend />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="receita"
                      name="Receita (€)"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="lavagens"
                      name="Lavagens"
                      stroke="#0F172A"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Bar Chart */}
            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Receita por Serviço e Segmento (Barras)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Comparativo Particular vs. Frotas B2B em EUR
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={serviceSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip formatter={(val) => formatEur(Number(val))} />
                    <Legend />
                    <Bar dataKey="particular" name="Particular (€)" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="frota" name="Frota B2B (€)" fill="#0F172A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Pie Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Receita por Método de Pagamento (Tarte / Pie)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Quota de MB WAY, Multibanco, Cartão e Faturação Frota
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentPieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={92}
                      paddingAngle={2}
                    >
                      {paymentPieData.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatEur(Number(val))} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Mix por Tipo de Veículo (Tarte / Pie)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Proporção de lavagens por tipologia de viatura
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={vehiclePieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={92}
                      paddingAngle={2}
                    >
                      {vehiclePieData.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
