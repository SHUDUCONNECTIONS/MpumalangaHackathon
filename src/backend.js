import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const configured = Boolean(url && key);
export const supabase = configured ? createClient(url, key) : null;

// A phone left in a pocket holds a realtime connection open for nothing, and every open connection
// counts against the Supabase plan's limit. Two minutes after the app goes into the background, live
// tables unsubscribe (Supabase closes the socket once no channels remain); they reload on return.
const SLEEP_AFTER_MS = 2 * 60 * 1000;
let awake = true;
let sleepTimer = 0;
const awakeSubs = new Set();
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    clearTimeout(sleepTimer);
    const set = (v) => { if (awake !== v) { awake = v; awakeSubs.forEach((f) => f()); } };
    if (document.visibilityState === 'visible') set(true);
    else sleepTimer = setTimeout(() => set(false), SLEEP_AFTER_MS);
  });
}
export const useAwake = () => useSyncExternalStore((f) => { awakeSubs.add(f); return () => awakeSubs.delete(f); }, () => awake);

// Live table: loads rows once, then applies realtime changes one row at a time.
// Pass `limit` to keep only the newest N rows (e.g. chat history).
// With `live` false the rows load once (and again when the app wakes) but no realtime channel is opened.
export function useTable(table, enabled = true, limit = 0, live = true) {
  const isAwake = useAwake();
  const [rows, setRows] = useState([]);
  const load = useCallback(async () => {
    let q = supabase.from(table).select('*');
    q = limit ? q.order('created_at', { ascending: false }).limit(limit) : q.order('created_at', { ascending: true });
    const { data } = await q;
    if (data) setRows(limit ? data.reverse() : data);
  }, [table, limit]);
  useEffect(() => {
    if (!enabled || !isAwake) return undefined;
    let first = true;
    load();
    if (!live) return undefined;
    const apply = (p) => {
      const row = p.new;
      if (p.eventType === 'DELETE') setRows((r) => r.filter((x) => x.id !== p.old.id));
      else if (p.eventType === 'UPDATE') setRows((r) => r.map((x) => (x.id === row.id ? row : x)));
      else setRows((r) => (r.some((x) => x.id === row.id) ? r : [...r, row].slice(limit ? -limit : 0)));
    };
    const ch = supabase.channel(`rt-${table}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, apply)
      // After a dropped connection comes back, resync anything we missed.
      .subscribe((status) => { if (status === 'SUBSCRIBED') { if (first) first = false; else load(); } });
    return () => { supabase.removeChannel(ch); };
  }, [table, enabled, load, limit, live, isAwake]);
  return [rows, load];
}

// Shared event settings (e.g. the code-freeze deadline).
export function useSetting(name, enabled = true) {
  const isAwake = useAwake();
  const [value, setValue] = useState(null);
  useEffect(() => {
    if (!enabled || !isAwake) return undefined;
    const load = async () => {
      const { data } = await supabase.from('settings').select('value').eq('key', name).maybeSingle();
      setValue(data ? data.value : null);
    };
    load();
    const ch = supabase.channel(`rt-setting-${name}`)
      // Only this key: otherwise every setting change reloads every setting on every phone.
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings', filter: `key=eq.${name}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [name, enabled, isAwake]);
  const save = async (v) => {
    setValue(v);
    const { error } = await supabase.from('settings').upsert({ key: name, value: v });
    if (error) console.error(error);
  };
  return [value, save];
}

export function useAuth() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const refresh = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return null;
    const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
    setProfile(data);
    return data;
  }, []);
  useEffect(() => { refresh().finally(() => setReady(true)); }, [refresh]);
  // Applicants wait on the status screen: pick up the organisers' decision as soon as it is made.
  const id = profile?.id;
  const waiting = Boolean(profile) && profile.status !== 'approved';
  useEffect(() => {
    if (!waiting) return undefined;
    const ch = supabase.channel(`rt-me-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${id}` }, (p) => setProfile(p.new))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id, waiting]);
  const join = async ({ name, team, role, code, teamCode, age, email, phone, organisation, skills, motivation, password }) => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
    }
    // Gives each applicant a real login, so an accepted hacker can open the Hub from any device.
    // Done first: a taken email should stop the application before anything is saved.
    if (role === 'Hackers') {
      const link = async (attrs) => {
        const { error } = await supabase.auth.updateUser(attrs);
        if (!error || error.code === 'same_password') return; // same_password: retrying after a later step failed
        throw new Error(/already|registered/i.test(error.message) ? 'That email has already applied. Use Sign in instead.' : error.message);
      };
      await link({ email: email.trim() });
      await link({ password });
    }
    const { data, error } = await supabase.rpc('join_hackathon', {
      p_name: name, p_team: team, p_role: role, p_code: code || '', p_team_code: teamCode || '',
      p_email: email || '', p_phone: phone || '', p_organisation: organisation || '', p_skills: skills || '', p_motivation: motivation || '',
      p_age: role === 'Hackers' ? Number(age) : null,
    });
    if (error) throw error;
    setProfile(data);
  };
  // Accepted hackers land in the Hub from here; anyone still waiting sees their application status (see App.jsx).
  const signIn = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(/invalid/i.test(error.message) ? 'That email and password do not match.' : error.message);
    // A login without a profile means the application was never finished (e.g. a wrong team code).
    // Stay signed in, so applying from here reuses this email and password.
    if (!(await refresh())) throw new Error('You have not applied yet, or your application did not go through. Tap "Back to sign-up" to apply with this email.');
  };
  const emailLink = async (email) => {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: window.location.origin } });
    if (error) throw error;
  };
  const logout = async () => { await supabase.auth.signOut(); setProfile(null); };
  return { ready, profile, join, logout, signIn, emailLink, refresh };
}

export function useOnline() {
  const [on, setOn] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const up = () => setOn(true);
    const down = () => setOn(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);
  return on;
}

// ---------- push notifications ----------
// Needs VITE_VAPID_PUBLIC_KEY and the "push" Edge Function (see supabase/functions/push).
// The service worker only runs in production builds, so push is off in `npm run dev`.
const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY;
export const pushConfigured = Boolean(VAPID);
export const pushSupported = () => Boolean(VAPID) && import.meta.env.PROD && typeof window !== 'undefined'
  && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const fromB64 = (s) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function pushState() {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ? 'on' : 'off';
}
export async function enablePush() {
  if ((await Notification.requestPermission()) !== 'granted') return 'blocked';
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64(VAPID) }));
  const { endpoint, keys } = sub.toJSON();
  const { error } = await supabase.rpc('save_push', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth });
  if (error) throw error;
  return 'on';
}
export async function disablePush() {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return 'off';
  await supabase.rpc('drop_push', { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
  return 'off';
}
// Organisers: send an announcement to every subscribed phone. Fails quietly if the function is not deployed.
export async function pushAnnouncement(id) {
  if (!VAPID) return;
  const { error } = await supabase.functions.invoke('push', { body: { kind: 'announcement', id } });
  if (error) console.warn('push not sent', error);
}
