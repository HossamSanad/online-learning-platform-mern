# Frontend

React 18 app made with Create React App. See the README in the project root for setup.

- `npm start` runs the dev server on http://localhost:3000 and proxies API calls to http://localhost:4000.
- `npm run build` writes the production build to `build/`.

Structure of `src/`:

- `App.js` picks the navbar of the logged-in role. Each `components/Navbar*.js` file holds the links and routes of one role.
- `api.js` is the axios instance that sends the login token. `auth.js` reads the session from the token.
- `theme.css` is the only stylesheet.
- `pages/` are the screens, `components/` the shared parts.
