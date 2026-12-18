import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut, type User } from 'firebase/auth';
import { collection, deleteDoc, doc, initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager, setDoc, type Unsubscribe } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const cloudConfigured = Object.values(config).every(value => typeof value === 'string' && value.length > 0);

export type RemoteSession = {id: string; [key: string]: unknown};
export type RemotePrayer = {id: string; [key: string]: unknown};
export type RemoteMemory = {id: string; [key: string]: unknown};

export function createCloud(onUser: (user: User | null) => void, onError: (error: string) => void) {
  if (!cloudConfigured) return null;
  const app = initializeApp(config);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()}),
    ignoreUndefinedProperties: true,
  });
  const provider = new GoogleAuthProvider();
  onAuthStateChanged(auth, onUser, () => onError('登录状态读取失败，请刷新后重试。'));

  const own = (uid: string) => doc(db, 'users', uid);
  const report = (error: unknown) => onError(error instanceof Error ? error.message : '云端同步失败，请稍后重试。');
  // Do not submit an operation from a previous account during an auth transition.

  return {
    async login() {
      try { await signInWithPopup(auth, provider); }
      catch (error) {
        const code = (error as {code?: string}).code;
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          await signInWithRedirect(auth, provider);
        } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') report(error);
      }
    },
    logout: () => signOut(auth),
    async write(uid: string, change: import('./outbox').Change) {
      if (auth.currentUser?.uid !== uid) throw new Error('登录账号已改变。');
      const ref = doc(collection(own(uid), change.collection), change.id);
      if (change.data === null) await deleteDoc(ref);
      else await setDoc(ref, change.data);
    },
    listen(uid: string, handlers: {
      sessions: (items: RemoteSession[]) => void;
      prayers: (items: RemotePrayer[]) => void;
      favorites: (ids: string[]) => void;
      dailyHomeShelf: (keys: string[] | undefined) => void;
      personalDevotionalSettings: (settings: unknown | undefined) => void;
      memoryItems: (items: RemoteMemory[]) => void;
      memoryReviews: (items: RemoteMemory[]) => void;
      memoryMonthlySelection: (selection: unknown | undefined) => void;
    }): Unsubscribe {
      const stops = [
        onSnapshot(collection(own(uid), 'sessions'), {includeMetadataChanges: true}, snapshot => {
          if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites)
            handlers.sessions(snapshot.docs.map(item => item.data() as RemoteSession));
        }, report),
        onSnapshot(doc(collection(own(uid), 'settings'), 'prayers'), {includeMetadataChanges: true}, snapshot => {
          if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites)
            handlers.prayers((snapshot.data()?.items ?? []) as RemotePrayer[]);
        }, report),
        onSnapshot(doc(collection(own(uid), 'settings'), 'favorites'), {includeMetadataChanges: true}, snapshot => {
          if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites)
            handlers.favorites((snapshot.data()?.ids ?? []) as string[]);
        }, report),
        onSnapshot(doc(collection(own(uid), 'settings'), 'dailyHomeShelf'), {includeMetadataChanges: true}, snapshot => {
          if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites)
            handlers.dailyHomeShelf(snapshot.exists() ? (snapshot.data()?.keys ?? []) as string[] : undefined);
        }, report),
        onSnapshot(doc(collection(own(uid), 'settings'), 'personalDevotionalSettings'), {includeMetadataChanges: true}, snapshot => {
          if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites)
            handlers.personalDevotionalSettings(snapshot.exists() ? snapshot.data() : undefined);
        }, report),
        onSnapshot(collection(own(uid), 'memoryItems'), {includeMetadataChanges: true}, snapshot => {
          if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) handlers.memoryItems(snapshot.docs.map(item => item.data() as RemoteMemory));
        }, report),
        onSnapshot(collection(own(uid), 'memoryReviews'), {includeMetadataChanges: true}, snapshot => {
          if (!snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites) handlers.memoryReviews(snapshot.docs.map(item => item.data() as RemoteMemory));
        }, report),
        onSnapshot(doc(collection(own(uid), 'settings'), 'memoryMonthlySelection'), {includeMetadataChanges:true}, snapshot=>{
          if(!snapshot.metadata.fromCache&&!snapshot.metadata.hasPendingWrites)handlers.memoryMonthlySelection(snapshot.exists()?snapshot.data():undefined);
        },report),
      ];
      return () => stops.forEach(stop => stop());
    },
  };
}
