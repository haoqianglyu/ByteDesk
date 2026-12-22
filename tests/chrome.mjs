// Drives a real Chrome over its own protocol, for what only a browser can tell: touch, scrolling, focus.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json' };
export const chromePath = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(path => path && existsSync(path));

/** Serves a built site on a free port; `change` may edit a page on the way. */
export async function serve(root, change = html => html) {
 const server = createServer((request, response) => {
  let file = join(root, decodeURIComponent(new URL(request.url, 'http://x').pathname));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { response.writeHead(404).end(); return; }
  response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(extname(file) === '.html' ? change(readFileSync(file, 'utf8')) : readFileSync(file));
 });
 await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
 return { url: `http://127.0.0.1:${server.address().port}`, close: () => { server.closeAllConnections(); server.close(); } };
}

export async function launch() {
 const profile = mkdtempSync(join(tmpdir(), 'bytedesk-chrome-'));
 const child = spawn(chromePath, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
 const address = await new Promise((resolve, reject) => {
  let log = '';
  child.stderr.on('data', chunk => { log += chunk; const found = log.match(/ws:\/\/\S+/); if (found) resolve(found[0]); });
  child.on('exit', () => reject(new Error(`Chrome did not start: ${log}`)));
 });
 const { host } = new URL(address);
 const pages = [];
 return {
  async open(url, { width, height, touch = false, reducedMotion = true, script = true }) {
   const target = await (await fetch(`http://${host}/json/new?about:blank`, { method: 'PUT' })).json();
   const socket = new WebSocket(target.webSocketDebuggerUrl);
   await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
   pages.push(socket);
   let id = 0; const waiting = new Map(), once = new Map();
   socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) { const { resolve, reject } = waiting.get(message.id); waiting.delete(message.id); message.error ? reject(new Error(message.error.message)) : resolve(message.result); }
    else once.get(message.method)?.();
   };
   const send = (method, params = {}) => new Promise((resolve, reject) => { waiting.set(++id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params })); });
   await send('Page.enable');
   await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
   if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
   await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference' }] });
   if (!script) await send('Emulation.setScriptExecutionDisabled', { value: true });
   const loaded = new Promise(resolve => once.set('Page.loadEventFired', resolve));
   await send('Page.navigate', { url });
   await loaded;
   const evaluate = async expression => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
   };
   return {
    send, evaluate,
    /** Waits until an expression is true in the page. */
    async until(expression) {
     for (const end = Date.now() + 5000; Date.now() < end; await new Promise(resolve => setTimeout(resolve, 30))) if (await evaluate(expression)) return;
     throw new Error(`Still not true: ${expression}`);
    },
    async key(key, code, modifiers = 0) {
     const text = key.length === 1 ? key : key === 'Enter' ? '\r' : undefined;
     await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, text, modifiers, windowsVirtualKeyCode: { Tab: 9, Enter: 13, ArrowLeft: 37, ArrowRight: 39 }[key] ?? key.charCodeAt(0) });
     await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers });
    },
    async mouse(type, x, y, extra = {}) { await send('Input.dispatchMouseEvent', { type, x, y, button: 'none', ...extra }); },
    async click(x, y, count = 1) {
     for (let n = 1; n <= count; n++) for (const [type, buttons] of [['mousePressed', 1], ['mouseReleased', 0]]) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: n });
    },
    /** Fingers along a list of positions: [[finger, finger], …]. */
    async touch(path) {
     const points = fingers => fingers.map(([x, y], id) => ({ x, y, id }));
     await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(path[0]) });
     for (const fingers of path.slice(1)) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(fingers) }); await new Promise(resolve => setTimeout(resolve, 20)); }
     await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
     await new Promise(resolve => setTimeout(resolve, 80));
    },
   };
  },
  async close() {
   for (const socket of pages) socket.close();
   const gone = new Promise(resolve => child.once('exit', resolve));
   child.kill('SIGKILL'); await gone;
   try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* A helper process may still be writing. */ }
  },
 };
}
