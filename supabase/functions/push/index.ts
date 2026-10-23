// Sends Web Push notifications to every phone that turned them on (Settings > Notifications).
// Two callers:
//  - an organiser's app, right after posting an announcement: { kind: 'announcement', id }
//  - a once-a-minute cron job (supabase/push-cron.sql): { kind: 'freeze' } with an x-cron-secret header
// Secrets to set (supabase secrets set ...): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET.
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';
import webpush from 'npm:web-push@3.6.7';

const url = Deno.env.get('SUPABASE_URL')!;
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:organisers@example.com',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
);

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

type Payload = { title: string; body: string; url: string; tag: string };

async function sendAll(payload: Payload) {
  const { data: subs, error } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth');
  if (error) throw error;
  const gone: string[] = [];
  let sent = 0;
  // In batches, so a few hundred phones do not mean a few hundred requests at once.
  for (let i = 0; i < subs.length; i += 50) {
    await Promise.all(subs.slice(i, i + 50).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 3600, urgency: 'high' });
        sent += 1;
      } catch (e) {
        // The phone unsubscribed or the browser dropped it: stop sending there.
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) gone.push(s.endpoint);
      }
    }));
  }
  if (gone.length) await admin.from('push_subscriptions').delete().in('endpoint', gone);
  return { sent, removed: gone.length };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const body = await req.json().catch(() => ({}));

  if (body.kind === 'freeze') {
    if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return json({ error: 'forbidden' }, 403);
    const { data: rows } = await admin.from('settings').select('key, value').in('key', ['deadline', 'freeze_push_sent']);
    const get = (k: string) => rows?.find((r) => r.key === k)?.value;
    const ts = get('deadline')?.ts;
    const left = ts ? ts - Date.now() : -1;
    // Once per deadline, in the last ten minutes. Moving the deadline re-arms it.
    if (!ts || left <= 0 || left > 10 * 60 * 1000 || get('freeze_push_sent')?.ts === ts) return json({ skipped: true });
    await admin.from('settings').upsert({ key: 'freeze_push_sent', value: { ts } });
    const mins = Math.max(1, Math.round(left / 60000));
    return json(await sendAll({ title: `Code freeze in ${mins} minute${mins === 1 ? '' : 's'}`, body: 'Submit your final solution now.', url: '/', tag: 'freeze' }));
  }

  if (body.kind === 'announcement') {
    // Check the caller is an organiser, using their own sign-in.
    const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } });
    const { data: role } = await caller.rpc('my_role');
    if (role !== 'Organiser') return json({ error: 'Only organisers can send notifications' }, 403);
    const { data: a } = await admin.from('announcements').select('title, body').eq('id', body.id).maybeSingle();
    if (!a) return json({ error: 'Announcement not found' }, 404);
    return json(await sendAll({ title: a.title, body: String(a.body).slice(0, 180), url: '/', tag: `ann-${body.id}` }));
  }

  return json({ error: 'Unknown kind' }, 400);
});
