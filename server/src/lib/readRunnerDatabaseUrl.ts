// Gets the runner's database address (RUNNER_DATABASE_URL in server/.env), or stops with a
// message that says how to fix it, rather than a confusing connection error later.
// `environment` defaults to the real one. Tests pass in their own.
export function readRunnerDatabaseUrl(
  environment: NodeJS.ProcessEnv = process.env,
): string {
  const url = environment.RUNNER_DATABASE_URL?.trim()
  if (!url) {
    throw new Error(
      'RUNNER_DATABASE_URL is not set. Put the Neon owner connection string in server/.env.',
    )
  }
  return url
}
