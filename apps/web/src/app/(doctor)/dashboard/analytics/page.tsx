'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { listWebsitesClient } from '@/lib/site-api';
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
    queryKey: ['analytics-report', websiteId],
    enabled: !!websiteId,
    queryFn: () =>
      apiFetch<AnalyticsReport>(`/websites/${websiteId}/analytics/report?days=28`),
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
    },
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

      <Card>
        <CardHeader>
          <CardTitle>Google Analytics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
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
              Keys are encrypted before they are stored. The service account
              needs Viewer access on the GA4 property.
            </p>
          </div>
          {saveMutation.isError ? (
            <p className="text-sm text-red-700">{saveMutation.error.message}</p>
          ) : null}
          {saveMutation.isSuccess ? (
            <p className="text-sm text-teal-800">Analytics settings saved.</p>
          ) : null}
          <Button
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? 'Saving…' : 'Save analytics'}
          </Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Site visitors</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-slate-900">
            {report?.firstParty.totals.visitors ?? '—'}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Page views</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-slate-900">
            {report?.firstParty.totals.pageViews ?? '—'}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Google users</CardTitle>
          </CardHeader>
          <CardContent className="text-3xl font-semibold text-slate-900">
            {report?.google.totals?.users ?? '—'}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Last {report?.rangeDays ?? 28} days</CardTitle>
        </CardHeader>
        <CardContent>
          {reportQuery.isError ? (
            <p className="text-sm text-red-700">Could not load the report.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b text-slate-500">
                    <th className="py-2">Date</th>
                    <th>Site views</th>
                    <th>GA users</th>
                    <th>GA page views</th>
                  </tr>
                </thead>
                <tbody>
                  {(report?.firstParty.days || []).map((day) => {
                    const googleDay = report?.google.days?.find(
                      (item) => item.date === day.date,
                    );
                    return (
                      <tr key={day.date} className="border-b border-slate-100">
                        <td className="py-2">{day.date}</td>
                        <td>{day.pageViews}</td>
                        <td>{googleDay?.users ?? '—'}</td>
                        <td>{googleDay?.pageViews ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!report?.firstParty.days.length ? (
                <p className="text-sm text-slate-500">
                  Site visits appear here after the published website is opened.
                </p>
              ) : null}
              {report?.google.error ? (
                <p className="mt-3 text-sm text-amber-700">{report.google.error}</p>
              ) : null}
              {!report?.google.available && !report?.google.error ? (
                <p className="mt-3 text-sm text-slate-500">
                  Add a property ID and service account to load Google Analytics
                  reports.
                </p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
