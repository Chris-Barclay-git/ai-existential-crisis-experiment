// Runs one command-line task (migrate, seed...). If it fails, it prints only the reason,
// not a stack trace, and makes the command exit with an error code so scripts and CI notice.
// `report` and `fail` default to the real console and exit code. Tests pass in fakes.
export async function runScript(
  task: () => Promise<void>,
  report: (message: string) => void = console.error,
  fail: () => void = () => {
    process.exitCode = 1
  },
) {
  try {
    await task()
  } catch (error) {
    report(error instanceof Error ? error.message : String(error))
    fail()
  }
}
