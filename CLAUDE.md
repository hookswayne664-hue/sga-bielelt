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
- `tools/drive-backup.gs` — Drive backup script.

## Rules / facts
- Never store or display passwords in plain text; no default passwords in source.
- "31 газар, хэлтэс" is correct; the 50 login units include sub-departments and 2 administrations.
- Plan names are DB keys. `Алсын Харааа-2050` is misspelled in data — fix display only via `planLabel()`.
- `ЗГ 2024-2028` and `2026-2030` are unused test plans (`UNUSED_PLANS`); hidden on the landing page.
- Show save failures to the user (`fbFailMsg`, `saveFailMsg`); never show success before the server confirms.

## Local preview
`python -m http.server 8765` in this folder, open http://localhost:8765. Do not log in with real accounts.
