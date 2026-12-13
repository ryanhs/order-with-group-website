#!/usr/bin/env node
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const DEFAULT_BUCKET = "order-with-group-website";
const DEFAULT_DIR = "out";
const DEFAULT_ZONE = "insanasia.id";
const CONCURRENCY = 6;

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || "application/octet-stream";
}

function formatLogStamp(date = new Date()) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function createLogger(logPath) {
  const lines = [];
  const write = async (level, msg) => {
    const line = `[${new Date().toISOString()}] [${level}] ${msg}`;
    lines.push(line);
    if (level === "ERROR") {
      console.error(line);
    } else {
      console.log(line);
    }
    await fs.appendFile(logPath, `${line}\n`, "utf8");
  };
  return {
    info: (msg) => write("INFO", msg),
    error: (msg) => write("ERROR", msg),
  };
}

function parseArgs(argv) {
  const opts = {
    bucket: process.env.R2_BUCKET || DEFAULT_BUCKET,
    dir: DEFAULT_DIR,
    zone: process.env.CLOUDFLARE_ZONE || DEFAULT_ZONE,
    dryRun: false,
    purge: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--purge") {
      opts.purge = true;
    } else if (arg === "--bucket" && argv[i + 1]) {
      opts.bucket = argv[++i];
    } else if (arg === "--dir" && argv[i + 1]) {
      opts.dir = argv[++i];
    } else if (arg === "--zone" && argv[i + 1]) {
      opts.zone = argv[++i];
    }
  }
  return opts;
}

async function collectFiles(rootDir, currentDir = rootDir) {
  const entries = await fs.readdir(currentDir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(rootDir, fullPath)));
    } else if (entry.isFile()) {
      const key = path.relative(rootDir, fullPath).split(path.sep).join("/");
      files.push({ fullPath, key });
      // R2 has no "/page -> page.html" fallback, so also upload each page
      // under its extensionless key.
      if (key.endsWith(".html") && key !== "index.html") {
        files.push({ fullPath, key: key.slice(0, -".html".length) });
      }
    }
  }
  return files;
}

async function uploadFile(bucket, file, dryRun) {
  const contentType = getMimeType(file.fullPath);
  const args = [
    "r2",
    "objects",
    "put",
    file.key,
    "--bucket-name",
    bucket,
    "--file",
    file.fullPath,
    "--content-type",
    contentType,
    "-q",
  ];
  if (dryRun) {
    args.push("--dry-run");
  }
  await execFileAsync("cf", args, { maxBuffer: 1024 * 1024 });
}

async function runPool(items, concurrency, worker) {
  let index = 0;
  async function next() {
    while (index < items.length) {
      const current = items[index++];
      await worker(current);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, () => next()),
  );
}

async function purgeCache(zone) {
  await execFileAsync("cf", [
    "cache",
    "purge",
    "--zone",
    zone,
    "--force",
    "--body",
    JSON.stringify({ purge_everything: true }),
    "-q",
  ]);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const logsDir = path.resolve(process.cwd(), "logs");
  await fs.mkdir(logsDir, { recursive: true });
  const logPath = path.join(logsDir, `deploy-r2-${formatLogStamp()}.log`);
  const log = createLogger(logPath);

  await log.info(`Log file: ${logPath}`);
  await log.info(
    `Start R2 deploy (bucket=${opts.bucket}, dir=${opts.dir}, zone=${opts.zone}, dryRun=${opts.dryRun}, purge=${opts.purge})`,
  );

  try {
    const outDir = path.resolve(process.cwd(), opts.dir);
    const files = await collectFiles(outDir);

    if (files.length === 0) {
      await log.error(`No files found in ${outDir}. Run build first.`);
      await log.info(`End R2 deploy (exitCode=1) — log: ${logPath}`);
      process.exit(1);
    }

    await log.info(
      `${opts.dryRun ? "[dry-run] " : ""}Uploading ${files.length} files from ${opts.dir}/ to r2://${opts.bucket} via \`cf r2 objects put\`...`,
    );

    let completed = 0;
    await runPool(files, CONCURRENCY, async (file) => {
      await uploadFile(opts.bucket, file, opts.dryRun);
      completed += 1;
      if (completed % 15 === 0 || completed === files.length) {
        await log.info(`Uploaded ${completed}/${files.length}`);
      }
    });

    if (opts.purge && !opts.dryRun) {
      await log.info(
        `Purging Cloudflare cache for ${opts.zone} via \`cf cache purge --zone ${opts.zone} --force\`...`,
      );
      await purgeCache(opts.zone);
      await log.info("Cache purged.");
    }

    await log.info(`End R2 deploy (exitCode=0) — log: ${logPath}`);
  } catch (err) {
    const detail = err?.stderr || err?.message || String(err);
    const code = typeof err?.code === "number" ? err.code : 1;
    await log.error(`R2 deploy failed (exitCode=${code}): ${detail}`);
    await log.info(`End R2 deploy (exitCode=1) — log: ${logPath}`);
    process.exit(1);
  }
}

main();
