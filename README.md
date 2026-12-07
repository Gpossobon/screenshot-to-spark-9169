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

## Firebase

The app uses Firebase Auth and Firestore in project `mousetrapraceuniritter`. Enable the Email/Password provider in Firebase Authentication and add the deployed app/preview host under Authorized domains. Set the password reset and verification email templates to use the app's action handler routes (`/reset-password` and `/verificar-email`). Publish Firestore access rules from this repository with `firebase deploy --only firestore:rules` after signing in to the Firebase CLI.

Firestore collections used by the app are `admins`, `alunos`, `equipes`, `evento`, `largadas`, `noticias`, `professor`, `turmas`, `captainRequests`, and `inscricoes`. Admin status is granted by creating `admins/{Firebase Auth UID}` in the Firebase console. Public pages read event, team, race, and news content; academic data is limited to its owner and admins.

Existing accounts must be present in Firebase Authentication. Keep their current UIDs when importing accounts so team and student documents continue to match; if password hashes cannot be imported, users must reset their passwords through Firebase's email action link.
