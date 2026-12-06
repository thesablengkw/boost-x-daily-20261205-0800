// Boost X entry for boost-x-daily-20261205-0800.
// The whole job of this program is deliberately tiny: take the list of
// quote posts that lives beside it in POSTS.json, sanity-check every
// address on the list, and place an identical copy into the output
// folder the runner points at. Nothing is fetched, nothing is random,
// so two runs always leave byte-identical output behind.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

type PostList = { posts: string[] };

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "POSTS.json");

function loadPostList(path: string): PostList {
  const raw = readFileSync(path, "utf8");
  const parsed = JSON.parse(raw) as Partial<PostList>;
  if (!Array.isArray(parsed.posts) || parsed.posts.length === 0) {
    throw new Error("POSTS.json must carry a non-empty posts array");
  }
  if (parsed.posts.length > 4) {
    throw new Error("POSTS.json may name at most four posts");
  }
  return parsed as PostList;
}

function checkAddress(address: string): void {
  // Every entry has to be one of our own public X post addresses.
  const shape = /^https:\/\/(x\.com|twitter\.com)\/[A-Za-z0-9_]+\/status\/\d+$/;
  if (!shape.test(address)) {
    throw new Error(`unrecognised post address: ${address}`);
  }
}

function summarise(list: PostList): string {
  // A short human-readable line for the run log: how many posts, and
  // the numeric id of each one, in the order POSTS.json names them.
  const ids = list.posts.map((address) => address.split("/").pop());
  return `${list.posts.length} post(s): ${ids.join(", ")}`;
}

function destinationDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.trim().length > 0) return fromEnv;
  return "/output";
}

function main(): void {
  if (!existsSync(sourcePath)) {
    throw new Error(`missing POSTS.json next to main.ts at ${sourcePath}`);
  }
  const list = loadPostList(sourcePath);
  const seen = new Set<string>();
  for (const address of list.posts) {
    checkAddress(address);
    if (seen.has(address)) {
      throw new Error(`duplicate post address: ${address}`);
    }
    seen.add(address);
  }
  const target = destinationDir();
  mkdirSync(target, { recursive: true });
  copyFileSync(sourcePath, join(target, "POSTS.json"));
  console.log(`copied ${summarise(list)} to ${target}/POSTS.json`);
}

main();
