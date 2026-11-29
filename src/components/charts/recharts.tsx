"use client";
import { eL } from "@/modules/core/i18n";
import { useLang } from "@/i18n/client";
import { Bar, BarChart, CartesianGrid, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";

export function ElementsRadar({ visible, weighted }: { visible: Record<string, number>; weighted: Record<string, number> }) {
  const en = useLang() === "en";
  const data = Object.keys(visible).map((k) => ({ element: eL(en, k), visible: visible[k], weighted: weighted[k] }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="rgba(255,255,255,0.15)" />
          <PolarAngleAxis dataKey="element" tick={{ fontSize: 12, fill: "#c9cadf" }} />
          <PolarRadiusAxis tick={false} axisLine={false} />
          <Radar name={en ? "Stems + branches" : "Batang + cabang"} dataKey="visible" stroke="#7dd3fc" fill="#7dd3fc" fillOpacity={0.15} />
          <Radar name={en ? "Including hidden stems" : "Termasuk batang tersembunyi"} dataKey="weighted" stroke="#c4b5fd" fill="#a78bfa" fillOpacity={0.3} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Tooltip contentStyle={{ background: "rgba(20,18,50,0.9)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 12, color: "#fff" }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SimpleBars({ data, xKey, yKey, color = "#a78bfa", height = 220 }: { data: Record<string, string | number>[]; xKey: string; yKey: string; color?: string; height?: number }) {
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ left: -20, right: 8 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
          <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "#9295b2" }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#9295b2" }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "rgba(255,255,255,0.05)" }} contentStyle={{ background: "rgba(20,18,50,0.9)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 12, color: "#fff" }} />
          <Bar dataKey={yKey} fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
