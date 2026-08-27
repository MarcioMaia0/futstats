import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';

type PushOutboxItem = {
  action_url: string | null;
  attempts: number;
  body: string | null;
  notification_id: string;
  notification_payload: Record<string, unknown>;
  notification_type: string;
  outbox_id: string;
  outbox_payload: Record<string, unknown>;
  recipient_user_id: string;
  title: string;
  tokens: PushToken[];
};

type PushToken = {
  id: string;
  platform: 'ANDROID' | 'IOS' | 'UNKNOWN' | 'WEB';
  provider: 'EXPO';
  token: string;
};

type ExpoPushTicket = {
  details?: {
    error?: string;
  };
  id?: string;
  message?: string;
  status: 'error' | 'ok';
};

const corsHeaders = {
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Origin': '*',
  'Content-Type': 'application/json',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const processorSecret = Deno.env.get('PUSH_PROCESSOR_SECRET');
  if (!processorSecret) {
    return jsonResponse({ error: 'PUSH_PROCESSOR_SECRET is not configured.' }, 500);
  }

  const authorization = request.headers.get('Authorization');
  if (authorization !== `Bearer ${processorSecret}`) {
    return jsonResponse({ error: 'Unauthorized.' }, 401);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Supabase service role environment is not configured.' }, 500);
  }

  const payload = await safeReadJson(request);
  const limit = normalizeLimit(payload.limit);
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const { data, error } = await adminClient.rpc('claim_notification_push_outbox', {
    p_limit: limit,
  });

  if (error) {
    return jsonResponse({ error: error.message }, 500);
  }

  const items = (data ?? []) as PushOutboxItem[];
  const results = [];

  for (const item of items) {
    results.push(await processOutboxItem(adminClient, item));
  }

  return jsonResponse({
    claimed: items.length,
    results,
  });
});

async function processOutboxItem(adminClient: ReturnType<typeof createClient>, item: PushOutboxItem) {
  if (!item.tokens.length) {
    await completeOutbox(adminClient, {
      errorCode: 'NO_ACTIVE_TOKENS',
      errorMessage: 'Recipient has no active push tokens.',
      outboxId: item.outbox_id,
      status: 'SKIPPED',
    });

    return {
      outbox_id: item.outbox_id,
      status: 'SKIPPED',
      tokens: 0,
    };
  }

  const messages = item.tokens.map((pushToken) => ({
    body: item.body ?? undefined,
    data: {
      ...item.outbox_payload,
      action_url: item.action_url,
      notification_id: item.notification_id,
      type: item.notification_type,
    },
    priority: 'high',
    sound: 'default',
    title: item.title,
    to: pushToken.token,
  }));

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      body: JSON.stringify(messages),
      headers: {
        Accept: 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      method: 'POST',
    });
    const responsePayload = (await response.json()) as { data?: ExpoPushTicket[]; errors?: unknown[] };

    if (!response.ok) {
      await completeOutbox(adminClient, {
        errorCode: `EXPO_HTTP_${response.status}`,
        errorMessage: JSON.stringify(responsePayload).slice(0, 500),
        nextAttemptAt: buildNextAttemptAt(item.attempts),
        outboxId: item.outbox_id,
        status: 'FAILED',
      });

      return {
        error_code: `EXPO_HTTP_${response.status}`,
        outbox_id: item.outbox_id,
        status: 'FAILED',
        tokens: item.tokens.length,
      };
    }

    const tickets = responsePayload.data ?? [];
    const invalidTokens = collectInvalidTokens(item.tokens, tickets);
    const providerErrors = tickets.filter((ticket) => ticket.status === 'error' && ticket.details?.error !== 'DeviceNotRegistered');

    if (invalidTokens.length) {
      await adminClient.rpc('disable_push_tokens', {
        p_provider: 'EXPO',
        p_reason: 'DEVICE_NOT_REGISTERED',
        p_tokens: invalidTokens,
      });
    }

    if (providerErrors.length) {
      const firstError = providerErrors[0];
      await completeOutbox(adminClient, {
        errorCode: firstError.details?.error ?? 'EXPO_PUSH_ERROR',
        errorMessage: firstError.message ?? 'Expo returned a push ticket error.',
        nextAttemptAt: buildNextAttemptAt(item.attempts),
        outboxId: item.outbox_id,
        status: 'FAILED',
      });

      return {
        error_code: firstError.details?.error ?? 'EXPO_PUSH_ERROR',
        invalid_tokens: invalidTokens.length,
        outbox_id: item.outbox_id,
        status: 'FAILED',
        tokens: item.tokens.length,
      };
    }

    await completeOutbox(adminClient, {
      errorCode: invalidTokens.length === item.tokens.length ? 'DEVICE_NOT_REGISTERED' : null,
      errorMessage: invalidTokens.length === item.tokens.length ? 'All active tokens were rejected by Expo.' : null,
      outboxId: item.outbox_id,
      status: invalidTokens.length === item.tokens.length ? 'SKIPPED' : 'SENT',
    });

    return {
      invalid_tokens: invalidTokens.length,
      outbox_id: item.outbox_id,
      status: invalidTokens.length === item.tokens.length ? 'SKIPPED' : 'SENT',
      tokens: item.tokens.length,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected Expo push error.';
    await completeOutbox(adminClient, {
      errorCode: 'EXPO_REQUEST_FAILED',
      errorMessage: message,
      nextAttemptAt: buildNextAttemptAt(item.attempts),
      outboxId: item.outbox_id,
      status: 'FAILED',
    });

    return {
      error_code: 'EXPO_REQUEST_FAILED',
      outbox_id: item.outbox_id,
      status: 'FAILED',
      tokens: item.tokens.length,
    };
  }
}

async function completeOutbox(
  adminClient: ReturnType<typeof createClient>,
  payload: {
    errorCode?: string | null;
    errorMessage?: string | null;
    nextAttemptAt?: string | null;
    outboxId: string;
    status: 'FAILED' | 'SENT' | 'SKIPPED';
  },
) {
  const { error } = await adminClient.rpc('complete_notification_push_outbox', {
    p_error_code: payload.errorCode ?? null,
    p_error_message: payload.errorMessage ?? null,
    p_next_attempt_at: payload.nextAttemptAt ?? null,
    p_outbox_id: payload.outboxId,
    p_status: payload.status,
  });

  if (error) {
    throw error;
  }
}

function collectInvalidTokens(tokens: PushToken[], tickets: ExpoPushTicket[]) {
  return tickets
    .map((ticket, index) => (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered' ? tokens[index]?.token : null))
    .filter((token): token is string => Boolean(token));
}

function buildNextAttemptAt(attempts: number) {
  const delayMinutes = Math.min(Math.max(attempts, 1) * 5, 60);
  return new Date(Date.now() + delayMinutes * 60_000).toISOString();
}

async function safeReadJson(request: Request) {
  try {
    return (await request.json()) as { limit?: unknown };
  } catch {
    return {};
  }
}

function normalizeLimit(value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 50;
  }

  return Math.max(1, Math.min(Math.trunc(value), 100));
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    headers: corsHeaders,
    status,
  });
}
