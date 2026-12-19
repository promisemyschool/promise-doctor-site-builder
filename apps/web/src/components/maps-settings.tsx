'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function MapsSettingsFields({
  mapsEnabled,
  mapsApiKey,
  hasMapsApiKey,
  defaultMapsKeyConfigured,
  onEnabledChange,
  onKeyChange,
}: {
  mapsEnabled: boolean;
  mapsApiKey: string;
  hasMapsApiKey?: boolean;
  defaultMapsKeyConfigured?: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onKeyChange: (key: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs">Show chamber maps</Label>
        <button
          type="button"
          role="switch"
          aria-checked={mapsEnabled}
          aria-label="Show chamber maps"
          onClick={() => onEnabledChange(!mapsEnabled)}
          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition ${
            mapsEnabled ? 'bg-teal-700' : 'bg-slate-300'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 rounded-full bg-white shadow transition ${
              mapsEnabled ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
      <div>
        <Label className="mb-1 block text-xs">Google Maps API key</Label>
        <Input
          type="password"
          autoComplete="off"
          placeholder={
            hasMapsApiKey
              ? 'Saved key is in use'
              : defaultMapsKeyConfigured
                ? 'Leave blank to use the Doctor Pages key'
                : 'Paste a Google Maps API key'
          }
          value={mapsApiKey}
          onChange={(e) => onKeyChange(e.target.value)}
        />
        <p className="mt-1 text-xs text-slate-500">
          {hasMapsApiKey
            ? 'This site uses its own Google Maps key.'
            : defaultMapsKeyConfigured
              ? 'No site key is saved, so maps use the Doctor Pages default key.'
              : 'No site key is saved. Maps still open from the chamber location until a key is added.'}
        </p>
      </div>
    </div>
  );
}
