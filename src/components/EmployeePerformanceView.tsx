import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Star } from 'lucide-react';
import {
  formatDateTimePt,
  formatEur,
  type Booking,
  type StaffPublic,
  type WashReview,
} from '../types';

interface EmployeePerformanceViewProps {
  staffList: StaffPublic[];
  bookings: Booking[];
  reviews: WashReview[];
}

export function EmployeePerformanceView({
  staffList,
  bookings,
  reviews,
}: EmployeePerformanceViewProps) {
  const [selectedStaffUid, setSelectedStaffUid] = useState<string>('all');

  const performanceRows = useMemo(() => {
    const map = new Map<
      string,
      {
        uid: string;
        name: string;
        specialty: string;
        completedWashes: number;
        activeWashes: number;
        revenueEur: number;
        ratingSum: number;
        ratingCount: number;
      }
    >();

    staffList.forEach((st) => {
      map.set(st.uid, {
        uid: st.uid,
        name: st.displayName,
        specialty: st.specialty ?? 'Operações de Lavagem',
        completedWashes: 0,
        activeWashes: 0,
        revenueEur: 0,
        ratingSum: 0,
        ratingCount: 0,
      });
    });

    bookings.forEach((b) => {
      if (!b.assignedStaffUid || b.status === 'cancelled') return;
      const existing = map.get(b.assignedStaffUid) ?? {
        uid: b.assignedStaffUid,
        name: b.assignedStaffName ?? 'Operador',
        specialty: 'Operações de Lavagem',
        completedWashes: 0,
        activeWashes: 0,
        revenueEur: 0,
        ratingSum: 0,
        ratingCount: 0,
      };
      if (b.status === 'completed') {
        existing.completedWashes += 1;
        existing.revenueEur = Number((existing.revenueEur + b.totalEur).toFixed(2));
      } else {
        existing.activeWashes += 1;
      }
      map.set(b.assignedStaffUid, existing);
    });

    reviews.forEach((rev) => {
      if (!rev.staffUid) return;
      const existing = map.get(rev.staffUid);
      if (existing) {
        existing.ratingSum += rev.rating;
        existing.ratingCount += 1;
      }
    });

    return Array.from(map.values())
      .map((row) => ({
        ...row,
        avgRating: row.ratingCount > 0 ? Number((row.ratingSum / row.ratingCount).toFixed(2)) : null,
      }))
      .sort((a, b) => b.revenueEur - a.revenueEur);
  }, [staffList, bookings, reviews]);

  const filteredReviews = useMemo(() => {
    if (selectedStaffUid === 'all') return reviews;
    return reviews.filter((r) => r.staffUid === selectedStaffUid);
  }, [reviews, selectedStaffUid]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-slate-500">Desempenho & Qualidade</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
          Relatório de Desempenho e Avaliações por Funcionário
        </h1>
      </div>

      {/* Bar Chart Comparing Employees */}
      {performanceRows.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Receita Gerada e Volume por Operador
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Produtividade individual das lavagens concluídas em EUR
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={performanceRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip
                  formatter={(val, name) =>
                    name === 'revenueEur' ? [formatEur(Number(val)), 'Receita'] : [val, 'Lavagens']
                  }
                />
                <Bar dataKey="revenueEur" name="Receita (€)" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completedWashes" name="Lavagens" fill="#0F172A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Performance Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Métricas Individuais da Equipa
          </h2>
        </div>

        {performanceRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Sem funcionários registados ou lavagens atribuídas ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Funcionário</th>
                  <th className="py-3 px-4">Especialidade</th>
                  <th className="py-3 px-4 text-right">Concluídas</th>
                  <th className="py-3 px-4 text-right">Em Curso</th>
                  <th className="py-3 px-4 text-right">Receita Gerada</th>
                  <th className="py-3 px-4 text-right">Média (0–5★)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {performanceRows.map((row) => (
                  <tr key={row.uid} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-semibold text-slate-900">{row.name}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{row.specialty}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {row.completedWashes}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-blue-600">
                      {row.activeWashes}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatEur(row.revenueEur)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {row.avgRating !== null ? (
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-900 tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          {row.avgRating.toFixed(1)} ({row.ratingCount})
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Sem avaliações</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Public Feedback Filtered by Employee */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Comentários Públicos e Classificações (0–5 Estrelas)
            </h2>
          </div>

          <select
            value={selectedStaffUid}
            onChange={(e) => setSelectedStaffUid(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">Todos os funcionários</option>
            {staffList.map((st) => (
              <option key={st.uid} value={st.uid}>
                {st.displayName}
              </option>
            ))}
          </select>
        </div>

        {filteredReviews.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            Ainda não existem avaliações para o filtro selecionado.
          </p>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredReviews.map((rev) => (
              <div key={rev.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-900 text-sm">{rev.customerName}</span>
                    {' · '}
                    <span>Funcionário: {rev.staffName ?? 'Equipa AquaFrota'}</span>
                    {' · '}
                    <span>{rev.serviceName}</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= rev.rating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                        }`}
                      />
                    ))}
                    <span className="ml-1 font-mono text-xs font-bold text-slate-900 tabular-nums">
                      {rev.rating}/5
                    </span>
                  </div>
                </div>
                <p className="text-sm text-slate-700">{rev.comment}</p>
                <p className="text-[11px] text-slate-400">{formatDateTimePt(rev.createdAt)}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
