'use client';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import { SiteRenderer, type SiteRenderModel } from '@doctorsite/template-engine';

export function SitePreview({
  model,
  selectedSectionId,
  onSectionSelect,
  width,
}: {
  model: SiteRenderModel;
  selectedSectionId: string | null;
  onSectionSelect: (id: string) => void;
  width: string;
}) {
  const [previewBody, setPreviewBody] = useState<HTMLElement | null>(null);

  return (
    <>
    <iframe
      title="Website draft preview"
      className="mx-auto block h-full min-h-[420px] max-w-full rounded-xl border border-slate-200 bg-white shadow-sm"
      style={{ width }}
      srcDoc={'<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"></body></html>'}
      onLoad={(event) => {
        const document = event.currentTarget.contentDocument;
        if (!document) return;
        document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => node.remove());
        window.document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
          document.head.appendChild(node.cloneNode(true));
        });
        setPreviewBody(document.body);
      }}
    />
      {previewBody && createPortal(
        <SiteRenderer model={model} selectedSectionId={selectedSectionId} onSectionSelect={onSectionSelect} />,
        previewBody,
      )}
    </>
  );
}
