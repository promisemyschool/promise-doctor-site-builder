'use client';

import { isGoogleMapsKey, MAPS_KEY_PROBLEM } from '@doctorsite/template-engine';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function MapsSettingsFields({
  mapsEnabled,
  mapsApiKey,
  hasMapsApiKey,
  defaultMapsKeyConfigured,
  onEnabledChange,
  onKeyChange,
  onRemoveKey,
  removing,
}: {
  mapsEnabled: boolean;
  mapsApiKey: string;
  hasMapsApiKey?: boolean;
  defaultMapsKeyConfigured?: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onKeyChange: (key: string) => void;
  onRemoveKey?: () => void;
  removing?: boolean;
}) {
  const invalid = Boolean(mapsApiKey.trim()) && !isGoogleMapsKey(mapsApiKey);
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
        <Label htmlFor="google-maps-key" className="mb-1 block text-xs">Google Maps API key</Label>
        <Input
          id="google-maps-key"
          name="google-maps-key"
          // Plain text on purpose: a password field gets the saved login autofilled into it.
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          data-1p-ignore
          data-lpignore="true"
          data-bwignore
          aria-invalid={invalid}
          aria-describedby="google-maps-key-help"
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
        <p
          id="google-maps-key-help"
          className={`mt-1 text-xs ${invalid ? 'text-red-700' : 'text-slate-500'}`}
        >
          {invalid
            ? MAPS_KEY_PROBLEM
            : hasMapsApiKey
            ? 'This site uses its own Google Maps key.'
            : defaultMapsKeyConfigured
              ? 'No site key is saved, so maps use the Doctor Pages default key.'
              : 'No site key is saved. Maps still open from the chamber location until a key is added.'}
        </p>
        {hasMapsApiKey && onRemoveKey ? (
          <button
            type="button"
            disabled={removing}
            onClick={onRemoveKey}
            className="mt-1 text-xs font-medium text-red-700 underline disabled:opacity-50"
          >
            Remove saved key
          </button>
        ) : null}
      </div>
    </div>
  );
}
