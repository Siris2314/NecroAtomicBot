const dns = require("node:dns/promises");
const { BlockList } = require("node:net");

// Small wrapper around Node's built-in fetch: timeout, status check and body parsing.
const USER_AGENT = "Mozilla/5.0 (X11; Linux x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

// Some sites refuse programs that look like a browser, but let a bot in that says what it is.
const BOT_HEADERS = { "User-Agent": "DiscordBot (https://github.com/Siris2314/NecroAtomicBot, 3.0.0)" };

const MAX_FILE = 25 * 1024 * 1024;

const PRIVATE = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
]) PRIVATE.addSubnet(address, prefix, "ipv4");
for (const [address, prefix] of [["::", 127], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["64:ff9b::", 96]]) {
  PRIVATE.addSubnet(address, prefix, "ipv6");
}

class HttpError extends Error {
  constructor(status, url, body) {
    super(`HTTP ${status} from ${new URL(url).host}`);
    this.status = status;
    this.body = body;
  }
}

/**
 * @param {string} url
 * @param {{ method?: string, headers?: object, body?: any, query?: object, timeout?: number }} [options]
 */
async function request(url, { method = "GET", headers = {}, body, query, timeout = 20_000 } = {}) {
  const target = new URL(url);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null) target.searchParams.set(key, String(value));
  }

  const isPlainObject = body && Object.getPrototypeOf(body) === Object.prototype;
  const response = await fetch(target, {
    method,
    headers: {
      "User-Agent": USER_AGENT,
      ...(isPlainObject ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: isPlainObject ? JSON.stringify(body) : body,
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) {
    throw new HttpError(response.status, target.href, await response.text().catch(() => ""));
  }
  return response;
}

/**
 * Throws when a link that a member typed leads into the bot's own network,
 * for example to the database or to the settings page of the cloud server.
 */
async function assertPublic(url) {
  const { protocol, hostname } = new URL(url);
  if (!/^https?:$/.test(protocol)) throw new Error("Only http and https links can be opened");
  const addresses = await dns.lookup(hostname.replace(/^\[|\]$/g, ""), { all: true });
  if (addresses.some(({ address, family }) => PRIVATE.check(address, family === 6 ? "ipv6" : "ipv4"))) {
    throw new Error("That link leads to a private address");
  }
}

/** Opens a link that may come from a member. Every redirect is checked as well. */
async function openPublic(url, { signal } = {}) {
  let target = url;
  for (let redirects = 0; redirects < 5; redirects++) {
    await assertPublic(target);
    const response = await fetch(target, { headers: { "User-Agent": USER_AGENT }, redirect: "manual", signal });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      target = new URL(location, target).href;
      continue;
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new HttpError(response.status, target, "");
    }
    return response;
  }
  throw new Error("That link redirects too often");
}

/** Downloads a file from a link that may come from a member. */
async function getPublicFile(url, { timeout = 20_000, maxSize = MAX_FILE } = {}) {
  const response = await openPublic(url, { signal: AbortSignal.timeout(timeout) });
  const parts = [];
  let size = 0;
  for await (const part of response.body) {
    size += part.length;
    if (size > maxSize) throw new Error("That file is too big");
    parts.push(part);
  }
  return Buffer.concat(parts);
}

module.exports = {
  BOT_HEADERS,
  assertPublic,
  openPublic,
  getPublicFile,
  HttpError,
  request,
  getJSON: async (url, options) => (await request(url, options)).json(),
  getText: async (url, options) => (await request(url, options)).text(),
  getBuffer: async (url, options) => Buffer.from(await (await request(url, options)).arrayBuffer()),
};
