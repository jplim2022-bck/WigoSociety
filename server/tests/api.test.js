import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { setSupabaseClientForTesting } from '../src/config/supabase.js';
import { seedInitialData } from '../src/utils/seed.js';
import { createApp } from '../src/app.js';

// Lightweight in-memory Supabase query mock for offline unit/integration testing
function createMockSupabase() {
  const tables = {
    counters: [{ id: 'member_control_number', seq: 0 }],
    members: [],
    emergency_contacts: [],
    admins: [],
    events: [],
    announcements: [],
  };

  function makeBuilder(tableName) {
    let op = 'select';
    let payload = null;
    let filters = [];
    let orExpr = null;
    let orderCols = [];
    let limitNum = null;
    let countOnly = false;

    const applyFilters = (rows) => {
      return rows.filter((row) => {
        for (const f of filters) {
          if (f.type === 'eq' && row[f.col] !== f.val) return false;
          if (f.type === 'in' && !f.vals.includes(row[f.col])) return false;
        }
        if (orExpr) {
          const parts = orExpr.split(',');
          const matched = parts.some((part) => {
            const m = part.match(/^([^.]+)\.ilike\.%(.*)%$/);
            if (!m) return false;
            return String(row[m[1]] || '').toLowerCase().includes(m[2].toLowerCase());
          });
          if (!matched) return false;
        }
        return true;
      });
    };

    const execute = async () => {
      const store = tables[tableName];
      if (op === 'insert') {
        const items = Array.isArray(payload) ? payload : [payload];
        const inserted = items.map((item) => ({
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...item,
        }));
        store.push(...inserted);
        return { data: inserted, error: null };
      }
      if (op === 'upsert') {
        const item = payload;
        const idx = store.findIndex(
          (r) =>
            (item.member_id && r.member_id === item.member_id) ||
            (item.control_number && r.control_number === item.control_number)
        );
        if (idx >= 0) {
          store[idx] = { ...store[idx], ...item };
          return { data: [store[idx]], error: null };
        }
        const created = { id: crypto.randomUUID(), ...item };
        store.push(created);
        return { data: [created], error: null };
      }
      if (op === 'update') {
        const matched = applyFilters(store);
        matched.forEach((r) => Object.assign(r, payload));
        return { data: matched, error: null };
      }
      if (op === 'delete') {
        const matched = applyFilters(store);
        const ids = new Set(matched.map((r) => r.id));
        tables[tableName] = store.filter((r) => !ids.has(r.id));
        return { data: matched, error: null };
      }

      let res = applyFilters(store).map((r) => {
        if (tableName === 'emergency_contacts') {
          const m = tables.members.find((mem) => mem.id === r.member_id) || null;
          return { ...r, member: m };
        }
        return { ...r };
      });

      for (const ord of [...orderCols].reverse()) {
        res.sort((a, b) => {
          if (a[ord.col] < b[ord.col]) return ord.ascending ? -1 : 1;
          if (a[ord.col] > b[ord.col]) return ord.ascending ? 1 : -1;
          return 0;
        });
      }
      if (limitNum !== null) res = res.slice(0, limitNum);
      if (countOnly) return { count: res.length, data: null, error: null };
      return { data: res, count: res.length, error: null };
    };

    const builder = {
      select(_cols, opts) {
        if (opts?.head) countOnly = true;
        return builder;
      },
      insert(data) {
        op = 'insert';
        payload = data;
        return builder;
      },
      upsert(data) {
        op = 'upsert';
        payload = data;
        return builder;
      },
      update(data) {
        op = 'update';
        payload = data;
        return builder;
      },
      delete() {
        op = 'delete';
        return builder;
      },
      eq(col, val) {
        filters.push({ type: 'eq', col, val });
        return builder;
      },
      in(col, vals) {
        filters.push({ type: 'in', col, vals });
        return builder;
      },
      or(expr) {
        orExpr = expr;
        return builder;
      },
      order(col, { ascending = true } = {}) {
        orderCols.push({ col, ascending });
        return builder;
      },
      limit(n) {
        limitNum = n;
        return builder;
      },
      async single() {
        const { data, error } = await execute();
        return { data: data?.[0] || null, error };
      },
      async maybeSingle() {
        const { data, error } = await execute();
        return { data: data?.[0] || null, error };
      },
      then(resolve, reject) {
        return execute().then(resolve, reject);
      },
    };
    return builder;
  }

  return {
    from: (tableName) => makeBuilder(tableName),
    rpc: async (fnName, args) => {
      if (fnName === 'generate_next_control_number') {
        tables.counters[0].seq += 1;
        return { data: `WS-${String(tables.counters[0].seq).padStart(4, '0')}`, error: null };
      }
      if (fnName === 'sync_control_number_counter') {
        tables.counters[0].seq = Math.max(tables.counters[0].seq, args.min_seq);
        return { data: null, error: null };
      }
      return { data: null, error: { message: 'Unknown RPC' } };
    },
  };
}

let server;
let baseUrl;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test.before(async () => {
  process.env.NODE_ENV = 'test';
  setSupabaseClientForTesting(createMockSupabase());
  await seedInitialData();
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Public QR verification hides sensitive info and validates status', async () => {
  const activeRes = await api('/api/public/verify/WS-0001');
  assert.equal(activeRes.status, 200);
  assert.equal(activeRes.data.valid, true);
  assert.equal(activeRes.data.member.controlNumber, 'WS-0001');
  assert.equal(activeRes.data.member.fullName, 'Juan Dela Cruz');
  assert.equal(activeRes.data.member.homeAddress, undefined);
  assert.equal(activeRes.data.member.phone, undefined);

  const deactivatedRes = await api('/api/public/verify/WS-0006');
  assert.equal(deactivatedRes.status, 200);
  assert.equal(deactivatedRes.data.valid, false);
  assert.equal(deactivatedRes.data.member.status, 'DEACTIVATED');
});

test('RBAC prevents members from viewing emergency records and officers from admin accounts', async () => {
  const memberLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'juan.delacruz@wigosociety.ph', password: 'WigoMember2026!' },
  });
  assert.equal(memberLogin.status, 200);
  const memberToken = memberLogin.data.token;

  const forbiddenEmergency = await api('/api/emergency', { token: memberToken });
  assert.equal(forbiddenEmergency.status, 403);

  const officerLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'officer@wigosociety.ph', password: 'WigoOfficer2026!' },
  });
  assert.equal(officerLogin.status, 200);
  const officerToken = officerLogin.data.token;

  const allowedEmergency = await api('/api/emergency', { token: officerToken });
  assert.equal(allowedEmergency.status, 200);
  assert.ok(allowedEmergency.data.records.length >= 6);

  const forbiddenAccounts = await api('/api/admin/accounts', { token: officerToken });
  assert.equal(forbiddenAccounts.status, 403);
});

test('Control numbers auto-increment and are never reused after deletion', async () => {
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'superadmin@wigosociety.ph', password: 'WigoAdmin2026!' },
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.token;

  const create1 = await api('/api/admin/members', {
    method: 'POST',
    token: adminToken,
    body: {
      fullName: 'Test Driver One',
      email: 'driver1@wigosociety.ph',
      phone: '+63 917 000 0001',
      homeAddress: '1 Test St, Manila',
      vehicle: { variant: '1.0 G CVT', year: 2024, color: 'White', plateNumber: 'TST 1001' },
    },
  });
  assert.equal(create1.status, 201);
  assert.equal(create1.data.member.controlNumber, 'WS-0007');

  const delRes = await api(`/api/admin/members/${create1.data.member._id}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(delRes.status, 200);

  const create2 = await api('/api/admin/members', {
    method: 'POST',
    token: adminToken,
    body: {
      fullName: 'Test Driver Two',
      email: 'driver2@wigosociety.ph',
      phone: '+63 917 000 0002',
      homeAddress: '2 Test St, Manila',
      vehicle: { variant: '1.0 E MT', year: 2023, color: 'Black', plateNumber: 'TST 1002' },
    },
  });
  assert.equal(create2.status, 201);
  assert.equal(create2.data.member.controlNumber, 'WS-0008');
});

test('Registration enforces Philippine Data Privacy Act consent', async () => {
  const noConsent = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: 'No Consent User',
      email: 'noconsent@wigosociety.ph',
      password: 'Password123!',
      phone: '+63 917 111 2222',
      homeAddress: 'Quezon City',
      vehicle: { variant: '1.0 G CVT', year: 2024, color: 'Red', plateNumber: 'ABC 1234' },
      emergency: {
        contactPerson: 'Jane Doe',
        relationship: 'Spouse',
        contactNumber: '+63 917 333 4444',
      },
      dpaConsent: false,
    },
  });
  assert.equal(noConsent.status, 400);
});
