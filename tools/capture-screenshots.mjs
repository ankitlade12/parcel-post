/** Reproducible product screenshots from the built app.
 *
 * Uses Chrome's DevTools protocol directly so the documentation capture path
 * does not add a browser-automation dependency to the production package.
 */

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const clientDir = join(root, 'dist', 'client');
const outputDir = join(root, 'docs', 'screenshots');
const chromePath =
  process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chromePort = 9333;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const openedGift = {
  id: 'gift-demo',
  senderName: 'quietgardener',
  fromPostOffice: false,
  day: '2026-07-14',
  dayNumber: 12,
  materials: ['river-pebble', 'lavender', 'honey-wax', 'sea-glass'],
  createdAt: Date.now() - 3 * 60 * 60 * 1000,
  canReply: true,
  wallAllowed: true,
  box: 'hatbox',
  wrap: 'midnight-fox',
  ribbon: 'gold-cord',
  materialId: 'lavender',
  trinketId: 'moon-shard',
  note: 'For the day you needed a small good thing.',
};

const stateFor = (shot) => {
  const opened = shot !== 'unwrap';
  const gathered =
    shot === 'gather'
      ? null
      : {
          materials: { 'river-pebble': 6, lavender: 4, 'honey-wax': 5, 'sea-glass': 3 },
          trinketId: 'golden-pinecone',
          skipped: false,
        };
  return {
    today: {
      day: '2026-07-14',
      dayNumber: 12,
      materialIds: ['river-pebble', 'lavender', 'honey-wax', 'sea-glass'],
      featuredWrapId: 'rose-dot',
    },
    street: { totalSent: 143, nextMilestone: 150, festivalToday: false },
    profile: {
      username: 'parceltester',
      streak: 7,
      bestStreak: 7,
      tier: 2,
      sentCount: 12,
      openedCount: 11,
      penpalBadge: true,
      notifOptIn: null,
    },
    recap: { parcelsSince: 5 },
    freshReaction: null,
    doormat: {
      parcel: {
        giftId: 'gift-demo',
        box: 'hatbox',
        wrap: 'midnight-fox',
        ribbon: 'gold-cord',
        materialId: 'lavender',
        fromPostOffice: false,
        rattles: true,
        postmarkDay: 12,
      },
      opened,
      ...(opened ? { gift: openedGift, reactedWith: 'loved' } : {}),
    },
    gathered,
    hasPlayedGatherBefore: true,
    sendsToday: 0,
    sendsRemaining: 3,
    firstSession: false,
    bonusParcelWaiting: false,
    ugcAllowed: true,
  };
};

const wall = {
  totalGiftsSent: 143,
  viewerName: 'parceltester',
  entries: [
    {
      id: 'wall-1',
      at: Date.now() - 2 * 60 * 60 * 1000,
      day: '2026-07-14',
      box: 'kraft',
      wrap: 'honey-wave',
      ribbon: 'sage-band',
      materialId: 'honey-wax',
      reaction: 'touched',
      noteSnippet: 'this is the nicest thing a stranger has done for me',
      senderName: 'quietgardener',
      receiverName: 'mossandmail',
    },
    {
      id: 'wall-2',
      at: Date.now() - 5 * 60 * 60 * 1000,
      day: '2026-07-14',
      box: 'hatbox',
      wrap: 'rose-dot',
      ribbon: 'red-satin',
      materialId: 'lavender',
      reaction: 'loved',
      noteSnippet: 'okay, I teared up a little',
      senderName: 'the Post Office',
      receiverName: 'firsttimer_11',
    },
    {
      id: 'wall-3',
      at: Date.now() - 26 * 60 * 60 * 1000,
      day: '2026-07-13',
      box: 'shoebox',
      wrap: 'mint-stripe',
      ribbon: 'blue-cotton',
      materialId: 'sea-glass',
      reaction: 'smile',
      noteSnippet: 'the tiny parcel is now my lockscreen',
      senderName: 'wanderingpoet',
      receiverName: 'quietgardener',
    },
    {
      id: 'wall-4',
      at: Date.now() - 2 * 24 * 60 * 60 * 1000,
      day: '2026-07-12',
      box: 'crate',
      wrap: 'sage-leaf',
      ribbon: 'sage-band',
      materialId: 'river-pebble',
      reaction: 'thanks',
      senderName: 'mossandmail',
      receiverName: 'kindstranger42',
    },
  ],
};

const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.map': 'application/json',
};

const json = (res, body) => {
  res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  const referer = new URL(req.headers.referer ?? 'http://127.0.0.1/?shot=unwrap');
  const shot = referer.searchParams.get('shot') ?? 'unwrap';

  if (url.pathname === '/api/state') return json(res, stateFor(shot));
  if (url.pathname === '/api/wall') return json(res, wall);
  if (url.pathname === '/api/open') return json(res, { gift: openedGift });
  if (url.pathname === '/api/gather') {
    return json(res, { haul: stateFor('craft').gathered });
  }
  if (url.pathname === '/api/send') {
    return json(res, {
      ok: true,
      streak: 7,
      bestStreak: 7,
      tier: 2,
      newUnlocks: ['Gilded set'],
      sendsRemaining: 2,
      bonusParcel: false,
    });
  }
  if (url.pathname.startsWith('/api/')) return json(res, { ok: true });

  const requested = url.pathname === '/' ? '/game.html' : url.pathname;
  const file = join(clientDir, requested.replace(/^\//, ''));
  if (!file.startsWith(clientDir)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      'Content-Type': contentTypes[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

class Cdp {
  constructor(url) {
    this.nextId = 1;
    this.pending = new Map();
    this.socket = new WebSocket(url);
  }

  async connect() {
    await new Promise((resolveOpen, reject) => {
      this.socket.addEventListener('open', resolveOpen, { once: true });
      this.socket.addEventListener('error', reject, { once: true });
    });
    this.socket.addEventListener('message', (event) => {
      const message = JSON.parse(String(event.data));
      if (!message.id) return;
      const waiter = this.pending.get(message.id);
      if (!waiter) return;
      this.pending.delete(message.id);
      if (message.error) waiter.reject(new Error(message.error.message));
      else waiter.resolve(message.result);
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    const promise = new Promise((resolveSend, reject) => {
      this.pending.set(id, { resolve: resolveSend, reject });
    });
    this.socket.send(JSON.stringify({ id, method, params }));
    return promise;
  }

  close() {
    this.socket.close();
  }
}

const waitForChrome = async () => {
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      const pages = await fetch(`http://127.0.0.1:${chromePort}/json/list`).then((res) => res.json());
      const page = pages.find((entry) => entry.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(100);
  }
  throw new Error('Chrome did not expose a debugging page');
};

const evaluate = (cdp, expression) =>
  cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });

const waitFor = async (cdp, selector, timeout = 6000) => {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const result = await evaluate(cdp, `Boolean(document.querySelector(${JSON.stringify(selector)}))`);
    if (result.result.value) return;
    await sleep(80);
  }
  throw new Error(`Timed out waiting for ${selector}`);
};

const clickButton = (cdp, text) =>
  evaluate(
    cdp,
    `(() => {
      const target = [...document.querySelectorAll('button')]
        .find((button) => button.textContent.includes(${JSON.stringify(text)}));
      if (!target) throw new Error('Missing button: ' + ${JSON.stringify(text)});
      target.click();
    })()`
  );

const main = async () => {
  await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Could not bind capture server');
  const base = `http://127.0.0.1:${address.port}`;
  const profile = join(tmpdir(), `parcel-screenshots-${process.pid}`);
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      '--hide-scrollbars',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${chromePort}`,
      `--user-data-dir=${profile}`,
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  let cdp;
  try {
    cdp = new Cdp(await waitForChrome());
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    const setViewport = (width, height, deviceScaleFactor = 2) =>
      cdp.send('Emulation.setDeviceMetricsOverride', {
        width,
        height,
        deviceScaleFactor,
        mobile: true,
      });
    const navigate = async (path, selector) => {
      await cdp.send('Page.navigate', { url: `${base}${path}` });
      await waitFor(cdp, selector);
      await sleep(250);
    };
    const capture = async (name) => {
      const result = await cdp.send('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
        captureBeyondViewport: false,
      });
      await writeFile(join(outputDir, `${name}.png`), Buffer.from(result.data, 'base64'));
      console.log(`captured ${name}.png`);
    };

    await setViewport(520, 420);
    await navigate('/splash.html?shot=splash', '.open-btn');
    await capture('splash');

    await setViewport(420, 760);
    await navigate('/game.html?shot=unwrap', '.unwrap-stage');
    await capture('unwrap');

    await navigate('/game.html?shot=gather', '.app-tabs');
    await clickButton(cdp, 'Craft a parcel for a stranger');
    await waitFor(cdp, '.gather-stage canvas');
    await sleep(3400);
    await capture('gather');

    await navigate('/game.html?shot=craft', '.app-tabs');
    await clickButton(cdp, 'Craft a parcel for a stranger');
    await waitFor(cdp, '.material-seal-picker');
    await capture('craft');

    await navigate('/game.html?shot=wall', '.app-tabs');
    await clickButton(cdp, 'Wall');
    await waitFor(cdp, '.wall-grid');
    await capture('wall');

    await navigate('/game.html?shot=sendoff', '.app-tabs');
    await clickButton(cdp, 'Craft a parcel for a stranger');
    await waitFor(cdp, '.material-seal-picker');
    await clickButton(cdp, 'Send down the street');
    await waitFor(cdp, '.sendoff-stage');
    await sleep(2600);
    await capture('sendoff');
  } finally {
    cdp?.close();
    chrome.kill('SIGTERM');
    server.close();
  }
};

await main();
