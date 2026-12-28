# Architecture

```
request -> src/server.mjs | src/worker.ts | src/lambda.mjs   (hosts: sockets, files, timers)
        -> src/service.mjs                                   (routes, security headers, API)
        -> src/cms/content.mjs   loads published content (database, or the code when there is none)
        -> src/site/index.mjs    renderSite(path, params, content) -> { status, html }
```

- **`src/site`** draws pages. `schema.mjs` describes every section type once: the studio builds its forms from it, the API validates with it and `sections.mjs` renders it. To add a section type, add it to the schema and add one renderer. `pages.mjs` holds the original pages. `library.mjs` draws the blog and Resources. `richtext.mjs` turns stored documents into HTML through an allow-list.
- **`src/cms`** is the back end. `admin.mjs` is the studio API, `public.mjs` the forms, `mail.mjs` email and newsletters, `setup.mjs` tables, first content and accounts.
- **`src/admin`** is the studio interface (Preact, TipTap), bundled to `public/admin/admin.js`.
- **`src/experience`** has the working simulations, pricing steps and exercises.
- **`db`** has the SQL. `0003_cms.sql` adds the `pw_cms_*` tables and leaves existing data in place.

## Publishing

Each article and page has a working copy (`data`) and a public copy (`live`). Publishing copies one to the other. A scheduled article has its public copy ready and a future date, so it appears at that time without a job. Saves carry a version number, and an older copy is refused. Published content is kept in memory for 15 seconds, so other server instances show a change within that time. If the database is unavailable, the site keeps serving the last good copy.

## Newsletters

Sign-up is double opt-in. Consent wording, source and time are recorded. Sending makes one delivery row per reader, claims them in batches and gives Resend a stable key per batch, so a retry does not send twice.

## Security

- Passwords: PBKDF2 with a salt. Sessions: random tokens, stored hashed, in an HttpOnly SameSite=Strict cookie for seven days.
- Every write checks the origin. Sign-in and public forms are rate limited in the database. Roles are checked on the server.
- Uploads are identified by their bytes. Only JPEG, PNG, WebP and GIF are accepted. Saved content is escaped, and unsafe links are removed.
- Content-Security-Policy allows scripts only from the site itself. Studio pages are not indexed.
- On Supabase, every table has row-level security on and the public API roles can write to none of them. Only published entries of the earlier content table can be read, and only where `0001` set that up.

## Kept from the earlier site

All earlier addresses answer or redirect. The catalogue, inquiry, waitlist, micro-frontend and learning-platform APIs behave as before, including the optional Supabase connection.
