import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { formatINR } from '../utils/formatters';

export function MiniSparkline({ data = [], color = '#3B82F6', height = 42 }) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={`spark-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.35} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={`url(#spark-${color.replace('#', '')})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SevenDayMiniBar({ data = [], dataKey = 'value', color = '#FF7A2F', unit = '' }) {
  return (
    <div className="w-full h-36">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
          <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
          <Tooltip
            cursor={{ fill: 'rgba(148,163,184,0.12)' }}
            contentStyle={{
              borderRadius: '14px',
              border: '1px solid rgba(255,255,255,0.8)',
              background: 'rgba(255,255,255,0.92)',
              fontSize: '12px',
            }}
            formatter={(val) => [unit === '₹' ? formatINR(val) : `${val} ${unit}`, '']}
          />
          <Bar dataKey={dataKey} fill={color} radius={[8, 8, 4, 4]} maxBarSize={26} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CashflowAreaChart({ data = [] }) {
  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#FF7A2F" stopOpacity={0.32} />
              <stop offset="95%" stopColor="#FF7A2F" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <Tooltip
            contentStyle={{
              borderRadius: '16px',
              border: 'none',
              boxShadow: '0 10px 25px rgba(15,23,42,0.12)',
              fontSize: '12px',
            }}
            formatter={(val) => formatINR(val)}
          />
          <Area
            type="monotone"
            dataKey="income"
            name="Income"
            stroke="#10B981"
            strokeWidth={2.5}
            fill="url(#incomeGrad)"
          />
          <Area
            type="monotone"
            dataKey="expense"
            name="Spending"
            stroke="#FF7A2F"
            strokeWidth={2.5}
            fill="url(#expenseGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const DONUT_COLORS = ['#3B82F6', '#FF7A2F', '#10B981', '#8B5CF6', '#F59E0B', '#EC4899'];

export function CategoryDonutChart({ data = [] }) {
  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-xs text-slate-400">
        No expense data yet
      </div>
    );
  }
  return (
    <div className="w-full sm:h-56 flex flex-col sm:flex-row items-center gap-3">
      <div className="w-full sm:w-[55%] h-44 sm:h-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={44}
              outerRadius={70}
              paddingAngle={4}
            >
              {data.map((_, idx) => (
                <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(val) => formatINR(val)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="w-full sm:w-[45%] space-y-2 sm:pr-2">
        {data.slice(0, 6).map((item, idx) => (
          <div key={item.name} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 truncate text-slate-600 font-medium">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
              />
              <span className="truncate">{item.name}</span>
            </span>
            <span className="font-bold text-slate-800 ml-1 shrink-0">{formatINR(item.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
