'use client';

import { useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import { listWebsitesClient } from '@/lib/site-api';
import { errorMessage, useFeedback } from '@/components/feedback';
import { Button } from '@/components/ui/button';

/** Upload an image to the doctor's media library (same endpoint the builder uses). */
export function ImageUploadField({
  value,
  onChange,
  label = 'image',
  previewClassName = 'h-24 w-24 rounded-lg object-cover',
}: {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  previewClassName?: string;
}) {
  const feedback = useFeedback();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const websitesQuery = useQuery({ queryKey: ['websites'], queryFn: listWebsitesClient });
  const websiteId = websitesQuery.data?.[0]?.id;

  async function upload(file: File) {
    if (!websiteId) {
      feedback.error('Create your website first, then you can upload images.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      feedback.error('That image is larger than 5 MB. Choose a smaller one.');
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await apiFetch<{ url: string }>(`/websites/${websiteId}/media`, {
        method: 'POST',
        body,
      });
      onChange(res.url);
      feedback.success(`Uploaded ${label}. Remember to save.`);
    } catch (e) {
      feedback.error(`Could not upload ${label}: ${errorMessage(e)}`);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className={previewClassName} />
      ) : (
        <div
          className={`flex items-center justify-center bg-slate-100 text-xs text-slate-400 ${previewClassName}`}
        >
          No {label}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading || websitesQuery.isLoading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? 'Uploading…' : value ? `Replace ${label}` : `Upload ${label}`}
        </Button>
        {value ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange('')}>
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  );
}
