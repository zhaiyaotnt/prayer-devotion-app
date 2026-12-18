// Only account databases have this store. Append/replace the pending operation in
// the SAME transaction as the user's edit, so a reload cannot split the two.
export type Change = {collection: 'sessions'|'settings'|'memoryItems'|'memoryReviews'; id: string; data: Record<string, unknown>|null};
export type Pending = Change & {key: string; revision: string};
export const keyFor = (collection: string, id: string) => `${collection}/${id}`;
export function editTransaction(db: IDBDatabase, ...stores: string[]) {
  return db.transaction(db.objectStoreNames.contains('outbox') ? [...stores, 'outbox'] : stores, 'readwrite');
}
export function enqueue(tx: IDBTransaction, change: Change) {
  if (tx.objectStoreNames.contains('outbox')) tx.objectStore('outbox').put({
    ...change, key: keyFor(change.collection, change.id), revision: crypto.randomUUID(),
  });
}
export function transactionComplete(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
export function result<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function flush(db: IDBDatabase, send: (job: Pending) => Promise<void>) {
  const jobs: Pending[] = await result(db.transaction('outbox').objectStore('outbox').getAll());
  for (const job of jobs) {
    await send(job);
    const tx = db.transaction('outbox', 'readwrite');
    const store = tx.objectStore('outbox');
    const req = store.get(job.key);
    req.onsuccess = () => { if (req.result?.revision === job.revision) store.delete(job.key); };
    await transactionComplete(tx);
  }
}
