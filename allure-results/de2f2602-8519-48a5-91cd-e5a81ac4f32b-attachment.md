# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui/home.spec.ts >> @smoke Playwright homepage has a getting-started link
- Location: tests/ui/home.spec.ts:3:1

# Error details

```
Error: browserType.launch: Failed to launch the browser process.
Browser logs:

<launching> /Users/sakthipraba/Library/Caches/ms-playwright/firefox-1586/firefox/Nightly.app/Contents/MacOS/firefox -no-remote -headless -profile /var/folders/l9/vp2h5k7j76g_sbh5yz8ktb280000gn/T/playwright_firefoxdev_profile-ZePm7m -juggler-pipe -silent
<launched> pid=38116
[pid=38116][err] *** You are running in headless mode.
[pid=38116][err] Could not find profile folder.
[pid=38116] <process did exit: exitCode=1, signal=null>
[pid=38116] starting temporary directories cleanup
Call log:
  - <launching> /Users/sakthipraba/Library/Caches/ms-playwright/firefox-1586/firefox/Nightly.app/Contents/MacOS/firefox -no-remote -headless -profile /var/folders/l9/vp2h5k7j76g_sbh5yz8ktb280000gn/T/playwright_firefoxdev_profile-ZePm7m -juggler-pipe -silent
  - <launched> pid=38116
  - [pid=38116][err] *** You are running in headless mode.
  - [pid=38116][err] Could not find profile folder.
  - [pid=38116] <process did exit: exitCode=1, signal=null>
  - [pid=38116] starting temporary directories cleanup
  - [pid=38116] <gracefully close start>
  - [pid=38116] <kill>
  - [pid=38116] <skipped force kill spawnedProcess.killed=false processClosed=true>
  - [pid=38116] finished temporary directories cleanup
  - [pid=38116] <gracefully close end>

```