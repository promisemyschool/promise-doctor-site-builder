'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { listWebsitesClient } from '@/lib/site-api';
import { formatDate } from '@/lib/format';
import { errorMessage, useFeedback } from '@/components/feedback';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, ErrorState, LoadingBlock } from '@/components/empty-state';

type AnalyticsConfig = {
  measurementId: string;
  propertyId: string;
  hasServiceAccount: boolean;
  trackingEnabled: boolean;
  reportsEnabled: boolean;
};

type AnalyticsReport = {
  rangeDays: number;
  firstParty: {
    totals: { visitors: number; pageViews: number; appointmentRequests: number };
    sources?: Record<string, number>;
    days: Array<{
      date: string;
      visitors: number;
      pageViews: number;
      appointmentRequests: number;
    }>;
  };
  google: {
    available: boolean;
    error?: string;
    totals?: { users: number; sessions: number; pageViews: number };
    days?: Array<{
      date: string;
      users: number;
      sessions: number;
      pageViews: number;
    }>;
  };
};

export default function AnalyticsPage() {
  const qc = useQueryClient();
  const feedback = useFeedback();
  const [days, setDays] = useState(28);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [measurementId, setMeasurementId] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [serviceAccountJson, setServiceAccountJson] = useState('');

  const websitesQuery = useQuery({
    queryKey: ['websites'],
    queryFn: listWebsitesClient,
  });
  const websiteId = websitesQuery.data?.[0]?.id;

  const configQuery = useQuery({
    queryKey: ['analytics-config', websiteId],
    enabled: !!websiteId,
    queryFn: () =>
      apiFetch<AnalyticsConfig>(`/websites/${websiteId}/analytics/config`),
  });

  const reportQuery = useQuery({
    queryKey: ['analytics-report', websiteId, days],
    enabled: !!websiteId,
    queryFn: () =>
      apiFetch<AnalyticsReport>(`/websites/${websiteId}/analytics/report?days=${days}`),
  });

  useEffect(() => {
    if (!configQuery.data) return;
    setMeasurementId(configQuery.data.measurementId || '');
    setPropertyId(configQuery.data.propertyId || '');
  }, [configQuery.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/websites/${websiteId}/analytics/config`, {
        method: 'PATCH',
        body: JSON.stringify({
          measurementId,
          propertyId,
          ...(serviceAccountJson.trim()
            ? { serviceAccountJson: serviceAccountJson.trim() }
            : {}),
        }),
      }),
    onSuccess: () => {
      setServiceAccountJson('');
      qc.invalidateQueries({ queryKey: ['analytics-config', websiteId] });
      qc.invalidateQueries({ queryKey: ['analytics-report', websiteId] });
      feedback.success('Analytics settings saved.');
    },
    onError: (e) => feedback.error(`Could not save analytics: ${errorMessage(e)}`),
  });

  if (websitesQuery.isLoading || configQuery.isLoading) {
    return <LoadingBlock rows={4} />;
  }

  if (!websiteId) {
    return (
      <EmptyState
        title="No website yet"
        description="Create a website before configuring analytics."
      />
    );
  }

  if (configQuery.isError) {
    return <ErrorState message="Could not load analytics settings." />;
  }

  const report = reportQuery.data;
  const series = fillDays(report?.firstParty.days ?? [], days);
  const noVisits =
    !!report && report.firstParty.totals.pageViews === 0 && report.firstParty.totals.visitors === 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Analytics
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Configure Google Analytics and review traffic for your published site.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 self-start rounded-lg bg-slate-100 p-1 w-fit">
        {[7, 28, 90].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDays(d)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${
              days === d ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {d} days
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatTile title="Site visitors" value={report?.firstParty.totals.visitors} empty={noVisits} />
        <StatTile title="Page views" value={report?.firstParty.totals.pageViews} empty={noVisits} />
        <StatTile
          title="Google users"
          value={report?.google.totals?.users}
          empty={!report?.google.available}
          emptyText="Not connected"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Where visitors came from</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          {Object.entries(report?.firstParty.sources ?? {}).length ? (
            Object.entries(report?.firstParty.sources ?? {})
              .sort((a, b) => b[1] - a[1])
              .map(([name, count]) => (
                <p key={name} className="flex justify-between">
                  <span>{name}</span>
                  <span className="font-medium">{count}</span>
                </p>
              ))
          ) : (
            <p className="text-slate-500">No visits recorded yet.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daily page views, last {days} days</CardTitle>
        </CardHeader>
        <CardContent>
          {reportQuery.isError ? (
            <p className="text-sm text-red-700">Could not load the report.</p>
          ) : reportQuery.isLoading ? (
            <div className="h-48 animate-pulse rounded-lg bg-slate-100" />
          ) : noVisits ? (
            <p className="text-sm text-slate-600">
              No visits yet. Visits appear after people open your published site.
            </p>
          ) : (
            <>
              <LineChart points={series} />
              {report?.google.error ? (
                <p className="mt-3 text-sm text-amber-700">{report.google.error}</p>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <button
            type="button"
            className="flex w-full items-center justify-between text-left"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((v) => !v)}
          >
            <CardTitle>Advanced: connect Google Analytics</CardTitle>
            <span className="text-sm text-teal-700">{showAdvanced ? 'Hide' : 'Show'}</span>
          </button>
        </CardHeader>
        {showAdvanced ? (
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600">
              Optional. Your own visit counts above work without this. Connect Google Analytics only
              if you already use it.
            </p>
            <div>
              <Label className="mb-1 block">Measurement ID</Label>
              <Input
                placeholder="G-XXXXXXXX"
                value={measurementId}
                onChange={(e) => setMeasurementId(e.target.value)}
              />
            </div>
            <div>
              <Label className="mb-1 block">GA4 property ID</Label>
              <Input
                placeholder="123456789"
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
              />
            </div>
            <div>
              <Label className="mb-1 block">Service account JSON</Label>
              <Textarea
                rows={6}
                placeholder={
                  configQuery.data?.hasServiceAccount
                    ? 'A service account is stored. Paste a new JSON key to replace it.'
                    : 'Paste the Google service account JSON used for reports.'
                }
                value={serviceAccountJson}
                onChange={(e) => setServiceAccountJson(e.target.value)}
              />
              <p className="mt-1 text-xs text-slate-500">
                Keys are encrypted before they are stored. The service account needs Viewer access
                on the GA4 property.
              </p>
            </div>
            <Button disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
              {saveMutation.isPending ? 'Saving…' : 'Save analytics'}
            </Button>
          </CardContent>
        ) : null}
      </Card>
    </div>
  );
}

function StatTile({
  title,
  value,
  empty,
  emptyText = 'No visits yet',
}: {
  title: string;
  value?: number;
  empty?: boolean;
  emptyText?: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {value === undefined ? (
          <p className="text-3xl font-semibold text-slate-300">…</p>
        ) : empty ? (
          <p className="text-sm text-slate-500">{emptyText}</p>
        ) : (
          <p className="text-3xl font-semibold text-slate-900">{value.toLocaleString('en-US')}</p>
        )}
      </CardContent>
    </Card>
  );
}

/** One point per calendar day, zero where the API returned nothing. */
function fillDays(
  rows: Array<{ date: string; pageViews: number }>,
  span: number,
): Array<{ date: string; value: number }> {
  const byDate = new Map(rows.map((r) => [String(r.date).slice(0, 10), r.pageViews]));
  const out: Array<{ date: string; value: number }> = [];
  const end = new Date();
  for (let i = span - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    out.push({ date: key, value: byDate.get(key) ?? 0 });
  }
  return out;
}

function LineChart({ points }: { points: Array<{ date: string; value: number }> }) {
  const W = 640;
  const H = 180;
  const pad = { l: 36, r: 8, t: 8, b: 22 };
  const max = Math.max(1, ...points.map((p) => p.value));
  const x = (i: number) => pad.l + (i / Math.max(1, points.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const ticks = [0, Math.round(max / 2), max];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-48 w-full" role="img" aria-label="Daily page views">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e2e8f0" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#64748b">
            {t}
          </text>
        </g>
      ))}
      <path d={path} fill="none" stroke="#0f766e" strokeWidth="2" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={p.date} cx={x(i)} cy={y(p.value)} r="6" fill="transparent">
          <title>{`${formatDate(p.date)}: ${p.value} view${p.value === 1 ? '' : 's'}`}</title>
        </circle>
      ))}
      <text x={pad.l} y={H - 4} fontSize="10" fill="#64748b">
        {formatDate(points[0]?.date)}
      </text>
      <text x={W - pad.r} y={H - 4} textAnchor="end" fontSize="10" fill="#64748b">
        {formatDate(points[points.length - 1]?.date)}
      </text>
    </svg>
  );
}
