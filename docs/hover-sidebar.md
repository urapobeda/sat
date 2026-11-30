# Hover navigation and reference-site observations

## SAT Hub change

Desktop student and teacher navigation starts as a 72 px icon rail. Mouse hover or
keyboard focus expands it to a 248 px sidebar. The floating card has 12 px outer margins
and 24 px corners, with SAT Hub's navy background and blue accents. Hover expansion overlays
the page: the content's left edge stays at 100 px (rail plus margins), avoiding page reflow.
Pin explicitly reserves 276 px including margins until unpinned. Account popovers keep
the sidebar expanded while open. The icon-only pin control sits in the brand header.
Mobile student navigation retains its existing dialog; mobile teacher navigation remains
its existing full menu. Existing study exit guards and server role checks are unchanged.

Width transitions take 200 ms; labels fade over 160 ms, with 40/80 ms mouse enter/leave delays.
Reduced-motion preferences disable
these transitions. The long navigation remains scrollable, including calculator/materials.
Hovering does not fetch data. Pin state is local to the mounted shell, not persisted.

Files: `components/dashboard/HoverSidebar.tsx`, `components/dashboard/StudentShell.tsx`,
`components/staff/TeacherShell.tsx`, `app/globals.css`, this document.
No database migration or environment change is needed.

## Browser checks

The actual `/course/practice-tests` page was checked: closed/open widths 72/248 px,
unchanged content position on hover, pin/unpin, account popup while the pointer is outside
the rail, keyboard focus on the final calculator link, and the 360 px mobile navigation
dialog. Teacher navigation uses the same component; an authenticated teacher browser
session was not available, so its complete account flow was not tested in the browser.

Local verification passed: `npm run lint`, `npm run test:unit`, `npx tsc --noEmit`,
`npm run build`. Four existing CSS optimizer warnings about `::highlight` remain.

## Reference-site findings (2026-11-30)

- [TalimSAT practice](https://talimsat.com/practice) returns meaningful prerendered HTML,
  with HTTP `Server: Vercel` and `X-Vercel-Cache: HIT` in the observed response. Its HTML
  module-preloads React/Supabase vendor chunks. Its public
  [entry bundle](https://talimsat.com/assets/index-D_fYZrQz.js) contains lazy loading of
  dashboard, question bank and other routes. These are confirmed observations of that
  response/build, not a guarantee that every private request is cached or equally fast.
- Opening its dashboard redirected to login. The signed-in sidebar behavior was requested
  by the user but could not be independently observed without an authenticated account.
  A subsequent inspection of its public
  [AppShell bundle](https://talimsat.com/assets/AppShell-Dhs-Ksln.js) confirmed its floating
  geometry (72/248 px, 12 px margin, 24 px radius), 40/80 ms hover delays, 200 ms width
  transition and compact header control. SAT Hub implements that composition in its own
  palette with its existing mascot, navigation, keyboard behavior and account controls.
- [PsychSAT's landing page](https://psychsat.com/) explicitly labels six interactive app
  previews as sample data. Those demonstrations can update locally without waiting for
  student analytics or question loading. The public
  [entry bundle](https://psychsat.com/assets/index-RFGvR6-v.js) also shows lazy imports
  and query-cache machinery; this alone does not prove cache settings for private pages.
- Direct HTTP inspection took approximately 0.56 s for TalimSAT HTML and 1.55 s for PsychSAT
  HTML on this machine/network. These are single Python HTTP reads, not browser load
  benchmarks, TTFB measurements, or evidence of millisecond backend response times.

Fast perceived navigation can come from immediately updating an already loaded UI,
preloading likely next content and reusing cached data. It should not be confused with
every network request finishing instantly. Next.js supports prefetching and client
transitions too; SAT Hub already preloads upcoming questions and shares catalog/detail
requests. Replacing Next.js is not justified by these observations.

Compare deployed production builds, not reference production sites against `npm run dev`:
development compiles routes on first access and runs additional checks. Full performance
claims require browser measurements of equivalent authenticated workflows, including
uncached first load and repeated navigation. No such private-site benchmark was run here.
