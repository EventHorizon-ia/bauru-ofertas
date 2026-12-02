'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Loader2, Upload, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { compressImageToWebP } from '@/lib/image-compress';

interface ImageUploadFieldProps {
  bucket: 'establishments' | 'products' | 'offers';
  label: string;
  value: string;
  onChange: (url: string) => void;
}

export function ImageUploadField({ bucket, label, value, onChange }: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMsg(null);
    setUploading(true);

    try {
      const webpFile = await compressImageToWebP(file);
      const supabase = createClient();
      const filePath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, webpFile, { contentType: 'image/webp', upsert: false });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
      onChange(data.publicUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-700">{label}</label>
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <div className="relative h-16 w-16 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <Image src={value} alt="Prévia" fill sizes="64px" className="object-cover" />
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Remover imagem"
              className="absolute right-0.5 top-0.5 rounded-full bg-slate-900/75 p-0.5 text-white"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : null}

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? 'Convertendo WebP...' : 'Enviar imagem (WebP)'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            disabled={uploading}
            className="hidden"
          />
        </label>

        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ou cole a URL da imagem..."
          className="min-w-[200px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-brand-600"
        />
      </div>
      {errorMsg ? <p className="text-xs font-semibold text-red-600">{errorMsg}</p> : null}
    </div>
  );
}
