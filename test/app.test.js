const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

async function startApp(now) {
  const app = createApp({ timeZone: 'UTC', now: () => new Date(now) });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  return { server, baseUrl: `http://localhost:${server.address().port}` };
}

test('during business hours, all three pages render with a 200 and the shared nav', async () => {
  const { server, baseUrl } = await startApp('2026-08-24T10:00:00Z'); // Monday, 10:00
  try {
    for (const path of ['/', '/services', '/contact']) {
      const res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 200, `${path} should be 200`);
      const html = await res.text();
      assert.match(html, /Home<\/a>/);
      assert.match(html, /Our Services<\/a>/);
      assert.match(html, /Contact Us<\/a>/);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('outside business hours, pages return 503 with the closed message', async () => {
  const { server, baseUrl } = await startApp('2026-08-22T12:00:00Z'); // Saturday
  try {
    for (const path of ['/', '/services', '/contact']) {
      const res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 503, `${path} should be 503 when closed`);
      const html = await res.text();
      assert.match(html, /closed/i);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('CSS is still served when the site is closed, so the closed page isn\'t unstyled', async () => {
  const { server, baseUrl } = await startApp('2026-08-22T12:00:00Z'); // Saturday
  try {
    const res = await fetch(`${baseUrl}/css/style.css`);
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /css/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('the active nav link is marked for each page', async () => {
  const { server, baseUrl } = await startApp('2026-08-24T10:00:00Z'); // Monday, 10:00
  try {
    const home = await (await fetch(`${baseUrl}/`)).text();
    assert.match(home, /href="\/" class="active">Home/);

    const services = await (await fetch(`${baseUrl}/services`)).text();
    assert.match(services, /href="\/services" class="active">Our Services/);

    const contact = await (await fetch(`${baseUrl}/contact`)).text();
    assert.match(contact, /href="\/contact" class="active">Contact Us/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
