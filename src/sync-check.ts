import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import { collection, doc, getDocsFromServer, getDocFromServer, getFirestore } from 'firebase/firestore';

const app = initializeApp({apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID, appId: import.meta.env.VITE_FIREBASE_APP_ID});
const auth = getAuth(app), db = getFirestore(app), provider = new GoogleAuthProvider();
const button = document.querySelector<HTMLButtonElement>('#account')!;
const status = document.querySelector('#status')!, records = document.querySelector<HTMLElement>('#records')!;
function show(id: string, label: string, items: {title?: unknown}[]) {
  const summary = document.querySelector('#'+id)!;
  summary.textContent = `${label}：${items.length}`;
  summary.nextElementSibling!.replaceChildren(...items.map(item => { const li = document.createElement('li'); li.textContent = typeof item.title === 'string' && item.title || '未命名'; return li; }));
}
onAuthStateChanged(auth, async user => {
  records.hidden = true;
  records.querySelectorAll('ul').forEach(list => list.replaceChildren());
  button.disabled = false;
  button.textContent = user ? '退出登录' : 'Google 登录';
  status.textContent = user ? '正在从 Firestore 读取…' : '尚未登录';
  if (!user) return;
  try {
    const [sessions, prayers] = await Promise.all([getDocsFromServer(collection(db,'users',user.uid,'sessions')),getDocFromServer(doc(db,'users',user.uid,'settings','prayers'))]);
    if (auth.currentUser !== user) return;
    show('sessions','灵修记录',sessions.docs.map(d => d.data()));
    show('prayers','祷告事项',prayers.data()?.items ?? []);
    records.hidden = false;
    status.textContent = '已从服务器读取。点开可查看标题。';
  } catch { if (auth.currentUser === user) status.textContent = '未能从服务器读取，请检查网络和账号后刷新。'; }
});
button.onclick = async () => {
  try { if (auth.currentUser) await signOut(auth); else await signInWithPopup(auth,provider); }
  catch (e) { if ((e as {code?:string}).code === 'auth/popup-blocked') { try { await signInWithRedirect(auth,provider); return; } catch {} } status.textContent = '登录操作未完成，请重试。'; }
};
