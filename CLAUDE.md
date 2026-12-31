# ШГА Биелэлт — notes for Claude

Live: https://hookswayne664-hue.github.io/sga-bielelt/ (GitHub Pages, branch `main`, updates ~1 min after push).
Push as GitHub user `hookswayne664-hue` (remote URL already contains it).

## Owner
Owner does not read code. Decide the best option yourself, then report in short plain Mongolian
(what changed for site users). No jargon. Ask only simple yes/no before irreversible data changes.

## Structure
- Everything is in `index.html` (~5,400 lines: CSS, HTML, one main `<script>`, a Firebase module script).
- Data: Firebase Realtime DB `shga-bilelt` + Firebase Auth (units sign in as `uEmail(code,rev)` with password `"sga-u:"+pwd`).
  DB is locked for anonymous users, so before login only localStorage caches are available.
- Legacy Google Apps Script (`SU`) + Google Sheets still receive duplicate writes (`api("saveData")`). Left in place on purpose.
- Intro: `intro*.mp4` / `intro5.m4a`, one picked at random per visit (intentional). Keep them compressed (x264 CRF ~31).
- `tools/drive-backup.gs` — Drive backup script. NOTE: this repo copy is OUTDATED — it reads Firebase without auth,
  which now returns 401. The deployed Apps Script (owner's Google account) works: verified 2026-12-02 that
  `SGA_YYYY-MM-DD.json` (~10 MB) is written daily ~02:23 UB time into Drive «ШГА Биелэлт/Бүрэн хуулбар (өдөр бүр)»,
  sheets «Нэгтгэл — бүх нэгж» and «Мэдээ — ШГА..» refresh ~02:26; all files PRIVATE. Daily copies kept 60 days,
  every 1st-of-month copy kept forever. Check backups via the Google Drive connector (search title 'SGA_20').
- Restore (only with the owner's explicit OK — it overwrites live data): pick the right `SGA_*.json`, Firebase console →
  Realtime Database → ⋮ → Import JSON at the node to restore (prefer restoring a single node such as `data` or `config`,
  never the root blindly). Backups made before 2026-12-02 still contain the obsolete `passwords` node — do not re-import it.

## Rules / facts
- Never store or display passwords in plain text; no default passwords in source.
- "31 газар, хэлтэс" is correct; the 50 login units include sub-departments and 2 administrations.
- Plan names are DB keys. `Алсын Харааа-2050` is misspelled in data — fix display only via `planLabel()`.
- `ЗГ 2024-2028` and `2026-2030` are unused test plans (`UNUSED_PLANS`); hidden on the landing page.
- Years: never hardcode a year. Views that show history use `viewYear()` (header «📅 Он» select, hidden when there is only one choice; default = current year,
  rolls over on Jan 1); period lists for «Нэгдсэн дүн» come from `sumPeriods(freq)`; unit progress keeps the previous
  year's last period visible in Jan–Feb. Data entry always uses the current periods (`getPer()`).
- «Албаны үзүүлэлт оруулах» can read the weekly ШГА танилцуулга .docx (`parseWeeklyReport`, regexes on fixed sentences;
  reports live in D:\АЖИЛ\2026 АЖИЛ\04. Төлөвлөгөө, тайлан\7. 7 хоногийн төлөвлөгөө, тайлан\Саруултуяа\7 хоног).
  Verified on all reports 2026.10.02–11.27. If the owner says a field turned red, update that regex and re-test on those files.
- Year archive: finished years live in `config/yearArchive/<year>` (marker `config/yearArchives/<year>`), moved by `yrArchive()` (admin, «Архив»)
  after copy + read-back + compare. They load only when opened (`yrOpen`); never load them at boot. The older `archives` snapshots are incomplete:
  never delete data because a snapshot exists.
- Archive mode (`arcYr()`, `setView(y)`, `arcExit()`): an archived year is shown only here, even when it is still the current calendar year. Entered from «Архив» → year
  (Нэгдсэн дүн, Нэгж бүрийн ирүүлэлт, AI тайлан), admin only; any menu click ends it and takes the archived entries out of `S.data`/`S.dist` (`yrClose`).
  Everywhere else use `curPlans()`/`yearPlans()`, never raw `S.plans`, so archived plan names do not come back (owner's request).
- Units see their own past years in «Миний мэдээ» → year tabs (`myYearLoad`): read only, own reports only, read from `config/yearArchive/<y>/data` when the tab is opened,
  kept in `S._myYr` and never merged into `S.data` (owner's decision 2026-12-30; it replaced an «архив нээх» button).
- Never show people or units ranked by activity to ахлах/гүйцэтгэгч (owner's decision 2026-12-30). The ranking `rankCard()` is admin only, on the home page, computed from
  `daily/` when opened, never stored. The old shared copy `config/kpi/top` is dropped by `kpiClean()` and deleted from the DB when the admin opens the home page.
- Landing «идэвхтэй төлөвлөгөө» = `S.activePlans.length` as last read on that device (`sga_planN`, `planCountSave()`), hidden when 0, unknown or older than 7 days;
  the DB stays closed to anonymous users. `/data` can be empty (null) after archiving: "load, then re-render" code must not depend on data existing (it looped once).
- Plans of an archived year: `planYr()`/`planOld()`; Тохиргоо lists only `curPlans()` and never mentions archived ones (owner's request). They live in
  «Архив» → the year's section and are never deleted (names and questions are needed to read the archive). Reuse in a new year = `planReuse()`:
  a separate plan «<name> (2027)» with copied questions.
- «Архив» tab is arranged by year, newest first (`archYears()`, `archYearBody()`). A year's snapshots are read only when it is opened
  (`loadArchYear`, key range of `archives`), so new snapshot keys must come from `archKey(period)`.
- Download budget (free 10 GB a month): units and executors never read other units' `data`. `config/ver` = {q: hash of `config/indicators`, s: hash of `config/starts`}, written only by the admin's page;
  other devices re-read questions only when `q` changes (`indsLoad`), so every write of `config/indicators` must go through `saveInds()` (questions and `q` in one write). `planFresh()` runs before every save or send
  and stops it when that plan's questions or active state changed. Never poll a node that can hold a file (survey templates are inside `survey/active`): poll with `shallow=true` first (`surveyTick`).
- Show save failures to the user (`saveFailMsg`, the messages in `obSubmit`); never show success before the server confirms.
- Working days: always `dWork(day)` / `dOff(day)`, never a raw weekday test. Fixed public holidays are in `HOL_FIX`; moving ones (Цагаан сар, shifted days) are marked by the admin
  by clicking a day in «Хуанли» → `config/holidays/<date>` = `{n:"name"}` (day off) or `{w:1}` (working day). Wait for `holLoad()` before counting. A day off is never «бөглөөгүй».
- SOS: record `daily/<unit>/<date>/<no>/sos` = `{ts,name,lat,lng,acc,lt}`. The signal goes first, the location is added and refreshed while the window is open.
  Daily reports are written with `dbUpd()` (listed fields only), never as a whole record, or the SOS and `rq` are lost.
  On phones the last executor is remembered (`sga_sosw`) and «Гарах» keeps the Firebase session, so the SOS button works on the sign-in page (owner's decision 2026-12-30);
  computers sign out fully. A unit or admin signing in on that phone clears it. Ахлах: `sosPoll()` covers the last 7 days on its first run after sign-in.
- SOS push (owner's decision 2026-12-31: the notification itself must carry the location): ахлах turns it on per device (`pushCard`, `sga_push`), stored in `dreg/<unit>/push/<id>` and copied to
  `config/people/<unit>/<no>/push` (executors can read only their own records; no change of DB rules was needed). `sosFire()` calls the relay `tools/sos-push.gs` (Apps Script web app, URL in `PUSH_U`),
  which reads the SOS record with the executor's own token and sends Web Push; its private key exists only in that script's properties: never regenerate it, or every device must be allowed again.
  Wording and tap behaviour are in `sw.js` (first signal without location, then replaced by the one with location; tap = map). With `PUSH_U` empty the feature is hidden. Phones keep it after «Гарах», computers pause it;
  another account signing in on the device ends it. The SOS itself and «Ахлах руу залгах» never wait for the relay. The test page has its own `test/sw.js`, `test/manifest.json` (made by `build-test.py`) and only sends the sample.
- Executor's daily report: saved on the phone first (`sga_dout`), then sent by `doFlush()`; it never overwrites a newer server copy or a confirmed week. Statuses `net`/`lock`/`deny` stay on the phone.
- Unit reports: `obSubmit()` puts the typed values in `sga_outbox` on the device the moment «Илгээх» is pressed, then checks and sends; the item is removed only after the server confirms.
  Nothing else may write `data/`. `S.data` holds only what the server has; the form shows it through `obView()` (server copy + waiting values). Districts work the same way (`distBegin/distEnd`, `sga_dist_dirty`).
  Redraw the form with `dataRedraw()`, never a bare `renderTab("data")` after an await: it keeps typed, unsent values. The browser's offline flag can be wrong: ask `netOn()` before giving up.
- Executors have no chat: their pages must not call the old Apps Script. Chat «unread» = newer than the last seen id kept per account on the device; without it, only the last 7 days count.

## Test site (always use before changing the live site)
Test URL: https://hookswayne664-hue.github.io/sga-bielelt/test/
- `index.html` detects `/test/` (`SGA_TEST`): reads real data, but blocks every write (Firebase `_set`, Apps Script `api()`,
  Telegram, Auth account/password changes), shows an orange banner, and keeps its own localStorage (`sgatest:` prefix).
- Workflow: do work on branch `dev`. To publish a preview, on `main` run
  `git show dev:index.html > /tmp/dev.html && python tools/build-test.py /tmp/dev.html test/index.html`, commit only the `test/` folder, push.
  The owner checks the test URL; only after their OK merge `dev` into `main` (root `index.html` = live site) and rebuild `test/`.
- Never remove the `SGA_TEST` guards.

## Checks before publishing
Sealed trial with all roles (no real site, no real database): `~/.claude/sga-turshilt/README.md`. Run the checks that touch what was changed.
The PDF guides in `zaavar/` are shown on the live site: publish them together with the version they describe; their source is in the same folder (`zaavar/`).

## Local preview
`python -m http.server 8765` in this folder, open http://localhost:8765. Do not log in with real accounts.
