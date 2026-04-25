"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

type PerformanceDatum = {
  name: string;
  revenue: number;
};

export function PerformanceChart({ data }: { data: PerformanceDatum[] }) {
  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="#21262d" strokeDasharray="4 4" />
          <XAxis dataKey="name" tick={{ fill: "#8b949e", fontSize: 12 }} interval={0} angle={-18} textAnchor="end" />
          <YAxis tick={{ fill: "#8b949e", fontSize: 12 }} tickFormatter={(value) => `$${value}`} />
          <Tooltip
            cursor={{ fill: "rgba(31, 111, 235, 0.15)" }}
            contentStyle={{
              background: "#11161d",
              border: "1px solid #30363d",
              borderRadius: "0.5rem",
              color: "#c9d1d9"
            }}
            formatter={(value: number) => [`$${value.toLocaleString()}`, "30d Revenue"]}
          />
          <Bar dataKey="revenue" fill="#58a6ff" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
