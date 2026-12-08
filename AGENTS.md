<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

## Project rules

- Auth screens share `src/components/auth/AuthLayout.tsx` (header, visual panel, institutional footer) so all screens stay consistent.
- Password/email rules and auth error translation live in `src/lib/auth-validation.ts` (covered by its test) — single source for every form.
- Brand assets in `src/assets/*.asset.json` should use publicly served local files when available; do not rely on private preview-only asset URLs.
- Auth screens fill the viewport via the `min-h-viewport` utility (100vh → 100dvh) and tighten spacing with the `short:` variant (max-height 720px); use `size="auth"` buttons there — keeps login visible without scrolling while longer forms can still scroll.
- On desktop (`lg`) the auth shell is exactly `h-viewport` and only the form column scrolls; `AuthVisualPanel` never depends on form height — keeps header and mascot in the identical spot on every auth screen.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate, redirects to `/login`); `/painel` and `/minha-equipe` (the post-login landing page) send users without complete academic data to `/completar-cadastro` — one place enforces the onboarding step. `/` redirects to the public `/classificacao`; login identity comes from Firebase Auth, while admin privileges must be verified from protected Firestore data/rules.
- Academic data rules live in `src/lib/academic-profile.ts` (tested); `academic-profile-queries.ts` reads and writes the signed-in user's Firestore record in `alunos`.
- Team reads and permitted membership writes use `team-queries.ts` and `api-endpoints.ts`; Firestore rules enforce permissions because browser checks are not authorization.
- Captain approval is stored in `captainRequests`; current admin records use generated IDs and the Firebase UID in `admins/{docId}.idGoogle`. Keep the UID allowlist in `firestore.rules` synchronized with those records. Team creation requires an approved request.
- Public portal pages (`/inicio`, `/evento`, `/equipes`, `/classificacao`, `/resultados`, `/noticias`) read Firestore through `portalQueries` in `src/lib/portal-content.ts`. Standings are always derived from race results via `src/lib/portal-rules.ts` (tested).
- Login, session persistence, email verification, password recovery, and sign-out use Firebase Auth. Never treat locally cached app data as an identity or authorization source.
- Legacy API transport remains isolated in `src/routes/api/mt/$.ts`; it uses `VITE_MT_API_ORIGIN` when set and otherwise defaults to `https://apimousetrap.enki.dev.br`. Use `http://localhost:3000` only when intentionally developing against a local API. Firestore-backed application data must use Firebase SDK and must not fall back to the external API.
- Firebase Auth is initialized lazily in `src/integrations/firebase/client.ts`; identity comes from Firebase Auth. Firestore rules must authorize every database operation; API session credentials do not authorize Firebase access.
- `firebase-auth.ts` wraps Firebase Auth and private pages validate the restored Firebase session before rendering.
- Catalog reads and permitted writes use `firestore-data.ts` and `api-endpoints.ts`; `/gestao` is the scoped admin interface and Firestore rules are authoritative.
- Password recovery screens share `PasswordChangeForm.tsx` and `password-recovery.ts`; Firebase Auth sends and confirms the email action code. `/cadastro` remains a legacy redirect until a registration policy is defined.

- Team mutations use `api-permissions.ts` only for UI feedback; Firestore rules must independently enforce team permissions.
- `/inscricoes` owns event/team selection and Firestore registration writes; member addition/removal stays on Minha Equipe and admin edits use the scoped `/gestao` screen.
- Never list academic records unless the signed-in user is verified as an admin against the `idGoogle` field in `admins`; users may read only their own `alunos` record.
