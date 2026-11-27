#!/usr/bin/env node
import { createWriteStream } from 'node:fs';
import { resolve } from 'node:path';
import { get as httpsGet } from 'node:https';
import { get as httpGet } from 'node:http';
import { pipeline } from 'node:stream/promises';
import { exit } from 'node:process';
import { argv } from 'node:process';
import { TextDecoder } from 'node:util';

/**
 * Simple argument parser: --key value or --flag
 */
function parseArgs() {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

/**
 * Fetch data from a URL (http or https) and return as string.
 */
async function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? httpsGet : httpGet;
    client(url, (res) => {
      if (res.statusCode && res.statusCode >= 400) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const decoder = new TextDecoder();
        resolve(decoder.decode(Buffer.concat(chunks)));
      });
    }).on('error', reject);
  });
}

/**
 * Parse a JSON string into an object.
 */
export function parseJSON(text) {
  return JSON.parse(text);
}

/**
 * Very small CSV parser: first line = header, remaining lines = rows.
 * Returns array of objects.
 */
export function parseCSV(text) {
  const lines = text.trim().split(/\r?
/);
  const header = lines.shift().split(',');
  return lines.map((line) => {
    const values = line.split(',');
    const obj = {};
    header.forEach((h, i) => {
      obj[h.trim()] = values[i]?.trim() ?? '';
    });
    return obj;
  });
}

/**
 * Serialize data to pretty‑printed JSON.
 */
export function serialize(data) {
  return JSON.stringify(data, null, 2);
}

/**
 * Main execution flow.
 */
async function main() {
  const args = parseArgs();

  let raw;
  if (args.url) {
    raw = await fetchUrl(args.url);
  } else if (args.data) {
    raw = args.data;
  } else {
    console.error('No input source provided. Use --url or --data.');
    exit(1);
  }

  let parsed;
  if (args.json) {
    parsed = parseJSON(raw);
  } else if (args.csv) {
    parsed = parseCSV(raw);
  } else {
    console.error('No format flag supplied. Use --json or --csv.');
    exit(1);
  }

  const output = serialize(parsed);

  if (args.out) {
    const outPath = resolve(process.cwd(), args.out);
    const stream = createWriteStream(outPath, { encoding: 'utf8' });
    stream.write(output);
    stream.end();
  } else {
    console.log(output);
  }

  exit(0);
}

await main();