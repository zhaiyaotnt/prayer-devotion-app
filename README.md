# 静室 · 读经与祷告

Chinese-first, local-first devotional PWA MVP.

## Optional cloud account (in development)

The guest mode continues to use the original `jing-shi-local` IndexedDB database. A signed-in Google user gets a separate device database named for their Firebase UID, plus copies of sessions, prayer items, and favorites in Cloud Firestore under `users/{uid}`. Cloud Security Rules restrict client access to that UID. The account's local copy supports offline use; queued Firestore writes are sent when connectivity returns. Operators with GCP project access can read cloud records. Guest records are never uploaded automatically; the signed-in Settings page offers an explicit import.

The Firebase project is `devotional-517204`. Copy `.env.example` to `.env.local` and provide the Firebase Web App config, then run the normal build script. `.env.local` is ignored. `firebase.json` and `firestore.rules` describe Hosting and the per-user database rules. Do not deploy the new build until Auth, rules, and a two-device login test pass. Moving from the GitHub Pages origin to Firebase Hosting creates a new browser storage origin; export the existing JSON backup on the old site and import it on the new site when the user provides it.

## Run locally

An Apple silicon Node 26 installation is available at `~/.local/opt/node-v26.13.1-darwin-arm64`. The Codex shell may not include it in `PATH`; prepend it before using npm:

```sh
export PATH="$HOME/.local/opt/node-v26.13.1-darwin-arm64/bin:$PATH"
type -a node npm
node -p 'process.arch'
```

The architecture command should print `arm64`, and `node`/`npm` should resolve to that directory. The older `/usr/local/bin/node` is x86_64 and cannot run natively on this arm64 host.

If you see `env: node: Bad CPU type in executable`, the shell is still resolving the Intel binary. Install the Apple Silicon build, open a new Terminal window, then check what the shell resolves:

```sh
type -a node npm
file "$(command -v node)"
node -p 'process.arch'
```

The last command must print `arm64`. If this standalone installation is not present in another environment, install an Apple Silicon build or activate an ARM installation through your version manager before running npm.

```sh
cd /Users/Mia/Documents/prayer-devotion-app
npm install
npm run dev
```

Open the `http://localhost:5173` address printed by Vite. Do not open `index.html` directly as a `file://` URL. Run `npm run build` to check the production bundle. For iOS installed-PWA and offline checks, serve the built app from a stable HTTPS origin; a plain HTTP LAN address is not sufficient for the service worker. Browser storage belongs to each origin; use the in-app JSON export/import to transfer records between devices.

See [IMPLEMENTATION_NOTES.md](./IMPLEMENTATION_NOTES.md) for content, licensing and device-testing limits.

## GitHub Pages

This Vite app can run on static HTTPS hosting. Vite's relative base supports a Pages project URL such as `https://<owner>.github.io/<repo>/`. The manual `Deploy to GitHub Pages` workflow builds with `npm ci` and uploads only `dist/`. PDFs, local output, and the app's default note and backup filenames are ignored by Git.

Complete the public distribution review in [IMPLEMENTATION_NOTES.md](./IMPLEMENTATION_NOTES.md) before publishing. Once the project is in its destination repository, select **GitHub Actions** under **Settings → Pages → Build and deployment**, then run **Deploy to GitHub Pages** from the Actions tab. The run's `github-pages` environment shows the published URL.

Before redeploying content or app changes, bump the cache version in `public/sw.js` so existing installations refresh their offline shell. To move existing notes from localhost to the Pages URL, export a JSON backup from localhost and import it on the new site.
