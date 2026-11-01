// Only the Browser returned by this harness is owned. Never discover/kill peers.
export async function closeOwnedBrowser(browser, timeoutMs = 5000) {
  const child = browser.process();
  let timer;
  const closed = Promise.resolve().then(() => browser.close()).then(
    () => ({ graceful: true, pid: child?.pid ?? null }),
    error => ({ graceful: false, pid: child?.pid ?? null, error: String(error) }));
  const timeout = new Promise(resolve => {
    timer = setTimeout(() => resolve({ graceful: false, timedOut: true, pid: child?.pid ?? null }), timeoutMs);
  });
  const result = await Promise.race([closed, timeout]);
  clearTimeout(timer);
  if (!result.graceful) {
    // Puppeteer's exact child handle is the ownership proof, not a name match.
    if (child && child.exitCode === null && child.signalCode === null) {
      result.terminated = child.kill('SIGKILL');
    }
    browser.disconnect();
  }
  return result;
}
