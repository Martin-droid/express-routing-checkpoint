const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createWorkingHoursMiddleware } = require('../src/middleware/workingHours');

function mockRes() {
  return {
    statusCode: null,
    rendered: null,
    renderData: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    render(view, data) {
      this.rendered = view;
      this.renderData = data;
    },
  };
}

function runMiddleware(isoInstant) {
  const middleware = createWorkingHoursMiddleware({
    timeZone: 'UTC',
    now: () => new Date(isoInstant),
  });
  const res = mockRes();
  let nextCalled = false;
  middleware({}, res, () => {
    nextCalled = true;
  });
  return { res, nextCalled };
}

test('allows a request on a weekday within business hours', () => {
  const { nextCalled, res } = runMiddleware('2026-08-24T10:00:00Z'); // Monday, 10:00
  assert.equal(nextCalled, true);
  assert.equal(res.statusCode, null);
});

test('allows exactly at opening time, 9:00', () => {
  const { nextCalled } = runMiddleware('2026-08-24T09:00:00Z'); // Monday, 09:00
  assert.equal(nextCalled, true);
});

test('allows the last minute of the business day, 16:59', () => {
  const { nextCalled } = runMiddleware('2026-08-24T16:59:00Z'); // Monday, 16:59
  assert.equal(nextCalled, true);
});

test('blocks exactly at closing time, 17:00 — closes sharp, not inclusive', () => {
  const { nextCalled, res } = runMiddleware('2026-08-24T17:00:00Z'); // Monday, 17:00
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 503);
  assert.equal(res.rendered, 'closed');
});

test('blocks before opening, 08:59', () => {
  const { nextCalled, res } = runMiddleware('2026-08-24T08:59:00Z'); // Monday, 08:59
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 503);
});

test('blocks on Saturday, even during would-be business hours', () => {
  const { nextCalled, res } = runMiddleware('2026-08-22T12:00:00Z'); // Saturday, 12:00
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 503);
});

test('blocks on Sunday', () => {
  const { nextCalled } = runMiddleware('2026-08-23T12:00:00Z'); // Sunday, 12:00
  assert.equal(nextCalled, false);
});

test('allows on Friday within hours', () => {
  const { nextCalled } = runMiddleware('2026-08-21T13:00:00Z'); // Friday, 13:00
  assert.equal(nextCalled, true);
});

test('the closed render passes the configured hours to the view', () => {
  const { res } = runMiddleware('2026-08-22T12:00:00Z'); // Saturday
  assert.equal(res.renderData.openHour, 9);
  assert.equal(res.renderData.closeHour, 17);
  assert.equal(res.renderData.weekday, 'Sat');
});
