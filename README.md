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

## Using a local API

Pages use sample data unless an API address is set. Only Sign in can use the API so far.

Account setup needs you to be signed in. With sample data, any email and password work on Sign in or Create account. `demo@example.com` has a portal, so Sign in opens a page that stands in for it. Only the live site sets `VITE_PORTAL_URL` and opens real portals.

1. Start [pay-my-lawyer-api](https://github.com/rvarela11/pay-my-lawyer-api) (it runs on port 6004)
2. Create `.env.development.local` with `VITE_API_URL=http://localhost:6004`
3. Restart `npm run dev`

Use that file name, not `.env.local`, which the tests also read. To go back to sample data, delete it. Anything named `VITE_` ends up in the public site, so never put a secret in one.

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

## Stack

- Vite
- React
- TypeScript
- React Router
- Material UI
- See `package.json` for everything else
