// Checks what scripts/build-vercel.mjs built, before Vercel ever sees it: every part is
// there, the function runs on Node 24 in Sydney, page addresses fall back to the React app,
// and the packed server really starts and answers /api/health. It runs as part of
// `npm run check`, so CI checks it on every push. It needs no database and no keys.
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const OUTPUT = '.vercel/output'
const FUNCTION = `${OUTPUT}/functions/api.func`
const problems = []

// Notes a problem, so every one is listed before it fails.
function expect(isTrue, problem) {
  if (!isTrue) {
    problems.push(problem)
  }
}

for (const file of [
  `${OUTPUT}/static/index.html`,
  `${OUTPUT}/config.json`,
  `${FUNCTION}/index.mjs`,
  `${FUNCTION}/.vc-config.json`,
]) {
  expect(existsSync(file), `${file} is missing`)
}

if (problems.length === 0) {
  const settings = JSON.parse(
    readFileSync(`${FUNCTION}/.vc-config.json`, 'utf8'),
  )
  expect(
    settings.runtime === 'nodejs24.x',
    'the function should run on Node 24',
  )
  expect(settings.regions?.[0] === 'syd1', 'the function should run in Sydney')

  const { routes } = JSON.parse(readFileSync(`${OUTPUT}/config.json`, 'utf8'))
  expect(
    routes[0]?.handle === 'filesystem',
    'real files should be served first',
  )
  expect(
    routes.some((route) => route.src === '/api/(.*)' && route.dest === '/api'),
    '/api/... should go to the function',
  )
  expect(
    routes.at(-1)?.dest === '/index.html',
    'other addresses should get the React app',
  )

  // Start the packed server, with no database, and ask it for /api/health.
  delete process.env.DATABASE_URL
  const { default: app } = await import(
    pathToFileURL(`${FUNCTION}/index.mjs`).href
  )
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const { port } = server.address()
  try {
    const response = await fetch(`http://localhost:${port}/api/health`)
    expect(
      response.status === 200,
      `/api/health answered ${response.status}, not 200`,
    )
  } finally {
    server.close()
  }
}

if (problems.length > 0) {
  console.error(`The Vercel build has problems:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log('The Vercel build is complete and its server answers /api/health')
