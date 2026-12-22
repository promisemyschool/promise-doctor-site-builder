'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { clearTokens } from '@/lib/auth-storage';
import { listWebsitesClient } from '@/lib/site-api';
import { errorMessage, useFeedback } from '@/components/feedback';
import {
  ExportCard,
  LanguageCard,
  PhoneCard,
  SessionsCard,
  StaffCard,
  TwoStepCard,
} from '@/components/settings/account-security';
import { useMe } from '@/lib/use-me';
import { isGoogleMapsKey } from '@doctorsite/template-engine';
import { MapsSettingsFields } from '@/components/maps-settings';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type WebsiteSettings = {
  mapsEnabled?: boolean;
  hasMapsApiKey?: boolean;
  defaultMapsKeyConfigured?: boolean;
};

function passwordProblem(pw: string): string | null {
  if (pw.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Z]/.test(pw)) return 'Include an uppercase letter.';
  if (!/[a-z]/.test(pw)) return 'Include a lowercase letter.';
  if (!/\d/.test(pw)) return 'Include a number.';
  return null;
}

export default function SettingsPage() {
  const { isStaff } = useMe();
  if (isStaff) {
    // Assistants manage only their own sign-in.
    return (
      <div className="space-y-6">
        <OwnerSettings staffOnly />
        <LanguageCard />
        <TwoStepCard />
        <PhoneCard />
        <SessionsCard />
      </div>
    );
  }
  return <OwnerSettings />;
}

function OwnerSettings({ staffOnly = false }: { staffOnly?: boolean }) {
  const qc = useQueryClient();
  const feedback = useFeedback();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [mapsEnabled, setMapsEnabled] = useState(true);
  const [mapsApiKey, setMapsApiKey] = useState('');

  const websitesQuery = useQuery({ queryKey: ['websites'], queryFn: listWebsitesClient });
  const websiteId = websitesQuery.data?.[0]?.id;
  const settingsQuery = useQuery({
    queryKey: ['website-settings', websiteId],
    enabled: !!websiteId,
    queryFn: () => apiFetch<WebsiteSettings>(`/websites/${websiteId}/settings`),
  });

  useEffect(() => {
    if (settingsQuery.data) setMapsEnabled(settingsQuery.data.mapsEnabled !== false);
  }, [settingsQuery.data]);

  const passwordMutation = useMutation({
    mutationFn: () =>
      apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      }),
    onSuccess: () => {
      // The API signs out every session, so go back to sign in.
      clearTokens();
      window.location.assign('/login');
    },
    onError: (e) => feedback.error(`Could not change password: ${errorMessage(e)}`),
  });

  const mapsMutation = useMutation({
    mutationFn: (removeKey: boolean) =>
      apiFetch(`/websites/${websiteId}/settings`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...(removeKey
            ? { mapsApiKey: '' }
            : {
                mapsEnabled,
                ...(mapsApiKey.trim() ? { mapsApiKey: mapsApiKey.trim() } : {}),
              }),
        }),
      }),
    onSuccess: (_, removeKey) => {
      setMapsApiKey('');
      qc.invalidateQueries({ queryKey: ['website-settings', websiteId] });
      feedback.success(removeKey ? 'Maps key removed.' : 'Map settings saved.');
    },
    onError: (e) => feedback.error(`Could not save map settings: ${errorMessage(e)}`),
  });

  const pwProblem = next ? passwordProblem(next) : null;
  const mismatch = confirmPw && confirmPw !== next;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Settings
        </h2>
        <p className="mt-1 text-sm text-slate-600">Account security and website options.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label className="mb-1 block">Current password</Label>
              <Input
                type="password"
                autoComplete="current-password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
              />
            </div>
            <div>
              <Label className="mb-1 block">New password</Label>
              <Input
                type="password"
                autoComplete="new-password"
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
              {pwProblem ? (
                <p className="mt-1 text-xs text-red-600">{pwProblem}</p>
              ) : (
                <p className="mt-1 text-xs text-slate-500">
                  At least 8 characters with upper case, lower case and a number.
                </p>
              )}
            </div>
            <div>
              <Label className="mb-1 block">Confirm new password</Label>
              <Input
                type="password"
                autoComplete="new-password"
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
              />
              {mismatch ? (
                <p className="mt-1 text-xs text-red-600">The passwords do not match.</p>
              ) : null}
            </div>
            <p className="text-xs text-slate-500">
              For safety you are signed out on all devices after changing your password. Forgot
              it? Use “Forgot password” on the sign-in page.
            </p>
            <Button
              disabled={
                !current || !next || !!pwProblem || next !== confirmPw || passwordMutation.isPending
              }
              onClick={() => passwordMutation.mutate()}
            >
              {passwordMutation.isPending ? 'Changing…' : 'Change password'}
            </Button>
          </CardContent>
        </Card>

        {staffOnly ? null : (
          <>
            <LanguageCard />
            <TwoStepCard />
            <PhoneCard />
            <SessionsCard />
            <StaffCard />
            <ExportCard />
          </>
        )}

        {staffOnly ? null : (
          <>
        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-slate-600">
            <p>When a patient requests an appointment on your website, we send:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>an SMS to your registered mobile number</li>
              <li>an email to your account email address (if you have one)</li>
            </ul>
            <p>
              Patients get an SMS (and an email if they gave one) when you accept, reject or
              reschedule. Turning these on or off per channel is not available yet.
            </p>
            <Link href="/dashboard/appointments" className={buttonClass('outline', 'sm', 'mt-1')}>
                Review requests
              </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Google Maps</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {websiteId ? (
              <>
                <MapsSettingsFields
                  mapsEnabled={settingsQuery.data ? mapsEnabled : true}
                  mapsApiKey={mapsApiKey}
                  hasMapsApiKey={settingsQuery.data?.hasMapsApiKey}
                  defaultMapsKeyConfigured={settingsQuery.data?.defaultMapsKeyConfigured}
                  onEnabledChange={setMapsEnabled}
                  onKeyChange={setMapsApiKey}
                  onRemoveKey={() => mapsMutation.mutate(true)}
                  removing={mapsMutation.isPending}
                />
                <Button
                  variant="outline"
                  disabled={
                    !settingsQuery.data ||
                    mapsMutation.isPending ||
                    (!!mapsApiKey.trim() && !isGoogleMapsKey(mapsApiKey))
                  }
                  onClick={() => mapsMutation.mutate(false)}
                >
                  {mapsMutation.isPending ? 'Saving…' : 'Save map settings'}
                </Button>
              </>
            ) : (
              <p className="text-sm text-slate-600">Create your website to change map options.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Website and analytics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>Claim a subdomain, verify a custom domain, or connect Google Analytics.</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/website/domains" className={buttonClass('outline', 'md')}>Domains</Link>
              <Link href="/dashboard/analytics" className={buttonClass('outline', 'md')}>Analytics setup</Link>
              <Link href="/dashboard/profile" className={buttonClass('outline', 'md')}>Edit profile</Link>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Delete account</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600">
            To close your account and remove your website and data, contact Doctor Pages
            support. Accounts can’t be deleted from this page.
          </CardContent>
        </Card>
          </>
        )}
      </div>
    </div>
  );
}
