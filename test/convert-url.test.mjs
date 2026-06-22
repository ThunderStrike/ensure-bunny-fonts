import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { convertUrl } from "../src/convert-url.mjs";
import { runEnsureBunnyFonts } from "../src/scan.mjs";

test("rewrites Google Fonts CSS API v1 URLs", () => {
  assert.deepEqual(
    convertUrl("https://fonts.googleapis.com/css?family=Roboto:400,700&display=swap"),
    {
      type: "rewrite",
      from: "https://fonts.googleapis.com/css?family=Roboto:400,700&display=swap",
      to: "https://fonts.bunny.net/css?family=Roboto:400,700&display=swap",
      source: "Google Fonts CSS API v1",
    }
  );
});

test("rewrites Google Fonts CSS API v2 URLs", () => {
  assert.deepEqual(
    convertUrl("https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap"),
    {
      type: "rewrite",
      from: "https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap",
      to: "https://fonts.bunny.net/css2?family=Inter:wght@400;700&display=swap",
      source: "Google Fonts CSS API v2",
    }
  );
});

test("preserves CSS API query details exactly", () => {
  assert.equal(
    convertUrl("https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@200..900&family=Roboto+Mono:ital,wght@0,400;1,700&display=swap&text=Hello").to,
    "https://fonts.bunny.net/css2?family=Crimson+Pro:wght@200..900&family=Roboto+Mono:ital,wght@0,400;1,700&display=swap&text=Hello"
  );
});

test("rewrites Google Fonts CSS preconnect URLs", () => {
  assert.deepEqual(convertUrl("https://fonts.googleapis.com"), {
    type: "rewrite",
    from: "https://fonts.googleapis.com",
    to: "https://fonts.bunny.net",
    source: "Google Fonts preconnect",
  });
});

test("rewrites Google Fonts static preconnect URLs", () => {
  assert.deepEqual(convertUrl("https://fonts.gstatic.com"), {
    type: "rewrite",
    from: "https://fonts.gstatic.com",
    to: "https://fonts.bunny.net",
    source: "Google Fonts static preconnect",
  });
});

test("flags direct Google Fonts static file URLs for manual review", () => {
  const result = convertUrl("https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Mu4mxK.woff2");

  assert.equal(result.type, "unsupported-google-fonts");
  assert.equal(result.host, "fonts.gstatic.com");
  assert.match(result.reason, /static file URLs/);
});

test("flags unsupported Google Fonts API paths", () => {
  const result = convertUrl("https://fonts.googleapis.com/icon?family=Material+Icons");

  assert.equal(result.type, "unsupported-google-fonts");
  assert.equal(result.host, "fonts.googleapis.com");
});

test("flags Google Material icon families for manual review", () => {
  const result = convertUrl("https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined");

  assert.equal(result.type, "unsupported-google-fonts");
  assert.equal(result.host, "fonts.googleapis.com");
  assert.match(result.reason, /Material Icons and Material Symbols/);
});

test("counts existing Bunny Fonts URLs", () => {
  assert.deepEqual(convertUrl("https://fonts.bunny.net/css2?family=Inter&display=swap"), {
    type: "already-bunny-fonts",
    from: "https://fonts.bunny.net/css2?family=Inter&display=swap",
  });
});

test("ignores non-font URLs", () => {
  assert.equal(convertUrl("https://example.com/app.css"), null);
});

test("strips trailing prose punctuation while rewriting", () => {
  assert.equal(
    convertUrl("https://fonts.googleapis.com/css2?family=Inter&display=swap,").to,
    "https://fonts.bunny.net/css2?family=Inter&display=swap"
  );
});

test("scanner rewrites files when --write is used", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "ensure-bunny-fonts-"));
  const filePath = path.join(root, "index.html");

  await writeFile(
    filePath,
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" rel="stylesheet">\n'
  );

  try {
    await runEnsureBunnyFonts(["--root", root, "--write"]);

    assert.equal(
      await readFile(filePath, "utf8"),
      '<link rel="preconnect" href="https://fonts.bunny.net">\n<link rel="preconnect" href="https://fonts.bunny.net" crossorigin>\n<link href="https://fonts.bunny.net/css2?family=Inter:wght@400;700&display=swap" rel="stylesheet">\n'
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
