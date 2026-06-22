#!/usr/bin/env node

import { runEnsureBunnyFonts } from "../src/scan.mjs";

await runEnsureBunnyFonts(process.argv.slice(2));
