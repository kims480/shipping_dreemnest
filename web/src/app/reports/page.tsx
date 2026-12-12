'use client';

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import type { AnalyticsDashboard } from "@/lib/types";
import { STAGE_LABELS } from "@/lib/types";
import type { EFlowStageName } from "@/lib/types";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/cn";
import { ExportButton } from "@/components/ui/io-buttons";
import { exportCsv } from "@/lib/csv";
import { useLocale } from "@/lib/locale";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmtHours(h: number | null, locale: string = 'en'): string {
  if (h === null) return '—';
  const [min, hr] = locale === 'ar' ? [' د', ' س'] : locale === 'ur' ? [' منٹ', ' گھنٹے'] : ['m', 'h'];
  if (h < 1) return `${Math.round(h * 60)}${min}`;
  return `${h.toFixed(1)}${hr}`;
}

function Spinner() {
  const { t } = useLocale();
  return <p className="py-12 text-center text-sm text-foreground/40">{t('label.loading')}</p>;
}

// ─── Mini bar chart (CSS-only) ────────────────────────────────────────────────

function BarChart({
  data,
  valueKey,
  labelKey,
  color = 'bg-brand-purple',
}: {
  data: Record<string, unknown>[];
  valueKey: string;
  labelKey: string;
  color?: string;
}) {
  const max = Math.max(...data.map((d) => Number(d[valueKey]) || 0), 1);
  return (
    <div className="space-y-1.5">
      {data.map((d, i) => {
        const val = Number(d[valueKey]) || 0;
        const pct = Math.round((val / max) * 100);
        return (
          <div key={i} className="flex items-center gap-3">
            <span className="w-32 shrink-0 truncate text-xs text-foreground/60 text-end">
              {String(d[labelKey])}
            </span>
            <div className="flex-1 h-5 bg-surface-muted rounded-full overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-all', color)}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="w-10 shrink-0 text-xs font-semibold text-foreground/70 text-end">
              {val}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Volume trend (14-day sparkline) ─────────────────────────────────────────

function VolumeTrend({ trend }: { trend: AnalyticsDashboard['volumeTrend'] }) {
  const { tx } = useLocale();
  const max = Math.max(...trend.map((d) => d.count), 1);
  return (
    <div className="flex items-end gap-1 h-24">
      {trend.map((d) => (
        <div key={d.date} className="flex-1 flex flex-col items-center gap-0.5 group relative">
          <div className="absolute bottom-7 hidden group-hover:block bg-foreground text-white text-xs rounded px-1.5 py-0.5 whitespace-nowrap z-10">
            {d.date.slice(5)}: {tx(`${d.count} WOs, ${d.delivered} del.`, `${d.count} طلب، ${d.delivered} مُسلّم`, `${d.count} آرڈرز، ${d.delivered} ڈیلیور`)}
          </div>
          <div
            className="w-full rounded-t-sm bg-brand-purple/30 transition-all"
            style={{ height: `${Math.max(4, Math.round((d.count / max) * 72))}px` }}
          />
          {d.breached > 0 && (
            <div
              className="w-full rounded-t-sm bg-status-breached/60 -mt-1"
              style={{ height: `${Math.max(2, Math.round((d.breached / max) * 72))}px` }}
            />
          )}
          <span className="text-[9px] text-foreground/30 rotate-45 origin-left">
            {d.date.slice(8)}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const { t, tx, v, locale } = useLocale();
  const ar = locale !== 'en';
  const [data, setData] = useState<AnalyticsDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.getAnalyticsDashboard());
    } catch (e) {
      setError(e instanceof Error ? e.message : tx('Failed to load', 'تعذّر التحميل'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const ov = data?.overview;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('reports.title')}</h1>
          <p className="mt-1 text-sm text-foreground/60">
            {t('reports.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data && (
            <>
              <ExportButton
                label={tx('Export zones', 'تصدير المناطق')}
                onExport={() => {
                  exportCsv(`zone-performance-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['zoneName', 'woCount', 'slaBreachCount', 'slaBreachRate', 'avgCompletionHours'],
                    data.zonePerformance.map((z) => [z.zoneName, z.woCount, z.slaBreachCount, z.slaBreachRate, z.avgCompletionHours ?? '']));
                }}
              />
              <ExportButton
                label={tx('Export trend', 'تصدير الاتجاه')}
                onExport={() => {
                  exportCsv(`volume-trend-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['date', 'count', 'delivered', 'breached'],
                    data.volumeTrend.map((d) => [d.date, d.count, d.delivered, d.breached]));
                }}
              />
            </>
          )}
          <button
            onClick={load}
            className="text-xs text-foreground/40 hover:text-foreground transition-colors"
          >
            {t('reports.refresh')}
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-xl bg-status-breached/10 px-4 py-3 text-sm text-status-breached">
          {error}
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : !data ? null : (
        <div className="space-y-6">
          {/* ── Overview KPIs ─────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {[
              { label: t('reports.totalWos'), value: ov!.total, color: 'text-brand-purple' },
              { label: t('reports.slaCompliance'), value: `${ov!.slaComplianceRate}%`, color: ov!.slaComplianceRate >= 90 ? 'text-status-on-track' : 'text-status-breached' },
              { label: t('reports.avgCompletion'), value: fmtHours(ov!.avgCompletionHours, locale), color: 'text-foreground' },
              { label: t('reports.deliveredToday'), value: ov!.deliveredToday, color: 'text-status-on-track' },
              { label: t('reports.thisWeek'), value: ov!.deliveredThisWeek, color: 'text-brand-purple' },
              { label: t('reports.openProblems'), value: (data.problemAnalytics.byStatus['open'] ?? 0) + (data.problemAnalytics.byStatus['in_review'] ?? 0) + (data.problemAnalytics.byStatus['escalated'] ?? 0), color: 'text-status-at-risk' },
            ].map(({ label, value, color }) => (
              <Card key={label} className="text-center">
                <p className="text-xs text-foreground/50 font-medium uppercase tracking-wide mb-1">{label}</p>
                <p className={cn('text-2xl font-bold', color)}>{value}</p>
              </Card>
            ))}
          </div>

          {/* ── Status breakdown + Volume trend ───────────────────────────── */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>{t('reports.statusBreakdown')}</CardTitle></CardHeader>
              <BarChart
                data={Object.entries(ov!.byStatus).map(([k, n]) => ({ label: ar ? v(k) : k.replace('_', ' '), count: n }))}
                labelKey="label"
                valueKey="count"
              />
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>{t('reports.volumeTrend')}</CardTitle>
                <span className="text-xs text-foreground/40">{t('reports.volumeHint')}</span>
              </CardHeader>
              <VolumeTrend trend={data.volumeTrend} />
            </Card>
          </div>

          {/* ── Zone performance ───────────────────────────────────────────── */}
          <Card>
            <CardHeader><CardTitle>{t('reports.zonePerf')}</CardTitle></CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-start text-xs text-foreground/50 uppercase tracking-wide">
                    <th className="pb-3 pe-6 font-medium">{t('reports.zone')}</th>
                    <th className="pb-3 pe-6 font-medium">{t('reports.wos')}</th>
                    <th className="pb-3 pe-6 font-medium">{t('reports.slaBreaches')}</th>
                    <th className="pb-3 pe-6 font-medium">{t('reports.breachRate')}</th>
                    <th className="pb-3 font-medium">{t('reports.avgCompl')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.zonePerformance.map((z) => (
                    <tr key={z.zoneId} className="hover:bg-surface-muted/40">
                      <td className="py-3 pe-6 font-semibold">{v(z.zoneName)}</td>
                      <td className="py-3 pe-6">{z.woCount}</td>
                      <td className="py-3 pe-6">
                        <span className={cn(z.slaBreachCount > 0 ? 'text-status-breached font-semibold' : 'text-foreground/50')}>
                          {z.slaBreachCount}
                        </span>
                      </td>
                      <td className="py-3 pe-6">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-surface-muted rounded-full overflow-hidden">
                            <div
                              className={cn('h-full rounded-full', z.slaBreachRate > 20 ? 'bg-status-breached' : z.slaBreachRate > 10 ? 'bg-status-at-risk' : 'bg-status-on-track')}
                              style={{ width: `${z.slaBreachRate}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold">{z.slaBreachRate}%</span>
                        </div>
                      </td>
                      <td className="py-3">{fmtHours(z.avgCompletionHours, locale)}</td>
                    </tr>
                  ))}
                  {data.zonePerformance.length === 0 && (
                    <tr><td colSpan={5} className="py-6 text-center text-sm text-foreground/40">{t('reports.noZone')}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* ── Stage cycle times ──────────────────────────────────────────── */}
          <Card>
            <CardHeader><CardTitle>{t('reports.stageCycle')}</CardTitle></CardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-start text-xs text-foreground/50 uppercase tracking-wide">
                    <th className="pb-3 pe-6 font-medium">{t('reports.stage')}</th>
                    <th className="pb-3 pe-6 font-medium">{t('reports.samples')}</th>
                    <th className="pb-3 font-medium">{t('reports.avgTime')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.stageCycleTimes.map((s) => (
                    <tr key={s.stage} className="hover:bg-surface-muted/40">
                      <td className="py-3 pe-6 font-medium">
                        {v(STAGE_LABELS[s.stage as EFlowStageName] ?? s.stage)}
                      </td>
                      <td className="py-3 pe-6 text-foreground/60">{s.count}</td>
                      <td className="py-3">
                        <span className={cn('font-semibold', s.avgHours !== null && s.avgHours > 12 ? 'text-status-at-risk' : 'text-foreground')}>
                          {fmtHours(s.avgHours, locale)}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {data.stageCycleTimes.length === 0 && (
                    <tr><td colSpan={3} className="py-6 text-center text-sm text-foreground/40">{t('reports.noStage')}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          {/* ── Problem analytics ──────────────────────────────────────────── */}
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t('reports.problemsByStatus')}</CardTitle>
                <span className="text-xs text-foreground/40">{t('reports.avgResolution')}: {fmtHours(data.problemAnalytics.avgResolutionHours, locale)}</span>
              </CardHeader>
              <BarChart
                data={Object.entries(data.problemAnalytics.byStatus).map(([k, n]) => ({ label: ar ? v(k) : k.replace('_', ' '), count: n }))}
                labelKey="label"
                valueKey="count"
                color="bg-status-at-risk"
              />
            </Card>
            <Card>
              <CardHeader><CardTitle>{t('reports.problemsBySource')}</CardTitle></CardHeader>
              <BarChart
                data={Object.entries(data.problemAnalytics.bySource).map(([k, n]) => ({ label: ar ? v(k) : k.replace(/_/g, ' '), count: n }))}
                labelKey="label"
                valueKey="count"
                color="bg-status-breached/70"
              />
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
