import test from 'node:test';
import assert from 'node:assert/strict';
import { watchUpdates } from '../src/pwa-update.ts';

const tick = () => new Promise(resolve => setImmediate(resolve));
function fixture(controller) {
  const workers = new EventTarget(), page = new EventTarget(), win = new EventTarget();
  const state = {checks:0, reloads:0, safe:true, offline:false};
  page.visibilityState = 'visible';
  workers.controller = controller;
  workers.register = async () => ({update: async () => { state.checks++; if (state.offline) throw Error('offline'); }});
  win.location = {reload: () => state.reloads++};
  win.setTimeout = fn => { state.retry = fn; return 1; };
  watchUpdates(workers, page, win, () => state.safe);
  return {state, page, win, claim() { workers.controller = {}; workers.dispatchEvent(new Event('controllerchange')); }};
}

test('first claim stays put; a replacement reloads only once after editing ends', async () => {
  const {state, claim} = fixture(null);
  await tick(); claim(); assert.equal(state.reloads, 0);
  state.safe = false; claim(); assert.equal(state.reloads, 0);
  state.safe = true; state.retry(); claim(); assert.equal(state.reloads, 1);
});

test('checks on open, resume and reconnect; hidden pages wait to apply', async () => {
  const {state, page, win, claim} = fixture({});
  await tick(); assert.equal(state.checks, 1);
  state.offline = true; page.dispatchEvent(new Event('visibilitychange')); await tick();
  state.offline = false; win.dispatchEvent(new Event('online')); await tick();
  assert.equal(state.checks, 3); assert.equal(state.reloads, 0);
  page.visibilityState = 'hidden'; claim(); assert.equal(state.reloads, 0);
  page.visibilityState = 'visible'; page.dispatchEvent(new Event('visibilitychange'));
  assert.equal(state.reloads, 1);
});
