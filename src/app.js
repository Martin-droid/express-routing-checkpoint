const path = require('path');
const express = require('express');
const { createWorkingHoursMiddleware } = require('./middleware/workingHours');
const pagesRouter = require('./routes/pages');

/**
 * Builds the app without starting a server — `now`/`timeZone` are threaded
 * through so tests can pin the clock and exercise both the open and
 * closed states deterministically, against the real app, not a stand-in.
 */
function createApp({ now, timeZone } = {}) {
  const app = express();

  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, '..', 'views'));

  // Static assets first: the CSS must load even when the site is closed,
  // otherwise the closed page itself renders unstyled.
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.use(createWorkingHoursMiddleware({ now, timeZone }));

  app.use('/', pagesRouter);

  return app;
}

module.exports = { createApp };
