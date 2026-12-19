'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-2xl text-slate-900">
          Settings
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Account and website configuration shortcuts.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Website domains</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>Claim a subdomain or verify a custom domain.</p>
            <Link href="/dashboard/website/domains">
              <Button variant="outline">Open domains</Button>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Analytics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>Configure Google Analytics and review site reports.</p>
            <Link href="/dashboard/analytics">
              <Button variant="outline">Open analytics</Button>
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-600">
            <p>Update professional details shown on your site.</p>
            <Link href="/dashboard/profile">
              <Button variant="outline">Edit profile</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
