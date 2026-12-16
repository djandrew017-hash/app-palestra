import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

const AXIS = { stroke: '#a1a1aa', fontSize: 12, tickLine: false, axisLine: false } as const;

/** Linea nel tempo (x = data in ms) con tema scuro. */
export function LineTrend({
  data,
  valueFormat,
  height = 220,
  color = '#a3e635',
  label,
}: {
  data: { date: number; value: number }[];
  valueFormat: (v: number) => string;
  height?: number;
  color?: string;
  label: string;
}) {
  if (data.length === 0) return <p className="grid h-32 place-items-center text-muted">Nessun dato</p>;
  return (
    <div
      style={{ height }}
      role="img"
      aria-label={`${label}: ultimo valore ${valueFormat(data[data.length - 1]!.value)}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid stroke="#27272a" vertical={false} />
          <XAxis
            dataKey="date"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            tickFormatter={(d: number) => format(d, 'd MMM', { locale: it })}
            minTickGap={24}
            {...AXIS}
          />
          <YAxis domain={['auto', 'auto']} width={48} tickFormatter={(v: number) => valueFormat(v)} {...AXIS} />
          <Tooltip
            contentStyle={{ background: '#18181b', border: '1px solid #3f3f46', borderRadius: 12, color: '#fafafa' }}
            labelFormatter={(d) => format(Number(d), 'd MMMM yyyy', { locale: it })}
            formatter={(v) => [valueFormat(Number(v)), label]}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={3}
            dot={data.length < 40 ? { r: 3, fill: color } : false}
            activeDot={{ r: 6 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
