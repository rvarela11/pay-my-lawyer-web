# Pay My Lawyer

## About

Secure payment processing for law firms, and a simple way for clients to pay their attorney.

## Prerequisites

- Node.js (LTS)
- npm

## Getting Started

1. `git clone git@github.com:rvarela11/pay-my-lawyer-web.git`
2. `npm install`
3. `npm run dev` (serves at http://localhost:3000)

## Using an API

Pages use sample data unless an API address is set. Only Sign in can use the API so far.

Account setup needs you to be signed in. With sample data, any email and password work on Sign in or Create account, and `demo@example.com` opens a page that stands in for the portal.

To use an API, create `.env.development.local` with these settings, then restart `npm run dev`:

```
VITE_API_URL=<the API's address>
VITE_PORTAL_URL=http://{subdomain}.localhost:4200/login
```

| API                                             | `VITE_API_URL`                                                                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| The shared dev server, so you don't run the API | The address in the [pay-my-lawyer-api](https://github.com/rvarela11/pay-my-lawyer-api) README, under "Shared dev server" |
| Your own, when you're changing the API too      | `http://localhost:6004`                                                                                                  |

`VITE_PORTAL_URL` opens the real portal after signing in. Keep `{subdomain}` as it is: the site replaces it with the firm's name. Run [pay-my-lawyer-portal-legacy](https://github.com/rvarela11/pay-my-lawyer-portal-legacy) with the same API. Without this setting, you get the stand-in page.

| Account              | After signing in                                    |
| -------------------- | --------------------------------------------------- |
| `demo@example.com`   | Opens the portal of a made-up firm                  |
| `lawyer@example.com` | Goes to account setup, because it has no portal yet |

Name the file `.env.development.local`, not `.env.local`, which the tests also read. To go back to sample data, delete it. Anything named `VITE_` ends up in the public site, so never put a secret in one.

## Scripts

| Command           | Description                                                 |
| ----------------- | ----------------------------------------------------------- |
| `npm run dev`     | Start the dev server                                        |
| `npm run build`   | Type-check and build to `dist/`                             |
| `npm run lint`    | Run ESLint                                                  |
| `npm test`        | Run the tests in watch mode (`npm test -- --run` runs once) |
| `npm run preview` | Preview the production build                                |

## Deployment

Every pull request runs lint, tests and the build (`.github/workflows/ci.yml`).
Pushes to `main` run the tests and deploy to GitHub Pages (`.github/workflows/deploy.yml`).

On the [test site](https://rvarela11.github.io/pay-my-lawyer-web/), Sign in uses the shared dev server, so it needs a test account and its password. `demo@example.com` opens the demo portal. Create account and account setup still use sample data.

## Stack

- Vite
- React
- TypeScript
- React Router
- Material UI
- See `package.json` for everything else
