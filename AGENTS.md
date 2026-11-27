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
- Signed-in pages live under `src/routes/_authenticated/` (client-only gate, redirects to `/`); `/painel` and `/minha-equipe` (the post-login landing page) send users without complete academic data to `/completar-cadastro` — one place enforces the onboarding step.
- Academic data rules live in `src/lib/academic-profile.ts` (covered by its test); reads/writes go through `academic-profile-queries.ts` against Firestore `profiles/{uid}`.
- Teams live in Firestore `teams/{captainUid}` (memberIds + denormalized members) with `profiles.teamId` marking membership; all writes are transactions in `src/lib/team-queries.ts`, and team-size/captain-only/one-team rules are enforced by root `firestore.rules` (user pastes it into the Firebase console). Page mirrors are in `src/lib/team-rules.ts` (tested).
- Captain approval: admins are Firestore `admins/{uid}` docs created by hand in the console; `captainRequests/{uid}` status changes only by admins per `firestore.rules`, and team creation requires `approved`.
- Public portal pages (`/inicio`, `/evento`, `/equipes`, `/classificacao`, `/resultados`, `/noticias`) read content only through `portalQueries` in `src/lib/portal-content.ts`; each payload carries `source: "demo" | "official"` and demo content is labelled on screen — swapping a queryFn for a real API is the only change needed to go live. Standings are always derived from race results via `src/lib/portal-rules.ts` (tested).
- Login uses `apiLogin` only; store `data.csrfToken` and send it only as `X-CSRF-Token` — the external API is the sole login authority.
- Browser calls to the external API go through the same-origin relay `src/routes/api/mt/$.ts` (`API_BASE="/api/mt"`); the API session cookie travels as `X-MT-Session` — browsers block the API cookie cross-site inside the preview iframe.
- Firebase Auth must not be initialized or called; Firestore data modules remain paused and its security rules unchanged — API CSRF tokens cannot authorize Firebase data access.
- Until verified API identity and account/data endpoints are supplied, `firebase-auth.ts` is a compatibility module returning no user, private routes stay locked, and signup/reset screens show unavailable states — never fabricate UIDs or treat local CSRF storage as verified identity.
