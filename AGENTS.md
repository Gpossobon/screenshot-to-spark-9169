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
- Brand images are CDN asset pointers in `src/assets/*.asset.json`; never replace them with generated images.
- Auth screens fill the viewport via the `min-h-viewport` utility (100vh → 100dvh) and tighten spacing with the `short:` variant (max-height 720px); use `size="auth"` buttons there — keeps login visible without scrolling while longer forms can still scroll.
- On desktop (`lg`) the auth shell is exactly `h-viewport` and only the form column scrolls; `AuthVisualPanel` never depends on form height — keeps header and mascot in the identical spot on every auth screen.
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate, redirects to `/login`); `/painel` and `/minha-equipe` (the post-login landing page) send users without complete academic data to `/completar-cadastro` — one place enforces the onboarding step. `/` redirects to the public `/classificacao`; admin login is `/login` and relies only on the API login endpoint token, never an admin-profile/collection lookup.
- Academic data rules live in `src/lib/academic-profile.ts` (tested); `academic-profile-queries.ts` reads GET /auth/me and writes POST/PUT /alunos so profiles use the API-verified identity.
- Team reads and permitted membership writes use `team-queries.ts` and `api-endpoints.ts`; page mirrors remain in tested `team-rules.ts` and API must enforce permissions atomically because browser guards are not authorization.
- Captain approval and team creation stay unavailable until the API supplies verified roles and approval endpoints; do not infer admin status or approved captains from editable fields.
- Public portal pages (`/inicio`, `/evento`, `/equipes`, `/classificacao`, `/resultados`, `/noticias`) read content only through `portalQueries` in `src/lib/portal-content.ts`; each payload carries `source: "demo" | "official"` and demo content is labelled on screen — swapping a queryFn for a real API is the only change needed to go live. Standings are always derived from race results via `src/lib/portal-rules.ts` (tested).
- Login uses `apiLogin` only; store `data.csrfToken` and send it only as `X-CSRF-Token` — the external API is the sole login authority.
- Browser calls to the external API go through the same-origin relay `src/routes/api/mt/$.ts` (`API_BASE="/api/mt"`); the API session cookie travels as `X-MT-Session` — browsers block the API cookie cross-site inside the preview iframe.
- Firebase Auth must not be initialized or called and the Firestore integration stays unused; API session credentials cannot authorize Firebase data access.
- `firebase-auth.ts` is a browser-safe API compatibility module whose identity comes only from GET /auth/me; private pages validate that session and never treat CSRF storage as identity.
- Catalog reads and permitted writes share `api-endpoints.ts` and the authenticated /gestao screen so README endpoints remain discoverable without duplicating transport.
- Password-change and recovery screens share `PasswordChangeForm.tsx` and `password-recovery.ts`; /cadastro redirects to /trocar-senha, and confirmation uses the API email-link oobCode rather than a fabricated signed-in password endpoint.

- Team mutations use `api-permissions.ts` to re-read GET /auth/me and the target team before writing; the API remains the authorization authority, and unverified admin-only operations fail closed.
- `/inscricoes` owns event/team selection, POST registration and detail reads; member addition/replacement stays on Minha Equipe and team editing opens the scoped /gestao record to avoid unrestricted write forms.
- Never request GET /alunos or another user's academic record without API-verified admin identity; member selection uses explicit account IDs because the README provides no captain-safe participant search.
