import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { money } from '../lib/format.js';

const axis = { fill: '#526156', fontSize: 11 };
export default function RevenueChart({ data }) {
  const summary = data.map(({ label, revenue }) => label + ': ' + money(revenue)).join(', ');
  return <div className="chart" role="img" aria-label={'Daily revenue. ' + summary}>
    <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 540, height: 212 }}>
      <AreaChart data={data} margin={{ left: 0, right: 12, top: 12, bottom: 1 }} accessibilityLayer={false}>
        <defs><linearGradient id="revenueFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#a4d19a" stopOpacity={0.58} /><stop offset="100%" stopColor="#e4f3dc" stopOpacity={0.27} /></linearGradient></defs>
        <CartesianGrid vertical={false} stroke="#e6ebe3" strokeDasharray="4 4" />
        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={axis} tickMargin={12} minTickGap={10} />
        <YAxis width={51} tickLine={false} axisLine={false} tick={axis} tickCount={5} tickFormatter={(v) => v >= 1000 ? '₹' + v / 1000 + 'k' : '₹' + v} />
        <Tooltip formatter={(v) => [money(v), 'Revenue']} cursor={{ stroke: '#a8c5a1', strokeDasharray: '4 4' }} contentStyle={{ border: '1px solid #dee5d9', borderRadius: '8px' }} />
        <Area type="monotone" dataKey="revenue" stroke="#2d7146" strokeWidth={2.5} fill="url(#revenueFill)" isAnimationActive={false} activeDot={{ r: 4, strokeWidth: 1, fill: '#2d7146' }} />
      </AreaChart>
    </ResponsiveContainer>
  </div>;
}
