import { APP_CONFIG } from '@/config/app';

/**
 * Valida tamanho/tipo e converte uma imagem para WebP com largura máxima de 1200px no navegador.
 */
export async function compressImageToWebP(file: File): Promise<File> {
  if (!APP_CONFIG.upload.allowedMimeTypes.includes(file.type as 'image/jpeg' | 'image/png' | 'image/webp')) {
    throw new Error('Envie apenas imagens JPG, PNG ou WebP.');
  }

  if (file.size > APP_CONFIG.upload.maxBytes) {
    throw new Error('A imagem deve ter no máximo 5 MB.');
  }

  const bitmap = await createImageBitmap(file);
  const maxWidth = APP_CONFIG.upload.maxWidthPx;
  const scale = bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Não foi possível processar a imagem.');
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/webp', APP_CONFIG.upload.webpQuality);
  });

  if (!blob) {
    throw new Error('Falha ao converter imagem para WebP.');
  }

  const baseName = file.name.replace(/\.[^.]+$/, '');
  return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
}
