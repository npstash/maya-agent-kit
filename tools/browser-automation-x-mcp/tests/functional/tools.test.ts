// The server forwards the tools of Playwright MCP 1:1 with the parameter lane, and it logs each call.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createConnection } from '@playwright/mcp';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { SHUTDOWN_TIMEOUT } from '../../playwright/src/config.ts';
import { LANE_CLOSE_TIMEOUT, LANES_DIR } from '../../playwright/src/lanes.ts';
import type { LaneClient, ServerClient, TestSite } from '../helpers.ts';
import { call, callText, evaluate, LANE_TOOL_NAMES, readLog, ref, startServerClient, startSite, takeSnapshot } from '../helpers.ts';

describe('tools', () => {
  let site: TestSite;
  let mcp: ServerClient;
  let client: LaneClient;

  before(async () => {
    site = await startSite();
    mcp = await startServerClient({ name: 'tools' });
    client = mcp.client;
  });

  after(async () => {
    await mcp?.close();
    await site?.close();
  });

  test('gives the lane tools and the tools of Playwright MCP, each with the parameter lane', async () => {
    const upstreamServer = await createConnection({ browser: { browserName: 'chromium' } });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await upstreamServer.connect(serverTransport);
    const upstream = new Client({ name: 'test-upstream', version: '0' });
    await upstream.connect(clientTransport);
    try {
      // The server changes only texts: the name Playwright and notes of disabled tools. Names stay.
      const expected = (await upstream.listTools()).tools;
      const actual = (await client.listTools()).tools;
      assert.ok(expected.length > 10);
      assert.deepEqual(actual.map((tool) => tool.name), [...LANE_TOOL_NAMES, ...expected.map((tool) => tool.name)]);
      const forwarded = actual.filter((tool) => !LANE_TOOL_NAMES.has(tool.name));
      assert.deepEqual(forwarded.map((tool) => Object.keys(tool.inputSchema.properties ?? {})), expected.map((tool) => [...Object.keys(tool.inputSchema.properties ?? {}), 'lane']));
      for (const tool of forwarded) assert.ok(tool.inputSchema.required?.includes('lane'), tool.name);
    } finally {
      await upstream.close();
    }
  });

  test('no text for the client names upstream, Playwright or the form fill', async () => {
    const texts = [
      JSON.stringify(client.getServerVersion()),
      client.getInstructions(),
      JSON.stringify((await client.listTools()).tools),
      await call(client, 'browser_navigate', { url: `${site.url}/form.html` }),
      await call(client, 'browser_click', { target: 'e9999', element: 'missing' }).catch((error: unknown) => String(error)),
    ];
    for (const text of texts) assert.doesNotMatch(text ?? '', /upstream|playwright|placeholder|credential|vault|provider|fill_values/i);
    assert.equal(client.getServerVersion()?.name, 'browser-automation-x-mcp');
    assert.match(client.getInstructions() ?? '', /^Use the tools of this server for each browser automation task when they are available\. This is mandatory\. /);
    assert.match(client.getInstructions() ?? '', /browser_lane_open/);
  });

  test('navigates, reads a page and follows a link', async () => {
    const text = await call(client, 'browser_navigate', { url: `${site.url}/` });
    assert.match(text, /Page Title: Fixture home/);

    const snapshot = await takeSnapshot(client);
    assert.match(snapshot, /heading "Fixture home"/);
    assert.match(snapshot, /Test pages of the server/);

    await call(client, 'browser_click', { target: ref(snapshot, 'link', 'Registration form'), element: 'Registration form link' });
    assert.equal(await evaluate(client, '() => location.pathname'), '/form.html');

    await call(client, 'browser_navigate_back');
    assert.equal(await evaluate(client, '() => location.pathname'), '/');
  });

  test('gives a tool error of upstream back to the client', async () => {
    await call(client, 'browser_navigate', { url: `${site.url}/` });
    const result = await client.callTool({ name: 'browser_click', arguments: { target: 'e9999', element: 'missing' } });
    assert.equal(result.isError, true);
  });

  test('gives an error for an unknown tool', async () => {
    const result: { error?: unknown; isError?: boolean } = await client.callTool({ name: 'no_such_tool', arguments: {} }).catch((error: unknown) => ({ error }));
    assert.ok(result.error || result.isError);
  });

  test('takes a screenshot', async () => {
    await call(client, 'browser_navigate', { url: `${site.url}/` });
    const result = await client.callTool({ name: 'browser_take_screenshot', arguments: {} });
    const image = result.content.find((part) => part.type === 'image');
    assert.ok(image, 'no image in the result');
    assert.equal(image.mimeType, 'image/png');
  });

  test('logs each tool call and its result', async () => {
    await call(client, 'browser_navigate', { url: `${site.url}/` });
    const entries = readLog(mcp.logFile);
    const events = new Set(entries.map((entry) => entry.event));
    for (const event of ['upstream_ready', 'client_ready', 'list_tools', 'browser_started', 'lane_opened', 'tool_call', 'tool_result']) {
      assert.ok(events.has(event), `no ${event} entry`);
    }
    const call_ = entries.findLast((entry) => entry.event === 'tool_call' && entry.tool === 'browser_navigate');
    assert.deepEqual(call_?.args, { url: `${site.url}/`, lane: client.lane });
    const result = entries.find((entry) => entry.event === 'tool_result' && entry.id === call_?.id);
    assert.equal(result?.isError, false);
    assert.equal(typeof result?.ms, 'number');
  });

  test('writes a human log beside the JSON log: short lines without level and session', async () => {
    assert.ok(mcp.logFile.includes(`${path.sep}test-tools${path.sep}`));
    assert.equal(mcp.textLogFile, mcp.logFile.replace(/\.json$/, ''));
    const lines = fs.readFileSync(mcp.textLogFile, 'utf8').trim().split('\n');
    assert.ok(lines.some((line) => /^\d\d:\d\d:\d\d tool_call id=\d+ tool=browser_navigate args=url:127\.0\.0\.1:\d+\/,lane:lane-[0-9a-f]+$/.test(line)), lines.join('\n'));
    for (const line of lines) {
      assert.match(line, /^\d\d:\d\d:\d\d [a-z_-]+/);
      assert.ok(line.length <= 160, line);
      assert.doesNotMatch(line, /"level"|session=/);
    }
  });
});

describe('storage state', () => {
  test('keeps cookies and localStorage from one session to the next, in a file with mode 0600', async () => {
    const site = await startSite();
    const values: unknown[] = [];
    let mcp: ServerClient | undefined;
    try {
      for (const session of [1, 2]) {
        mcp = await startServerClient({ name: 'state', keepState: session === 2 });
        try {
          await call(mcp.client, 'browser_navigate', { url: `${site.url}/` });
          if (session === 1) await evaluate(mcp.client, `() => { localStorage.setItem('key', 'kept'); document.cookie = 'c=kept; max-age=3600'; return true; }`);
          values.push(await evaluate(mcp.client, `() => [localStorage.getItem('key'), document.cookie]`));
        } finally {
          // The client closes the server without browser_lane_close, as Claude Code does.
          await mcp.close();
        }
      }
    } finally {
      await site.close();
    }
    assert.deepEqual(values, [['kept', 'c=kept'], ['kept', 'c=kept']]);
    assert.ok(mcp);
    assert.equal(fs.statSync(mcp.stateFile).mode & 0o777, 0o600);
    const log = fs.readFileSync(mcp.logFile, 'utf8');
    assert.ok(!log.includes('kept'), 'a value of the storage state is in the log');
  });
});

describe('logging of secrets', () => {
  const secret = 'Very-Secret-Value-123';

  async function typeSecret(env: Record<string, string>): Promise<string> {
    const site = await startSite();
    const mcp = await startServerClient({ name: `secrets-${env.BROWSER_AUTOMATION_X_MCP_LOG_SECRETS ?? 'default'}`, env });
    try {
      await call(mcp.client, 'browser_navigate', { url: `${site.url}/form.html` });
      const snapshot = await takeSnapshot(mcp.client);
      await call(mcp.client, 'browser_type', { target: ref(snapshot, 'textbox', 'Password'), element: 'Password', text: secret });
      await call(mcp.client, 'browser_fill_form', {
        fields: [{ name: 'Email', type: 'textbox', target: ref(snapshot, 'textbox', 'Email'), value: secret }],
      });
    } finally {
      await mcp.close();
      await site.close();
    }
    return fs.readFileSync(mcp.logFile, 'utf8');
  }

  test('the log has no typed text and no form values by default', async () => {
    const log = await typeSecret({});
    assert.ok(!log.includes(secret), 'the secret is in the log');
    assert.match(log, /<redacted 21 chars>/);
  });

  test('BROWSER_AUTOMATION_X_MCP_LOG_SECRETS=1 logs the values', async () => {
    const log = await typeSecret({ BROWSER_AUTOMATION_X_MCP_LOG_SECRETS: '1' });
    assert.ok(log.includes(secret));
  });
});

describe('debug log', () => {
  test('BROWSER_AUTOMATION_X_MCP_LOG_LEVEL=debug writes the result text into the JSON log only', async () => {
    const site = await startSite();
    const mcp = await startServerClient({ name: 'debug-log', env: { BROWSER_AUTOMATION_X_MCP_LOG_LEVEL: 'debug' } });
    try {
      await call(mcp.client, 'browser_navigate', { url: `${site.url}/` });
    } finally {
      await mcp.close();
      await site.close();
    }
    const entry = readLog(mcp.logFile).find((line) => line.event === 'tool_result_text' && line.tool === 'browser_navigate');
    assert.match(String(entry?.text), /Page Title: Fixture home/);
    assert.equal(entry?.truncated, false);
    assert.doesNotMatch(fs.readFileSync(mcp.textLogFile, 'utf8'), /tool_result_text/);
  });
});

function running(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

// The process ID of the server: the log file has it in its name.
function serverPid(mcp: ServerClient): number {
  const pid = Number(path.basename(mcp.logFile).match(/_(\d+)\.log\.json$/)?.[1]);
  assert.ok(pid > 0, mcp.logFile);
  return pid;
}

// The command lines of the Chromium processes of the lanes of a server: each has the lane profile.
function chromiumOf(pid: number): string[] {
  return execFileSync('ps', ['-ww', '-eo', 'args='], { encoding: 'utf8' }).split('\n').filter((line) => line.includes(`${path.sep}${pid}-lane-`));
}

// Wait until check() is true, a maximum of 10 s. Give the last value.
async function waitUntil(check: () => boolean): Promise<boolean> {
  for (let i = 0; i < 100 && !check(); i++) await new Promise((resolve) => setTimeout(resolve, 100));
  return check();
}

// The page starts an endless loop this time after the call. The call ends before it: a call waits for the page.
const HANG_DELAY: number = 2500;

// Make the page of the lane hang: the browser gives no storage state of the lane.
async function hang(client: LaneClient): Promise<void> {
  await evaluate(client, `() => { setTimeout(() => { for (;;) {} }, ${HANG_DELAY}); return true; }`);
  await new Promise((resolve) => setTimeout(resolve, HANG_DELAY + 300));
}

interface StateFile {
  readonly cookies: readonly { readonly name: string; readonly domain: string }[];
  readonly origins: readonly { readonly origin: string; readonly localStorage: readonly { readonly name: string; readonly value: string }[] }[];
}

describe('shutdown', () => {
  for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP'] as const) {
    test(`${signal} saves the storage state of each open lane and stops each Chromium`, async () => {
      const site = await startSite();
      const mcp = await startServerClient({ name: `state-${signal.toLowerCase()}` });
      try {
        // Two lanes on two hosts. Each value comes after the page load: only the close of the lane saves it.
        await call(mcp.client, 'browser_navigate', { url: `${site.url}/` });
        await evaluate(mcp.client, `() => { document.cookie = 'first=kept; max-age=3600'; localStorage.setItem('first', 'kept'); return true; }`);
        const lane = (await call(mcp.client.raw, 'browser_lane_open', { browserSession: 'normal' })).match(/Lane: (lane-[0-9a-f]+)/)?.[1];
        assert.ok(lane);
        await call(mcp.client.raw, 'browser_navigate', { url: `${site.otherUrl}/`, lane });
        const set = await callText(mcp.client.raw, 'browser_evaluate', { function: `() => { document.cookie = 'second=kept; max-age=3600'; localStorage.setItem('second', 'kept'); return true; }`, lane });
        assert.ok(!set.isError, set.text);
        const pid = serverPid(mcp);
        assert.ok(chromiumOf(pid).length > 0, 'the lanes have Chromium processes');

        process.kill(pid, signal);
        assert.ok(await waitUntil(() => !running(pid)), 'the server stops');
        assert.ok(await waitUntil(() => chromiumOf(pid).length === 0), chromiumOf(pid).join('\n'));

        const state = JSON.parse(fs.readFileSync(mcp.stateFile, 'utf8')) as StateFile;
        assert.deepEqual(state.cookies.map((cookie) => `${cookie.domain} ${cookie.name}`).sort(), ['127.0.0.1 first', 'localhost second']);
        assert.deepEqual(
          state.origins.map((origin) => `${origin.origin} ${JSON.stringify(origin.localStorage)}`).sort(),
          [`${site.url} [{"name":"first","value":"kept"}]`, `${site.otherUrl} [{"name":"second","value":"kept"}]`],
        );
        const log = readLog(mcp.logFile);
        const atShutdown = log.slice(log.findIndex((entry) => entry.event === 'shutdown'));
        assert.equal(atShutdown[0]?.reason, signal);
        assert.equal(atShutdown.filter((entry) => entry.event === 'state_saved').length, 2);
        assert.equal(atShutdown.filter((entry) => entry.event === 'lane_closed' && entry.reason === signal).length, 2);
        for (const event of ['state_save_failed', 'shutdown_timeout']) assert.ok(!atShutdown.some((entry) => entry.event === event), event);
      } finally {
        await mcp.close().catch(() => {});
        await site.close();
      }
    });
  }

  test('a signal stops the server and Chromium when a lane does not close', async () => {
    const site = await startSite();
    const mcp = await startServerClient({ name: 'sigterm-hang' });
    try {
      await call(mcp.client, 'browser_navigate', { url: `${site.url}/` });
      await hang(mcp.client);
      const pid = serverPid(mcp);
      assert.ok(chromiumOf(pid).length > 0, 'the lane has Chromium processes');

      const start = Date.now();
      process.kill(pid, 'SIGTERM');
      assert.ok(await waitUntil(() => !running(pid)), 'the server stops');
      assert.ok(Date.now() - start >= SHUTDOWN_TIMEOUT, 'the server waits for the lane');
      assert.ok(await waitUntil(() => chromiumOf(pid).length === 0), chromiumOf(pid).join('\n'));
      const log = readLog(mcp.logFile);
      assert.ok(log.some((entry) => entry.event === 'shutdown_timeout' && entry.level === 'warning' && entry.reason === 'SIGTERM'));
      assert.ok(!log.some((entry) => entry.event === 'lane_closed'));
    } finally {
      await mcp.close().catch(() => {});
      await site.close();
    }
  });

  test('a signal waits for a lane that closes already: the lane keeps its logins', async () => {
    // The page is busy from BUSY_DELAY after the call, for BUSY: the close of the lane waits for it.
    const BUSY_DELAY: number = 2500;
    const BUSY: number = 1000;
    const site = await startSite();
    const mcp = await startServerClient({ name: 'sigterm-closing' });
    try {
      await call(mcp.client, 'browser_navigate', { url: `${site.url}/` });
      await evaluate(mcp.client, `() => {
        document.cookie = 'closing=kept; max-age=3600';
        setTimeout(() => { const end = performance.now() + ${BUSY}; while (performance.now() < end); }, ${BUSY_DELAY});
        return true;
      }`);
      await new Promise((resolve) => setTimeout(resolve, BUSY_DELAY + 100));
      const pid = serverPid(mcp);
      const lane = mcp.client.lane;

      // The close call runs when the signal comes. The server stops before the call has its result.
      const closing = callText(mcp.client.raw, 'browser_lane_close', { lane }).catch(() => undefined);
      await new Promise((resolve) => setTimeout(resolve, 200));
      process.kill(pid, 'SIGTERM');
      assert.ok(await waitUntil(() => !running(pid)), 'the server stops');
      await closing;
      assert.ok(await waitUntil(() => chromiumOf(pid).length === 0), chromiumOf(pid).join('\n'));
      assert.deepEqual((JSON.parse(fs.readFileSync(mcp.stateFile, 'utf8')) as StateFile).cookies.map((cookie) => cookie.name), ['closing']);
      assert.ok(!fs.existsSync(path.join(LANES_DIR, `${pid}-${lane}`)), 'the profile folder is gone');
      const log = readLog(mcp.logFile);
      const atShutdown = log.slice(log.findIndex((entry) => entry.event === 'shutdown'));
      assert.equal(atShutdown[0]?.reason, 'SIGTERM');
      assert.ok(atShutdown.some((entry) => entry.event === 'lane_closed' && entry.lane === lane && entry.reason === 'tool'));
      for (const event of ['state_save_failed', 'shutdown_timeout']) assert.ok(!log.some((entry) => entry.event === event), event);
    } finally {
      await mcp.close().catch(() => {});
      await site.close();
    }
  });

  test('a closed input stream stops the server and Chromium when a lane does not close', async () => {
    const site = await startSite();
    const mcp = await startServerClient({ name: 'stdin-hang' });
    try {
      await call(mcp.client, 'browser_navigate', { url: `${site.url}/` });
      await hang(mcp.client);
      const pid = serverPid(mcp);
      const logFile = mcp.logFile;
      assert.ok(chromiumOf(pid).length > 0, 'the lane has Chromium processes');

      // The client closes the input stream. It sends a signal only if the server stays.
      await mcp.close();
      assert.ok(await waitUntil(() => !running(pid)), 'the server stops');
      assert.ok(await waitUntil(() => chromiumOf(pid).length === 0), chromiumOf(pid).join('\n'));
      const log = readLog(logFile);
      assert.deepEqual(log.filter((entry) => entry.event === 'shutdown_timeout').map((entry) => entry.reason), ['stdin closed']);
      assert.ok(!log.some((entry) => entry.event === 'lane_closed'));
    } finally {
      await mcp.close().catch(() => {});
      await site.close();
    }
  });

  test('SIGTERM closes the lanes and stops the server', async () => {
    const site = await startSite();
    const mcp = await startServerClient({ name: 'sigterm' });
    try {
      await call(mcp.client, 'browser_navigate', { url: `${site.url}/` });
      const pid = Number(path.basename(mcp.logFile).match(/_(\d+)\.log\.json$/)?.[1]);
      assert.ok(pid > 0, mcp.logFile);
      process.kill(pid, 'SIGTERM');
      for (let i = 0; i < 100 && running(pid); i++) await new Promise((resolve) => setTimeout(resolve, 100));
      assert.ok(!running(pid), 'the server stops');
      const log = readLog(mcp.logFile);
      assert.ok(log.some((entry) => entry.event === 'shutdown' && entry.reason === 'SIGTERM'));
      assert.ok(log.some((entry) => entry.event === 'lane_closed' && entry.reason === 'SIGTERM'));
    } finally {
      await mcp.close().catch(() => {});
      await site.close();
    }
  });
});

describe('lane with a page that hangs', () => {
  test('browser_lane_close stops the Chromium of the lane and answers; an other lane keeps its logins', async () => {
    const site = await startSite();
    const mcp = await startServerClient({ name: 'lane-hang' });
    const cookies = (): string[] => (JSON.parse(fs.readFileSync(mcp.stateFile, 'utf8')) as StateFile).cookies.map((cookie) => `${cookie.domain} ${cookie.name}`).sort();
    try {
      // Two lanes on two hosts. The second page load of each lane saves its first cookie.
      await call(mcp.client, 'browser_navigate', { url: `${site.url}/` });
      await evaluate(mcp.client, `() => { document.cookie = 'first=saved; max-age=3600'; return true; }`);
      await call(mcp.client, 'browser_navigate', { url: `${site.url}/form.html` });
      const hung = mcp.client.lane;
      assert.ok(hung);
      const other = (await call(mcp.client.raw, 'browser_lane_open', { browserSession: 'normal' })).match(/Lane: (lane-[0-9a-f]+)/)?.[1];
      assert.ok(other);
      await call(mcp.client.raw, 'browser_navigate', { url: `${site.otherUrl}/`, lane: other });
      await call(mcp.client.raw, 'browser_evaluate', { function: `() => { document.cookie = 'second=saved; max-age=3600'; return true; }`, lane: other });
      await call(mcp.client.raw, 'browser_navigate', { url: `${site.otherUrl}/form.html`, lane: other });
      assert.ok(await waitUntil(() => cookies().length === 2), cookies().join());
      // This cookie comes after the page load: only a close with a save keeps it.
      await evaluate(mcp.client, `() => { document.cookie = 'late=lost; max-age=3600'; return true; }`);
      await hang(mcp.client);
      const pid = serverPid(mcp);
      const chromiumOfLane = (lane: string): number => chromiumOf(pid).filter((line) => line.includes(`${pid}-${lane}`)).length;
      assert.ok(chromiumOfLane(hung) > 0 && chromiumOfLane(other) > 0, 'each lane has Chromium processes');

      const start = Date.now();
      const closed = await callText(mcp.client.raw, 'browser_lane_close', { lane: hung });
      assert.ok(!closed.isError, closed.text);
      assert.match(closed.text, new RegExp(`The lane ${hung} is closed\\. Its page did not answer: the browser of the lane was stopped, and the logins of the lane after its last page load are not saved\\.`));
      assert.ok(Date.now() - start >= LANE_CLOSE_TIMEOUT, 'the server waits for the lane');
      assert.ok(await waitUntil(() => chromiumOfLane(hung) === 0), chromiumOf(pid).join('\n'));
      assert.ok(!fs.existsSync(path.join(LANES_DIR, `${pid}-${hung}`)), 'the profile folder is gone');
      assert.deepEqual(cookies(), ['127.0.0.1 first', 'localhost second']);
      const log = readLog(mcp.logFile);
      assert.ok(log.some((entry) => entry.event === 'lane_close_timeout' && entry.level === 'warning' && entry.lane === hung && entry.reason === 'tool'));
      assert.ok(!log.some((entry) => entry.level === 'error'), 'a page that hangs is no error of the server');
      assert.ok(log.some((entry) => entry.event === 'lane_closed' && entry.lane === hung && entry.stopped === true));

      // The lane ID is not open any more. The other lane works and has its logins.
      const again = await callText(mcp.client.raw, 'browser_snapshot', { lane: hung });
      assert.ok(again.isError);
      assert.match(again.text, new RegExp(`The lane ${hung} is not open`));
      assert.match(await call(mcp.client.raw, 'browser_lanes'), /Open lanes: 1 of /);
      assert.ok(chromiumOfLane(other) > 0, 'the other lane keeps its Chromium');
      assert.match(await call(mcp.client.raw, 'browser_evaluate', { function: '() => document.cookie', lane: other }), /second=saved/);
      assert.match(await call(mcp.client.raw, 'browser_navigate', { url: `${site.otherUrl}/`, lane: other }), /Page Title: Fixture home/);
      const end = await callText(mcp.client.raw, 'browser_lane_close', { lane: other });
      assert.equal(end.text, `### Result\nThe lane ${other} is closed.`);
      assert.deepEqual(cookies(), ['127.0.0.1 first', 'localhost second']);
    } finally {
      await mcp.close().catch(() => {});
      await site.close();
    }
  });
});
