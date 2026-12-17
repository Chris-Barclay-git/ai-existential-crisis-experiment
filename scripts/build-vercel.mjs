// Builds the site for Vercel, in Vercel's "Build Output" layout:
//   .vercel/output/static/              the built React site, served from Vercel's CDN
//   .vercel/output/functions/api.func/  the whole server packed into one file
//   .vercel/output/config.json          which requests go where
// https://vercel.com/docs/build-output-api
//
// Vercel runs this after building the client (see vercel.json). You can run it too:
//   npm run build --prefix client && node scripts/build-vercel.mjs
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'

const OUTPUT = '.vercel/output'
const FUNCTION = `${OUTPUT}/functions/api.func`

rmSync(OUTPUT, { recursive: true, force: true })
mkdirSync(FUNCTION, { recursive: true })

// 1. The site Vite already built.
cpSync('client/dist', `${OUTPUT}/static`, { recursive: true })

// 2. The server and every package it uses, packed into one file, so it runs without tsx.
await build({
  entryPoints: ['server/src/vercel.ts'],
  outfile: `${FUNCTION}/index.mjs`,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node24',
  // Database drivers Knex can load but the site never uses. better-sqlite3 is only for the
  // tests on our own computers, and it's a native add-on that can't be packed into a file.
  external: [
    'better-sqlite3',
    'sqlite3',
    'mariadb',
    'mariadb/callback',
    'mysql',
    'mysql2',
    'oracledb',
    'tedious',
    'pg-native',
    'pg-query-stream',
  ],
  // Some packages still use require(), which an ES module doesn't have by itself.
  banner: {
    js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
  },
  logLevel: 'warning',
})

// How Vercel runs the function: Node 24, in Sydney, beside the Neon database. The site
// only reads, so no request should come near the 60-second limit.
writeFileSync(
  `${FUNCTION}/.vc-config.json`,
  JSON.stringify(
    {
      runtime: 'nodejs24.x',
      handler: 'index.mjs',
      launcherType: 'Nodejs',
      shouldAddHelpers: true,
      maxDuration: 60,
      regions: ['syd1'],
    },
    null,
    2,
  ),
)

// 3. Which requests go where. Real files (the site's scripts, images...) are served first.
// Then /api/... goes to the server, and every other page address gets the React app,
// whose router shows the right page.
writeFileSync(
  `${OUTPUT}/config.json`,
  JSON.stringify(
    {
      version: 3,
      routes: [
        { handle: 'filesystem' },
        { src: '/api/(.*)', dest: '/api' },
        { src: '/(.*)', dest: '/index.html' },
      ],
    },
    null,
    2,
  ),
)

console.log('Built .vercel/output for Vercel')
