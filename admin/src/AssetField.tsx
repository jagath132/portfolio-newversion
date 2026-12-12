import { useState } from 'react';

const fieldStyle = 'w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20';

async function prepareImage(file: File) {
  if (file.size > 12_000_000) throw new Error('Choose an image smaller than 12 MB.');
  const image = await createImageBitmap(file).catch(() => { throw new Error('Choose a readable PNG, JPEG, or WebP image.'); });
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser could not prepare the image.');
    for (const size of [1200, 840, 540]) {
      const scale = Math.min(1, size / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const file = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', .83));
      if (file?.type === 'image/webp' && file.size <= 415_000) return file;
    }
  } finally {
    image.close();
  }
  throw new Error('This image could not be reduced to 415 KB. Select a smaller image.');
}

export function AssetField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('');
  const [failed, setFailed] = useState(false);

  async function upload(file: File) {
    setUploading(true);
    setFailed(false);
    setStatus('Uploading image…');
    try {
      const image = await prepareImage(file);
      const bytes = new Uint8Array(await image.arrayBuffer());
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 8192) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
      }
      const response = await fetch('/api/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: btoa(binary) }),
        signal: AbortSignal.timeout(15_000),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || typeof result?.url !== 'string') {
        throw new Error(typeof result?.error === 'string' ? result.error : 'Image upload failed.');
      }
      onChange(result.url);
      setStatus('Image uploaded. Save changes to publish it.');
    } catch (error) {
      setFailed(true);
      setStatus(error instanceof Error ? error.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="min-w-0 space-y-2">
      <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
        <span>{label}</span>
        <input className={fieldStyle} type="text" value={value} maxLength={2048} readOnly={uploading}
          onChange={event => onChange(event.target.value)} placeholder="https://… or /images/…" />
      </label>
      <label className={`inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus-within:ring-2 focus-within:ring-indigo-500 ${uploading ? 'opacity-60' : 'cursor-pointer hover:border-indigo-600'}`}>
        <span>{uploading ? 'Uploading…' : 'Upload image'}</span>
        <input className="sr-only" aria-label={`Upload ${label.toLowerCase()}`} type="file"
          accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={event => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            if (file) void upload(file);
          }} />
      </label>
      {status && <p role={failed ? 'alert' : 'status'} className={failed ? 'text-xs text-rose-700' : 'text-xs text-slate-600'}>{status}</p>}
    </div>
  );
}
