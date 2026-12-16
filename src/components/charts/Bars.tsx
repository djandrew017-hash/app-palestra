import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const AXIS = { stroke: '#a1a1aa', fontSize: 12, tickLine: false, axisLine: false } as const;

/** Barre verticali per categorie (es. settimane). */
export function Bars({
  data,
  valueFormat = String,
  height = 200,
  label,
}: {
  data: { name: string; value: number; highlight?: boolean }[];
  valueFormat?: (v: number) => string;
  height?: number;
  label: string;
}) {
  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="#27272a" vertical={false} />
          <XAxis dataKey="name" interval="preserveStartEnd" minTickGap={8} {...AXIS} />
          <YAxis allowDecimals={false} width={40} tickFormatter={(v: number) => valueFormat(v)} {...AXIS} />
          <Tooltip
            cursor={{ fill: '#27272a' }}
            contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 12, color: '#fafafa' }}
            formatter={(v) => [valueFormat(Number(v)), label]}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false} fill="#a3e635" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
