# Screenshot To Spark

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f2371322-56ed-4836-bb06-f07ee034471c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

The front-end sends API requests through its same-origin `/api/mt` relay, which
forwards them to the configured API and preserves the session for the browser.
The relay defaults to `http://localhost:3000`; set `VITE_MT_API_ORIGIN` in the
front-end environment to override it (for example, the deployed API origin in
production).

## Firebase

Authentication uses the MouseTrap API. The browser sends the API session cookie
through the same-origin relay; login and password recovery are handled by the
API, while Firebase's default action handler completes email verification.

Email verification uses Firebase's default action handler, which completes the
verification before redirecting the user to the front end. Leave the Firebase
template's action URL at its default. The API sets `FIREBASE_EMAIL_CONTINUE_URL`
as the post-verification destination and adds `mode=verified`; it defaults to
`http://localhost:8080/verificar-email` and should be set to the public front-end
route in production. Firebase's authorized domains must include the host used
by that URL. The front end shows the confirmation result, and `/auth/me` reads
the current verification status from Firebase so an existing session can
continue without requiring another login.

The app also uses Firestore in project `mousetrapraceuniritter`. Publish
Firestore access rules from this repository with
`firebase deploy --only firestore:rules` after signing in to the Firebase CLI.

Firestore collections used by the app are `admins`, `alunos`, `equipes`, `evento`, `largadas`, `noticias`, `professor`, `turmas`, `captainRequests`, and `inscricoes`. Admin status is granted by creating `admins/{Firebase Auth UID}` in the Firebase console. Public pages read event, team, race, and news content; academic data is limited to its owner and admins.

Existing accounts must be present in Firebase Authentication. Keep their current UIDs when importing accounts so team and student documents continue to match; if password hashes cannot be imported, users must reset their passwords through Firebase's email action link.
