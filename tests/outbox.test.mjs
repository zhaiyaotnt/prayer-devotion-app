import test from 'node:test';
import assert from 'node:assert/strict';
import { editTransaction, enqueue, flush } from '../src/outbox.ts';

const original = { collection: 'sessions', id: 'a', data: { text: 'first' } };

// Only model the store operations used by outbox.ts. Reads return snapshots;
// request success runs before the transaction's completion event.
function accountDb() {
  const rows = new Map();
  function read(value) {
    const request = { result: structuredClone(value) };
    queueMicrotask(() => request.onsuccess());
    return request;
  }
  const store = {
    put: job => rows.set(job.key, structuredClone(job)),
    getAll: () => read([...rows.values()]),
    get: key => read(rows.get(key)),
    delete: key => rows.delete(key),
  };
  return {
    objectStoreNames: { contains: name => ['sessions', 'outbox'].includes(name) },
    transaction(names) {
      const scope = [names].flat();
      const tx = {
        objectStoreNames: { contains: name => scope.includes(name) },
        objectStore(name) {
          assert.equal(name, 'outbox');
          assert.ok(scope.includes(name));
          return store;
        },
      };
      setImmediate(() => tx.oncomplete?.());
      return tx;
    },
  };
}

function queue(db, change) {
  enqueue(editTransaction(db, change.collection), change);
}

test('访客编辑不打开 outbox，也不写入待发送记录', () => {
  const guest = {
    objectStoreNames: { contains: name => name === 'sessions' },
    transaction(names, mode) {
      assert.deepEqual(names, ['sessions']);
      assert.equal(mode, 'readwrite');
      return {
        objectStoreNames: { contains: name => names.includes(name) },
        objectStore: () => assert.fail('guest enqueue must not access a store'),
      };
    },
  };
  queue(guest, original);
});

test('发送失败后，下次 flush 重试同一版本，成功后不再发送', async () => {
  const db = accountDb();
  queue(db, original);
  const attempts = [];
  const offline = new Error('offline');
  await assert.rejects(flush(db, async job => {
    attempts.push(job);
    throw offline;
  }), offline);
  assert.equal(attempts.length, 1);
  assert.deepEqual(attempts[0].data, original.data);

  await flush(db, async job => attempts.push(job));
  assert.deepEqual(attempts, [attempts[0], attempts[0]]);
  await flush(db, () => assert.fail('acknowledged job was sent again'));
});

test('旧发送确认不会删除同一记录的较新编辑', async () => {
  const db = accountDb();
  const edited = { ...original, data: { text: 'second' } };
  queue(db, original);
  const sent = [];
  await flush(db, async job => {
    sent.push(job);
    queue(db, edited); // Same key, after the snapshot but before acknowledgement.
  });
  await flush(db, async job => sent.push(job));

  assert.deepEqual(sent.map(job => job.data), [original.data, edited.data]);
  assert.equal(sent[0].key, sent[1].key);
  assert.notEqual(sent[0].revision, sent[1].revision);
  await flush(db, () => assert.fail('latest edit should now be acknowledged'));
});
