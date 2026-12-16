// Run from the project root with disposable emulators (no login or import/export):
// firebase emulators:exec --project demo-prayer-check --only auth,firestore 'node scripts/check-cloud.mjs'
import assert from 'node:assert/strict';

// Deliberately ignore environment/project credentials. Never follow redirects.
const project = 'demo-prayer-check';
const auth = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const docs = `http://127.0.0.1:8080/v1/projects/${project}/databases/(default)/documents`;

async function request(label, url, method, token, body, expected = 200, errorCode) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch(url, {method, headers, body: JSON.stringify(body), redirect: 'error', signal: AbortSignal.timeout(10000)});
  } catch (err) {
    throw new Error(`${label}: ${new URL(url).origin} unavailable (${err.cause?.code ?? err.name})`);
  }
  const result = await response.json();
  assert.equal(response.status, expected, `${label}: expected ${expected}, got ${response.status} (${result.error?.status ?? 'no error code'})`);
  if (errorCode) assert.equal(result.error?.status, errorCode, label);
  return result;
}

async function newAccount() {
  // Anonymous sign-up creates a distinct authenticated UID; guest requests below have no token.
  const {localId, idToken} = await request('Auth sign-up', `${auth}/accounts:signUp?key=emulator-only`, 'POST', null, {returnSecureToken: true});
  assert.ok(localId && idToken, 'Auth emulator did not issue an identity');
  return {uid: localId, token: idToken};
}

async function check() {
  const owner = await newAccount();
  const other = await newAccount();
  assert.notEqual(owner.uid, other.uid);
  const str = stringValue => ({stringValue});
  const fixtures = [
    ['sessions/check', {id: str('check'), title: str('fixture')}],
    ['settings/prayers', {items: {arrayValue: {values: [{mapValue: {fields: {id: str('check')}}}]}}}],
    ['settings/favorites', {ids: {arrayValue: {values: [str('check')]}}}],
  ];
  for (const [path, fields] of fixtures) {
    const url = `${docs}/users/${encodeURIComponent(owner.uid)}/${path}`;
    const save = {fields};
    const actors = [['guest', null], ['other UID', other.token]];
    const deny = (actor, token, method, body) => request(`${path} ${actor} ${method}`, url, method, token, body, 403, 'PERMISSION_DENIED');
    for (const [actor, token] of actors) await deny(actor, token, 'PATCH', save); // create
    await request(`${path} owner save`, url, 'PATCH', owner.token, save);
    const saved = await request(`${path} owner read`, url, 'GET', owner.token);
    assert.deepEqual(saved.fields, fields, `${path} round-trip`);
    for (const [actor, token] of actors) {
      await deny(actor, token, 'GET');
      await deny(actor, token, 'PATCH', save); // update
      await deny(actor, token, 'DELETE');
    }
    await request(`${path} owner delete`, url, 'DELETE', owner.token);
    await request(`${path} confirm deleted`, url, 'GET', owner.token, undefined, 404, 'NOT_FOUND');
    console.log(`PASS ${path}: owner save/read/delete; guest and other UID denied`);
  }
}

check().catch(error => { console.error(`FAIL: ${error.message}`); process.exitCode = 1; });
