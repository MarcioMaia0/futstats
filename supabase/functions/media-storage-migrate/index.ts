// Converte media_assets gravados como data URI (base64) em arquivos do bucket media-assets.
//
// Disparada pelo trigger trg_media_assets_enqueue_storage_migration (pg_net) e, uma vez, para
// migrar o legado. Nao recebe dados do chamador alem de um limite: so processa registros que
// ainda estao como data URI, entao chama-la a mais nao causa efeito alem de adiantar a fila.
// Por isso roda com verify_jwt = false (o pg_net nao tem JWT); o trabalho usa a service role.
//
// O arquivo enviado e exatamente o que estava no data URI (mesmos bytes, sem recompressao).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

const BUCKET = 'media-assets';
const MAX_LIMIT = 25;
const EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

type PendingMedia = {
  id: string;
  owner_user_id: string | null;
  public_url: string;
};

Deno.serve(async (request) => {
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Service role is not configured.' }, 500);
  }

  let limit = 10;
  try {
    const body = await request.json();
    if (typeof body?.limit === 'number' && Number.isFinite(body.limit)) {
      limit = Math.max(1, Math.min(Math.trunc(body.limit), MAX_LIMIT));
    }
  } catch {
    // corpo vazio: usa o limite padrao
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: pending, error: pendingError } = await admin
    .from('media_assets')
    .select('id, owner_user_id, public_url')
    .like('public_url', 'data:%')
    .order('created_at', { ascending: true })
    .limit(limit);

  if (pendingError) {
    return jsonResponse({ error: pendingError.message }, 500);
  }

  const results: Array<Record<string, unknown>> = [];

  for (const media of (pending ?? []) as PendingMedia[]) {
    try {
      const parsed = parseDataUrl(media.public_url);
      const extension = EXTENSION_BY_MIME[parsed.mimeType];
      if (!extension) {
        results.push({ id: media.id, skipped: `unsupported mime ${parsed.mimeType}` });
        continue;
      }

      const contentType = parsed.mimeType === 'image/jpg' ? 'image/jpeg' : parsed.mimeType;
      const path = `${media.owner_user_id ?? 'system'}/${media.id}.${extension}`;
      const { error: uploadError } = await admin.storage.from(BUCKET).upload(path, parsed.bytes, {
        cacheControl: '31536000',
        contentType,
        upsert: true,
      });
      if (uploadError) {
        throw uploadError;
      }

      const publicUrl = admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      const { data: completed, error: completeError } = await admin.rpc('media_storage_complete_migration', {
        p_bucket: BUCKET,
        p_media_id: media.id,
        p_path: path,
        p_public_url: publicUrl,
      });
      if (completeError) {
        throw completeError;
      }

      results.push({ id: media.id, bytes: parsed.bytes.byteLength, result: completed });
    } catch (error) {
      results.push({ id: media.id, error: error instanceof Error ? error.message : String(error) });
    }
  }

  return jsonResponse({ processed: results.length, results });
});

function parseDataUrl(value: string) {
  const match = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(value);
  if (!match || !match[2]) {
    throw new Error('not a base64 data URL');
  }

  const binary = atob(match[3]);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return { bytes, mimeType: match[1].toLowerCase() };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
    status,
  });
}
