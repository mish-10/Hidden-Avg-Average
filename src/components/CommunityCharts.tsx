import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type {
  Academy,
  AthleteProfile,
  PlayerLog,
  SavedItem,
  Trial,
  TrialApplication,
  UserRole,
} from '../types';
import { AGE_GROUPS, deriveAgeGroup, SHORTLIST_STAGES } from '../types';

const PALETTE = {
  burntOrange: '#166534',
  terracotta: '#14532D',
  forest: '#D97706',
  espresso: '#14261E',
  ochre: '#B45309',
  sand: '#94A3B8',
  grid: '#E3EAE3',
  tick: '#4D5C54',
};

const AGE_COLORS = ['#166534', '#D97706', '#14261E', '#3B82F6'];

function isLowerBetterUnit(unit: string): boolean {
  const normalized = unit.trim().toLowerCase();
  return normalized === 's' || normalized === 'sec' || normalized === 'min';
}

interface DirectoryInsightsChartsProps {
  academies: Academy[];
  trials: Trial[];
  athletes: AthleteProfile[];
  myApplications?: TrialApplication[];
  incomingApplications?: TrialApplication[];
  savedAthletes?: SavedItem[];
  activeRole?: UserRole;
  showPipeline?: boolean;
}

export function DirectoryInsightsCharts({
  academies,
  trials,
  athletes,
  myApplications = [],
  incomingApplications = [],
  savedAthletes = [],
  activeRole = 'athlete',
  showPipeline = false,
}: DirectoryInsightsChartsProps) {
  const openTrials = useMemo(() => trials.filter((t) => t.status === 'Open'), [trials]);

  const sportsData = useMemo(() => {
    const map = new Map<string, { sport: string; Athletes: number; Opportunities: number; Academies: number }>();
    const ensure = (sport: string) => {
      const key = sport.trim();
      if (!key) return null;
      if (!map.has(key)) {
        map.set(key, { sport: key, Athletes: 0, Opportunities: 0, Academies: 0 });
      }
      return map.get(key)!;
    };

    athletes.forEach((a) => {
      const entry = ensure(a.sport);
      if (entry) entry.Athletes += 1;
    });
    openTrials.forEach((t) => {
      const entry = ensure(t.sport);
      if (entry) entry.Opportunities += 1;
    });
    academies.forEach((ac) => {
      ac.sports.forEach((s) => {
        const entry = ensure(s);
        if (entry) entry.Academies += 1;
      });
    });

    return Array.from(map.values())
      .sort((a, b) => b.Athletes + b.Opportunities - (a.Athletes + a.Opportunities))
      .slice(0, 8);
  }, [academies, athletes, openTrials]);

  const stateData = useMemo(() => {
    const map = new Map<string, { state: string; Athletes: number; Academies: number }>();
    const ensure = (state: string) => {
      const key = state.trim();
      if (!key) return null;
      if (!map.has(key)) {
        map.set(key, { state: key, Athletes: 0, Academies: 0 });
      }
      return map.get(key)!;
    };

    athletes.forEach((a) => {
      const entry = ensure(a.state);
      if (entry) entry.Athletes += 1;
    });
    academies.forEach((ac) => {
      const entry = ensure(ac.state);
      if (entry) entry.Academies += 1;
    });

    return Array.from(map.values())
      .sort((a, b) => b.Athletes + b.Academies - (a.Athletes + a.Academies))
      .slice(0, 6);
  }, [academies, athletes]);

  const ageData = useMemo(() => {
    const counts = new Map<string, number>();
    AGE_GROUPS.forEach((g) => counts.set(g, 0));
    athletes.forEach((a) => {
      const grp = a.ageGroup || deriveAgeGroup(a.age);
      counts.set(grp, (counts.get(grp) || 0) + 1);
    });
    return AGE_GROUPS.map((g, idx) => ({
      name: g,
      value: counts.get(g) || 0,
      color: AGE_COLORS[idx % AGE_COLORS.length],
    })).filter((item) => item.value > 0);
  }, [athletes]);

  const applicationStatusData = useMemo(() => {
    const list = activeRole === 'athlete' ? myApplications : incomingApplications;
    const statuses = ['Applied', 'Under Review', 'Shortlisted', 'Not Selected'];
    return statuses.map((status) => ({
      status,
      Count: list.filter((app) => app.status === status).length,
    }));
  }, [activeRole, incomingApplications, myApplications]);

  const shortlistStageData = useMemo(() => {
    return SHORTLIST_STAGES.map((stage) => ({
      stage,
      Candidates: savedAthletes.filter((item) => (item.stage || 'Shortlisted') === stage).length,
    }));
  }, [savedAthletes]);

  const totalLive =
    athletes.filter((a) => !a.isSample).length +
    academies.filter((a) => !a.isSample).length +
    trials.filter((t) => !t.isSample).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-editorial text-2xl text-[#14261E]">Community Insights &amp; Graphs</h2>
          <p className="text-xs text-[#5D6B63]">
            Calculated directly from current directory and account records ({totalLive} live Firestore
            records plus labeled demo directory entries).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sports Coverage Bar Chart */}
        <div className="lg:col-span-7 bg-white border border-[#D4DDD4] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="space-y-0.5">
            <h3 className="font-editorial text-lg text-[#14261E]">Athletes vs. Open Opportunities by Sport</h3>
            <p className="text-xs text-[#5D6B63]">Spot underserved sports or high-demand trial categories.</p>
          </div>
          {sportsData.length === 0 ? (
            <p className="text-sm text-[#5D6B63] py-12 text-center">No directory records yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sportsData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} vertical={false} />
                  <XAxis
                    dataKey="sport"
                    tick={{ fill: PALETTE.tick, fontSize: 11 }}
                    axisLine={{ stroke: '#D4DDD4' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: PALETTE.tick, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#F5F6F2',
                      borderColor: '#D4DDD4',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="Athletes" fill={PALETTE.burntOrange} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Opportunities" fill={PALETTE.forest} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Age Group Breakdown Donut */}
        <div className="lg:col-span-5 bg-white border border-[#D4DDD4] rounded-xl p-5 sm:p-6 space-y-4">
          <div className="space-y-0.5">
            <h3 className="font-editorial text-lg text-[#14261E]">Athlete Age Group Breakdown</h3>
            <p className="text-xs text-[#5D6B63]">Distribution across KHELSETU directory profiles.</p>
          </div>
          {ageData.length === 0 ? (
            <p className="text-sm text-[#5D6B63] py-12 text-center">No athlete profiles yet.</p>
          ) : (
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
              <div className="h-52 w-full sm:w-52 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={ageData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {ageData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#F5F6F2',
                        borderColor: '#D4DDD4',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="w-full space-y-2 text-xs">
                {ageData.map((item) => {
                  const pct =
                    athletes.length > 0 ? Math.round((item.value / athletes.length) * 100) : 0;
                  return (
                    <li key={item.name} className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[#14261E]">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-mono text-[#4D5C54] tabular-nums">
                        {item.value} ({pct}%)
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        {/* Regional Footprint */}
        <div
          className={`${
            showPipeline ? 'lg:col-span-6' : 'lg:col-span-12'
          } bg-white border border-[#D4DDD4] rounded-xl p-5 sm:p-6 space-y-4`}
        >
          <div className="space-y-0.5">
            <h3 className="font-editorial text-lg text-[#14261E]">Top States: Athletes &amp; Academies</h3>
            <p className="text-xs text-[#5D6B63]">Compare grassroots athlete presence with registered academies.</p>
          </div>
          {stateData.length === 0 ? (
            <p className="text-sm text-[#5D6B63] py-12 text-center">No state data yet.</p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stateData}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 12, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: PALETTE.tick, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="state"
                    width={96}
                    tick={{ fill: PALETTE.tick, fontSize: 11 }}
                    axisLine={{ stroke: '#D4DDD4' }}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#F5F6F2',
                      borderColor: '#D4DDD4',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Bar dataKey="Athletes" fill={PALETTE.burntOrange} radius={[0, 4, 4, 0]} />
                  <Bar dataKey="Academies" fill={PALETTE.espresso} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Account Application / Shortlist Pipeline */}
        {showPipeline ? (
          <div className="lg:col-span-6 bg-white border border-[#D4DDD4] rounded-xl p-5 sm:p-6 space-y-4">
            <div className="space-y-0.5">
              <h3 className="font-editorial text-lg text-[#14261E]">
                {activeRole === 'athlete' ? 'Your Application Statuses' : 'Recruitment Pipeline'}
              </h3>
              <p className="text-xs text-[#5D6B63]">
                {activeRole === 'athlete'
                  ? 'Live counts from applications submitted under your account.'
                  : 'Incoming applications and shortlisted candidate stages under your account.'}
              </p>
            </div>
            <div className="h-60 w-full">
              {activeRole === 'athlete' ? (
                myApplications.length === 0 ? (
                  <p className="text-sm text-[#5D6B63] py-16 text-center">
                    No applications submitted yet. Apply to an open opportunity to track progress here.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={applicationStatusData}
                      margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} vertical={false} />
                      <XAxis
                        dataKey="status"
                        tick={{ fill: PALETTE.tick, fontSize: 11 }}
                        axisLine={{ stroke: '#D4DDD4' }}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: PALETTE.tick, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#F5F6F2',
                          borderColor: '#D4DDD4',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="Count" fill={PALETTE.ochre} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )
              ) : incomingApplications.length === 0 && savedAthletes.length === 0 ? (
                <p className="text-sm text-[#5D6B63] py-16 text-center">
                  Shortlist candidates or receive applications to view your recruitment funnel.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 h-full">
                  <div className="h-full min-h-[200px]">
                    <p className="text-[11px] font-medium text-[#5D6B63] mb-1">Applications</p>
                    <ResponsiveContainer width="100%" height="90%">
                      <BarChart
                        data={applicationStatusData}
                        margin={{ top: 4, right: 4, left: -24, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} vertical={false} />
                        <XAxis
                          dataKey="status"
                          tick={{ fill: PALETTE.tick, fontSize: 9 }}
                          axisLine={{ stroke: '#D4DDD4' }}
                          tickLine={false}
                        />
                        <YAxis allowDecimals={false} tick={{ fill: PALETTE.tick, fontSize: 10 }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#F5F6F2',
                            borderColor: '#D4DDD4',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="Count" fill={PALETTE.burntOrange} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="h-full min-h-[200px]">
                    <p className="text-[11px] font-medium text-[#5D6B63] mb-1">Shortlist Stages</p>
                    <ResponsiveContainer width="100%" height="90%">
                      <BarChart
                        data={shortlistStageData}
                        margin={{ top: 4, right: 4, left: -24, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} vertical={false} />
                        <XAxis
                          dataKey="stage"
                          tick={{ fill: PALETTE.tick, fontSize: 9 }}
                          axisLine={{ stroke: '#D4DDD4' }}
                          tickLine={false}
                        />
                        <YAxis allowDecimals={false} tick={{ fill: PALETTE.tick, fontSize: 10 }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#F5F6F2',
                            borderColor: '#D4DDD4',
                            borderRadius: '8px',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="Candidates" fill={PALETTE.forest} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

interface PlayerProgressChartProps {
  logs: PlayerLog[];
  athleteName: string;
}

export function PlayerProgressChart({ logs, athleteName }: PlayerProgressChartProps) {
  const metrics = useMemo(() => {
    const names = new Set<string>();
    logs.forEach((l) => names.add(l.metricName));
    return Array.from(names).sort();
  }, [logs]);

  const [selectedMetric, setSelectedMetric] = useState('');

  const activeMetric = metrics.includes(selectedMetric) ? selectedMetric : metrics[0] || '';

  const series = useMemo(() => {
    if (!activeMetric) return [];
    return logs
      .filter((l) => l.metricName === activeMetric)
      .slice()
      .sort((a, b) => a.recordedDate.localeCompare(b.recordedDate));
  }, [activeMetric, logs]);

  if (logs.length === 0) {
    return (
      <div className="bg-[#F5F6F2] border border-[#D4DDD4] rounded-xl p-6 text-center space-y-1.5">
        <p className="font-editorial text-lg text-[#14261E]">No Progress Entries Yet</p>
        <p className="text-xs text-[#5D6B63]">
          Record at least 1 entry for {athleteName || 'this player'} to plot dated performance over
          time.
        </p>
      </div>
    );
  }

  const unit = series[0]?.unit || '';
  const lowerBetter = isLowerBetterUnit(unit);
  const firstVal = series[0]?.value ?? 0;
  const latestVal = series[series.length - 1]?.value ?? 0;
  const bestVal =
    series.length > 0
      ? lowerBetter
        ? Math.min(...series.map((s) => s.value))
        : Math.max(...series.map((s) => s.value))
      : 0;
  const delta = Number((latestVal - firstVal).toFixed(2));
  const improved = lowerBetter ? delta < 0 : delta > 0;

  return (
    <div className="bg-white border border-[#D4DDD4] rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-editorial text-xl text-[#14261E]">
            Progress Trend — {athleteName || 'Player'}
          </h3>
          <p className="text-xs text-[#5D6B63]">
            Showing {series.length} logged {series.length === 1 ? 'entry' : 'entries'} for{' '}
            {activeMetric}
            {lowerBetter ? ' (lower time is better)' : ''}.
          </p>
        </div>

        {metrics.length > 1 ? (
          <select
            value={activeMetric}
            onChange={(e) => setSelectedMetric(e.target.value)}
            aria-label="Select logged metric"
            className="px-3 py-1.5 text-xs font-medium bg-[#F5F6F2] border border-[#D4DDD4] rounded-lg"
          >
            {metrics.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {/* Summary metrics strip */}
      <div className="grid grid-cols-3 gap-4 pb-3 border-b border-[#E3EAE3]">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#5D6B63]">Latest</p>
          <p className="font-mono text-lg font-semibold text-[#14261E] tabular-nums">
            {latestVal} <span className="text-xs font-normal text-[#5D6B63]">{unit}</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#5D6B63]">Best Recorded</p>
          <p className="font-mono text-lg font-semibold text-[#1E4D3B] tabular-nums">
            {bestVal} <span className="text-xs font-normal text-[#5D6B63]">{unit}</span>
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#5D6B63]">Net Change</p>
          <p
            className={`font-mono text-lg font-semibold tabular-nums inline-flex items-center gap-1 ${
              delta === 0
                ? 'text-[#4D5C54]'
                : improved
                  ? 'text-[#1E4D3B]'
                  : 'text-[#14532D]'
            }`}
          >
            {delta !== 0 ? (
              delta > 0 ? (
                <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <TrendingDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )
            ) : null}
            {delta > 0 ? `+${delta}` : delta}{' '}
            <span className="text-xs font-normal text-[#5D6B63]">{unit}</span>
          </p>
        </div>
      </div>

      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 10, right: 16, left: -10, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} vertical={false} />
            <XAxis
              dataKey="recordedDate"
              tick={{ fill: PALETTE.tick, fontSize: 11 }}
              axisLine={{ stroke: '#D4DDD4' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: PALETTE.tick, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              domain={['auto', 'auto']}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#F5F6F2',
                borderColor: '#D4DDD4',
                borderRadius: '8px',
                fontSize: '12px',
              }}
              formatter={(value: unknown) => [`${String(value ?? '')} ${unit}`, activeMetric]}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={PALETTE.burntOrange}
              strokeWidth={2.5}
              dot={{ r: 4, fill: PALETTE.burntOrange, stroke: '#FFFFFF', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: PALETTE.terracotta }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
