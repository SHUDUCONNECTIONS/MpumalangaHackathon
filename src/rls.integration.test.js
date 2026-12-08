// Checks the database rules (row level security) against a real Supabase project.
// Skipped unless these are set:
//   SUPABASE_TEST_URL, SUPABASE_TEST_ANON_KEY, SUPABASE_TEST_SERVICE_KEY
// It creates throwaway users and teams and deletes them afterwards, and briefly moves the code-freeze
// deadline. Point it at a TEST project with all the SQL files run, never at the live event project.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const { SUPABASE_TEST_URL: URL, SUPABASE_TEST_ANON_KEY: ANON, SUPABASE_TEST_SERVICE_KEY: SERVICE } = process.env;
const run = URL && ANON && SERVICE ? describe : describe.skip;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

run('database rules', () => {
  const admin = URL ? createClient(URL, SERVICE, opts) : null;
  const tag = Math.random().toString(36).slice(2, 8);
  const teamA = `rls-a-${tag}`;
  const teamB = `rls-b-${tag}`;
  const made = [];
  let a; let b; let pending;

  async function hacker(team, approve = true) {
    const c = createClient(URL, ANON, opts);
    const { data, error } = await c.auth.signInAnonymously();
    if (error) throw error;
    made.push(data.user.id);
    const joined = await c.rpc('join_hackathon', {
      p_name: `Test ${team}`, p_team: team, p_role: 'Hackers', p_code: '', p_team_code: 'secret-1',
      p_email: 'test@example.com', p_phone: '', p_organisation: 'Test', p_skills: '', p_motivation: 'Testing the rules', p_age: 21,
    });
    if (joined.error) throw joined.error;
    if (approve) await admin.from('profiles').update({ status: 'approved' }).eq('id', data.user.id);
    return c;
  }

  beforeAll(async () => {
    a = await hacker(teamA);
    b = await hacker(teamB);
    pending = await hacker(`rls-p-${tag}`, false);
  }, 30000);

  afterAll(async () => {
    await admin.from('messages').delete().like('channel', `team:rls-%-${tag}`);
    await admin.from('submissions').delete().like('team', `rls-%-${tag}`);
    for (const id of made) await admin.auth.admin.deleteUser(id);
    await admin.from('teams').delete().like('name', `rls-%-${tag}`);
  }, 30000);

  it('keeps team chat inside the team', async () => {
    expect((await a.from('messages').insert({ channel: `team:${teamA}`, text: 'hello team' })).error).toBeNull();
    expect((await a.from('messages').select('id').eq('channel', `team:${teamA}`)).data).toHaveLength(1);
    expect((await b.from('messages').select('id').eq('channel', `team:${teamA}`)).data).toHaveLength(0);
    expect((await b.from('messages').insert({ channel: `team:${teamA}`, text: 'let me in' })).error).not.toBeNull();
  });

  it('keeps pending applicants out until approved', async () => {
    expect((await pending.from('messages').insert({ channel: 'general', text: 'hi' })).error).not.toBeNull();
    expect((await pending.from('announcements').select('id')).data).toHaveLength(0);
    expect((await pending.from('team_posts').select('id')).data).toHaveLength(0);
  });

  it('lets only organisers post announcements and only judges score', async () => {
    expect((await a.from('announcements').insert({ title: 'fake', body: 'fake' })).error).not.toBeNull();
    expect((await a.from('scores').insert({ submission_id: 1, impact: 10, innovation: 10, technical: 10, pitch: 10 })).error).not.toBeNull();
    expect((await a.from('settings').upsert({ key: 'deadline', value: { ts: 0 } })).error).not.toBeNull();
  });

  it('stops accepting hackers once every place is taken', async () => {
    const before = (await admin.from('settings').select('value').eq('key', 'max_hackers').maybeSingle()).data;
    const { count } = await admin.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'Hackers').eq('status', 'approved');
    await hacker(`rls-c-${tag}`, false);
    const accept = () => admin.from('profiles').update({ status: 'approved' }).eq('id', made[made.length - 1]);
    try {
      await admin.from('settings').upsert({ key: 'max_hackers', value: { n: count } });
      expect((await accept()).error?.message).toMatch(/places are taken/);
      await admin.from('settings').upsert({ key: 'max_hackers', value: { n: count + 1 } });
      expect((await accept()).error).toBeNull();
    } finally {
      await admin.from('settings').upsert({ key: 'max_hackers', value: before?.value ?? { n: 100 } });
    }
  });

  it('needs the right code to move team', async () => {
    expect((await b.rpc('switch_team', { p_team: teamA, p_team_code: 'wrong-code' })).error).not.toBeNull();
  });

  it('locks submissions after code freeze', async () => {
    const before = (await admin.from('settings').select('value').eq('key', 'deadline').maybeSingle()).data;
    try {
      await admin.from('settings').upsert({ key: 'deadline', value: { ts: Date.now() - 60000 } });
      const sub = { title: 'Late', category: '1', descr: 'Too late', demo: '', repo: '' };
      expect((await a.from('submissions').upsert(sub, { onConflict: 'team' })).error).not.toBeNull();
      expect((await a.rpc('switch_team', { p_team: teamB, p_team_code: 'secret-1' })).error).not.toBeNull();
    } finally {
      if (before) await admin.from('settings').upsert({ key: 'deadline', value: before.value });
      else await admin.from('settings').delete().eq('key', 'deadline');
    }
  });
});
