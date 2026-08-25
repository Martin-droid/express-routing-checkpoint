# Express Routing Checkpoint

A three-page Express site — Home, Our Services, Contact Us — gated by a custom
middleware that only allows access Monday–Friday, 9:00–17:00.

## Run it

```bash
npm install
npm start   # http://localhost:3000
npm test     # 13 tests: middleware boundary conditions + the real app, open and closed
```

## The working-hours middleware

[`src/middleware/workingHours.js`](src/middleware/workingHours.js) is a factory,
`createWorkingHoursMiddleware({ timeZone, now })`, not a bare function — two design
choices come out of that:

**The clock is injectable.** `now` defaults to `() => new Date()`, but a test can pass
a fixed instant instead. "Is it currently business hours" is impossible to test
deterministically against the real clock — the boundary tests (`test/workingHours.test.js`)
pin exact instants (09:00 sharp, 16:59, 17:00 sharp, a Saturday, a Sunday) and assert
on each one, rather than hoping the test suite happens to run on a Tuesday afternoon.

**The timezone is explicit, not assumed.** `timeZone` defaults to
`process.env.BUSINESS_TIMEZONE`, and when that's unset, `Intl.DateTimeFormat` falls
back to the runtime's own local zone — the simplest correct reading of "the time of
the request." But a server's local timezone and a business's actual timezone aren't
always the same thing, and this is exactly the kind of bug that's invisible until a
deploy moves the server: set `BUSINESS_TIMEZONE=Africa/Nairobi` (or any IANA zone
name) to pin it explicitly instead of leaving it implicit.

**Closes at 17:00 sharp, not 17:00 inclusive** — the interval is `[9, 17)`. Both ends
are covered by a test.

**Static assets are served before the gate**, not after — `express.static` is mounted
ahead of the middleware in [`src/app.js`](src/app.js), so `/css/style.css` still loads
when the site is closed. Otherwise the closed page would render, but unstyled.

**Status code: `503 Service Unavailable`, not `403 Forbidden`.** 403 means "you're not
allowed here"; 503 means "this works, but isn't available right now" — which is
exactly what a business-hours gate is.

## Structure

```
src/
├── app.js                    # createApp({ now, timeZone }) — builds the app, doesn't start it
├── server.js                   # entry point: createApp().listen(3000)
├── middleware/workingHours.js   # the gate
└── routes/pages.js               # GET /, /services, /contact
views/
├── partials/header.ejs, footer.ejs   # shared chrome + nav, included on every page
├── home.ejs, services.ejs, contact.ejs
└── closed.ejs                          # rendered by the middleware when outside hours
public/css/style.css
test/
├── workingHours.test.js     # unit tests on the middleware, boundary instants pinned via `now`
└── app.test.js                # the real app on a real port, both open and closed, via fetch
```

## Testing performed

- 13 automated tests (`npm test`) — see above.
- Driven in headless Chromium against two live instances (one with the real clock,
  one with a forced Saturday) to visually confirm both states — nav, active-link
  highlighting, and the closed page's styling all checked against screenshots, not
  just the HTML the tests assert on.
