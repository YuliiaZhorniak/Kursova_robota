import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { formatPlain } from '@/lib/format';

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-[14px] border border-brand-sand/80 bg-white/90 px-3.5 py-2.5 shadow-soft backdrop-blur">
      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-mid">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center gap-2 text-[12.5px] text-brand-ink">
          <span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
          {entry.dataKey === 'income' ? 'Доходи' : 'Витрати'}:
          <span className="whitespace-nowrap font-semibold tabular-nums">{formatPlain(entry.value)}{'\u00A0'}₴</span>
        </p>
      ))}
    </div>
  );
}

export default function FlowChart({ data }) {
  return (
    <div className="h-[230px] w-full sm:h-[260px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={5} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#E4ECE3" strokeDasharray="3 6" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#597263', fontSize: 11.5, fontWeight: 500 }}
            dy={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: '#597263', fontSize: 11 }}
            tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)}
            width={48}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(158,182,154,0.18)' }} />
          <Bar dataKey="income" fill="#39765D" radius={[7, 7, 7, 7]} maxBarSize={18} />
          <Bar dataKey="expense" fill="#9EB69A" radius={[7, 7, 7, 7]} maxBarSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}