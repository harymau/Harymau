"use client";
import { Bar, BarChart, CartesianGrid, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

export function ElementsRadar({ visible, weighted }: { visible: Record<string, number>; weighted: Record<string, number> }) {
  const data = Object.keys(visible).map((k) => ({ element: k, visible: visible[k], weighted: weighted[k] }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="#e4dfd3" />
          <PolarAngleAxis dataKey="element" tick={{ fontSize: 12, fill: "#3a3f46" }} />
          <PolarRadiusAxis tick={false} axisLine={false} />
          <Radar name="Stems + branches" dataKey="visible" stroke="#14213d" fill="#14213d" fillOpacity={0.12} />
          <Radar name="Incl. hidden stems" dataKey="weighted" stroke="#a88b4a" fill="#a88b4a" fillOpacity={0.25} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Tooltip />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimpleBars({ data, xKey, yKey, color = "#14213d", height = 220 }: { data: Record<string, string | number>[]; xKey: string; yKey: string; color?: string; height?: number }) {
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: -20, right: 8 }}>
          <CartesianGrid stroke="#eee8da" vertical={false} />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#6b6f76" }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#6b6f76" }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "#f4f0e6" }} />
          <Bar dataKey={yKey} fill={color} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
