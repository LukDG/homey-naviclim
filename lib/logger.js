'use strict';

// In-memory log for the settings page: a ring buffer limited to 256 KB, newest line first when read.
// When the limit is reached the oldest lines are dropped. Nothing is written to disk; the log is empty
// again after the app restarts.

const MAX_BYTES = 256 * 1024;
const OVERHEAD = 48; // rough cost of the time stamp, level and bookkeeping per line
const MAX_LINE_CHARS = 2000;

// Lines about the Zigbee traffic end up on the "Zigbee" tab.
const ZIGBEE = /raw:|Writing |0xFC03|attribute|cluster|Read \S+ failed|Report|Zigbee/i;

let entries = [];
let bytes = 0;
let nextId = 1;
const boot = Date.now();

function format(args) {
  return args.map((arg) => {
    if (typeof arg === 'string') return arg;
    if (arg instanceof Error) return arg.message || String(arg);
    if (arg === undefined) return 'undefined';
    try {
      const json = JSON.stringify(arg);
      return json === undefined ? String(arg) : json;
    } catch (err) {
      return String(arg);
    }
  }).join(' ');
}

function add(level, source, args) {
  let message = format(args);
  if (message.length > MAX_LINE_CHARS) message = `${message.slice(0, MAX_LINE_CHARS)}…`;
  const src = String(source || 'app');
  const entry = {
    id: nextId++,
    t: Date.now(),
    level,
    src,
    msg: message,
    zigbee: ZIGBEE.test(message),
    size: Buffer.byteLength(message) + Buffer.byteLength(src) + OVERHEAD,
  };
  entries.push(entry);
  bytes += entry.size;
  let drop = 0;
  while (bytes > MAX_BYTES && drop < entries.length - 1) bytes -= entries[drop++].size;
  if (drop) entries = entries.slice(drop);
}

// Adds instance.logInfo and instance.logError. They write to this log and then call the Homey
// instance.log / instance.error, so the console keeps working. (The SDK makes log and error read-only,
// so they cannot be replaced.) Both are plain functions, so .catch(this.logError) works.
function attach(instance, source) {
  const name = typeof source === 'function' ? source : () => source;
  const label = () => { try { return name(); } catch (err) { return 'app'; } };
  instance.logInfo = (...args) => {
    add('info', label(), args);
    instance.log(...args);
  };
  instance.logError = (...args) => {
    add('error', label(), args);
    instance.error(...args);
  };
}

function matches(entry, tab) {
  if (tab === 'errors') return entry.level === 'error' || entry.level === 'warn';
  if (tab === 'zigbee') return entry.zigbee;
  return true;
}

// Lines newer than `after`, newest first. `tab`: all | zigbee | errors.
function read({ after = 0, tab = 'all', limit = 1000 } = {}) {
  const out = [];
  for (let i = entries.length - 1; i >= 0 && out.length < limit; i--) {
    const entry = entries[i];
    if (entry.id <= after) break;
    if (matches(entry, tab)) {
      out.push({
        id: entry.id, t: entry.t, level: entry.level, src: entry.src, msg: entry.msg, zigbee: entry.zigbee,
      });
    }
  }
  return {
    boot,
    last: nextId - 1,
    bytes,
    max: MAX_BYTES,
    count: entries.length,
    entries: out,
  };
}

function clear() {
  entries = [];
  bytes = 0;
}

module.exports = {
  add, attach, read, clear, MAX_BYTES,
};
