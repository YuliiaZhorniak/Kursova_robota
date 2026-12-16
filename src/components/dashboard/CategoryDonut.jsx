import { ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import Money from '@/components/Money';
import { formatMoney } from '@/lib/format';

export const DONUT_COLORS = [
  '#173F35', '#39765D', '#9EB69A', '#DCE8D8', '#B5604A',
  '#597263', '#7C9A82', '#C2D3BE', '#B8893E', '#8FA98F',
];

export default function CategoryDonut({ items, total, currency = 'UAH' }) {
  if (!items.length) return null;
  return (
    <div className="flex min-w-0 flex-col items-center gap-5">
      <div className="relative h-[168px] w-[168px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={items}
              dataKey="value"
              nameKey="name"
              innerRadius={54}
              outerRadius={80}
              paddingAngle={2}
              stroke="none"
            >
              {items.map((item, i) => (
                <Cell key={item.name} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
          <span className="text-[10px] uppercase tracking-[0.12em] text-brand-mid">Разом</span>
          <span className="mt-0.5 block w-full font-heading text-center text-brand-ink">
            <Money value={total} currency={currency} base={16} min={10} className="text-center" />
          </span>
        </div>
      </div>
      <ul className="w-full space-y-2">
        {items.slice(0, 6).map((item, i) => (
          <li key={item.name} className="flex items-start gap-2.5 text-[12.5px]">
            <span
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
              style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }}
            />
            <span className="min-w-0 flex-1 break-words text-brand-ink/80">{item.name}</span>
            <span className="shrink-0 whitespace-nowrap font-semibold tabular-nums text-brand-ink">{formatMoney(item.value, currency)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}