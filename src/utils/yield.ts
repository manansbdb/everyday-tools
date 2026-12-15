interface YieldScheduler {
  yield(): Promise<void>
}

/** Let input and paint run between chunks of client-side work. */
export function yieldToMain(): Promise<void> {
  const scheduler = (globalThis as { scheduler?: YieldScheduler }).scheduler
  if (scheduler && typeof scheduler.yield === 'function') {
    return scheduler.yield()
  }
  return new Promise((resolve) => {
    setTimeout(resolve, 0)
  })
}
