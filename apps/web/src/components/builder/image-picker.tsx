'use client';

import { createContext, useContext, useState } from 'react';
import { Button } from '@/components/ui/button';

type MediaImage = { id: string; url: string; alt?: string | null };

export const ImageLibraryContext = createContext<{
  images: MediaImage[];
  upload: (file: File) => Promise<string>;
  uploading: boolean;
} | null>(null);

export function ImagePicker({ value, onChange }: {
  value: string;
  onChange: (url: string) => void;
}) {
  const library = useContext(ImageLibraryContext);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');

  if (!library) return null;

  async function upload(file?: File) {
    if (!file || !library || library.uploading) return;
    setError('');
    try {
      const url = await library.upload(file);
      onChange(url);
      setOpen(false);
    } catch {
      setError('Could not upload the image. Please try again.');
    }
  }

  return (
    <div className="space-y-2">
      {value && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="h-24 w-full rounded-lg object-cover" />
      )}
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? 'Close library' : 'Choose image'}
        </Button>
        {value && <Button type="button" variant="outline" size="sm" onClick={() => onChange('')}>Remove</Button>}
      </div>
      {open && (
        <div
          className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void upload(event.dataTransfer.files[0]);
          }}
        >
          {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
          <label className="block text-xs font-medium text-slate-600">
            Upload or drop an image
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={library.uploading}
              className="mt-2 block w-full text-xs"
              onChange={(event) => {
                void upload(event.target.files?.[0]);
                event.currentTarget.value = '';
              }} />
          </label>
          {library.images.length ? (
            <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto">
              {library.images.map((image) => (
                <button key={image.id} type="button" aria-label={image.alt || 'Select library image'}
                  aria-pressed={value === image.url}
                  className={`rounded-lg border-2 ${value === image.url ? 'border-teal-600' : 'border-transparent'}`}
                  onClick={() => { onChange(image.url); setOpen(false); }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={image.url} alt={image.alt || ''} className="h-16 w-full rounded-md object-cover" />
                </button>
              ))}
            </div>
          ) : <p className="text-xs text-slate-500">Your image library is empty.</p>}
        </div>
      )}
    </div>
  );
}
