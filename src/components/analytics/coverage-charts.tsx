"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  toSeverityChartData,
  type BugSeverityCounts,
  type RequirementCoverage,
} from "@/lib/analytics/coverage";

const tooltipStyle = {
  fontSize: 12,
  borderRadius: 10,
  border: "1px solid var(--line)",
  background: "var(--paper-bright)",
  color: "var(--ink)",
  boxShadow: "0 16px 32px -24px rgba(59,37,35,0.55)",
};

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-[190px] items-center justify-center text-center text-xs text-[var(--ink-soft)]">
      {message}
    </div>
  );
}

export function CoverageDonut({ coverage }: { coverage: RequirementCoverage }) {
  if (coverage.totalRequirements === 0) {
    return <ChartEmpty message="Add requirements to see coverage." />;
  }

  const data = [
    {
      name: "Covered",
      value: coverage.coveredRequirements,
      fill: "#647b59",
    },
    {
      name: "Uncovered",
      value: coverage.uncoveredRequirements,
      fill: "#d9cbb1",
    },
  ];

  return (
    <div>
      <div className="relative">
        <ResponsiveContainer width="100%" height={190}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={2}
              strokeWidth={0}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="serif-number text-2xl text-[var(--brown)]">
            {coverage.coveragePercent === null
              ? "N/A"
              : `${coverage.coveragePercent}%`}
          </span>
          <span className="text-[10px] uppercase tracking-[0.14em] text-[var(--ink-soft)]">
            coverage
          </span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-4 text-xs text-[var(--ink-soft)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#647b59]" />
          Covered ({coverage.coveredRequirements})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#d9cbb1]" />
          Uncovered ({coverage.uncoveredRequirements})
        </span>
      </div>
    </div>
  );
}

export function ExecutionOutcomeChart({
  passed,
  failed,
  blocked,
}: {
  passed: number;
  failed: number;
  blocked: number;
}) {
  const data = [
    { name: "Passed", value: passed, fill: "#647b59" },
    { name: "Failed", value: failed, fill: "#a64d45" },
    { name: "Blocked", value: blocked, fill: "#c28a43" },
  ];

  if (passed + failed + blocked === 0) {
    return <ChartEmpty message="No executions recorded yet." />;
  }

  return (
    <ResponsiveContainer width="100%" height={190}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11 }}
          stroke="var(--ink-soft)"
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11 }}
          stroke="var(--ink-soft)"
          tickLine={false}
          axisLine={false}
        />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(197,163,106,0.12)" }} />
        <Bar dataKey="value" name="Executions" radius={[6, 6, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function BugSeverityChart({ counts }: { counts: BugSeverityCounts }) {
  const data = toSeverityChartData(counts);
  const total = data.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return <ChartEmpty message="No bugs logged yet." />;
  }

  return (
    <ResponsiveContainer width="100%" height={190}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
        <XAxis
          dataKey="severity"
          tick={{ fontSize: 11 }}
          stroke="var(--ink-soft)"
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11 }}
          stroke="var(--ink-soft)"
          tickLine={false}
          axisLine={false}
        />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(197,163,106,0.12)" }} />
        <Bar dataKey="count" name="Bugs" radius={[6, 6, 0, 0]}>
          {data.map((entry) => (
            <Cell key={entry.severity} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
