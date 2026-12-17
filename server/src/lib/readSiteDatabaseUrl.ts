// Gets the site's database address (DATABASE_URL in server/.env), or stops with a clear
// message when it is missing or isn't a Postgres connection string. The message never
// includes the value itself, because it holds a password. The environment is passed in so
// tests can use a fake one.
export function readSiteDatabaseUrl(
  environment: NodeJS.ProcessEnv = process.env,
): string {
  const url = environment.DATABASE_URL?.trim()
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Put the site's read-only connection string in server/.env.",
    )
  }
  if (!/^postgres(ql)?:\/\/[^\s:@/]+:[^\s@]+@[^\s/]+\/\S+$/.test(url)) {
    throw new Error(
      'DATABASE_URL is not a whole connection string. It should look like postgresql://site_reader:PASSWORD@HOST/neondb?sslmode=require (its value is not shown here, because it holds a password).',
    )
  }
  return url
}
