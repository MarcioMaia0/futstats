import { supabase } from '../../../lib/supabase';

export type TemporaryUploadPurpose = 'TEAM_CREST' | 'USER_AVATAR';
export type TemporaryUploadDomain = 'TEAMS' | 'IDENTITY';

const MEDIA_BUCKET = 'media-assets';
const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

type CreateTemporaryImageUploadParams = {
  byteSize: number;
  dataUrl: string;
  domain: TemporaryUploadDomain;
  metadata?: Record<string, unknown>;
  mimeType: string;
  purpose: TemporaryUploadPurpose;
};

type TemporaryImageUploadResult = {
  // Local preview of the picked image (same bytes as the stored file), so the UI shows it
  // instantly without waiting for the download of the stored copy.
  publicUrl: string;
  storedUrl: string;
  uploadToken: string;
};

// The original file goes to Storage unchanged (no resize or recompression); media_assets keeps
// only its URL. Lists and notifications then carry ~120 bytes per image instead of the whole
// base64 payload.
export async function createTemporaryImageUpload({
  byteSize,
  dataUrl,
  domain,
  metadata,
  mimeType,
  purpose,
}: CreateTemporaryImageUploadParams): Promise<TemporaryImageUploadResult> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  if (!user) {
    throw new Error('AUTH_REQUIRED');
  }

  const normalizedMimeType = mimeType.toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeType.toLowerCase();
  const extension = EXTENSION_BY_MIME[normalizedMimeType];

  if (!extension) {
    throw new Error('MEDIA_UNSUPPORTED_TYPE');
  }

  const storagePath = `${user.id}/${generateUuid()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(storagePath, decodeDataUrl(dataUrl), {
      cacheControl: '31536000',
      contentType: normalizedMimeType,
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const storedUrl = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(storagePath).data.publicUrl;
  const uploadToken = generateUploadToken();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString();

  const { error } = await supabase.from('media_assets').insert({
    owner_user_id: user.id,
    domain,
    purpose,
    storage_bucket: MEDIA_BUCKET,
    storage_path: storagePath,
    public_url: storedUrl,
    mime_type: normalizedMimeType,
    byte_size: byteSize,
    status: 'UPLOADED',
    is_temporary: true,
    upload_token: uploadToken,
    expires_at: expiresAt,
    metadata: metadata ?? {},
  });

  if (error) {
    throw error;
  }

  return {
    publicUrl: dataUrl,
    storedUrl,
    uploadToken,
  };
}

function decodeDataUrl(dataUrl: string): ArrayBuffer {
  const separatorIndex = dataUrl.indexOf(',');

  if (!dataUrl.startsWith('data:') || separatorIndex < 0 || !dataUrl.slice(0, separatorIndex).endsWith(';base64')) {
    throw new Error('MEDIA_INVALID_DATA_URL');
  }

  const binary = atob(dataUrl.slice(separatorIndex + 1));
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return bytes.buffer;
}

function generateUuid() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = (Math.random() * 16) | 0;
    const value = character === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function generateUploadToken() {
  const randomChunk = Math.random().toString(36).slice(2, 10);
  return `temp_${Date.now()}_${randomChunk}`;
}
