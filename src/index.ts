#!/usr/bin/env bun

import { fileURLToPath } from "node:url";
import { runCli } from "./cli";

export * from "./ast";
export * from "./compiler";
export * from "./lexer";
export * from "./parser";
export * from "./runtime";
export * from "./tokens";

export { runFaithFile, runFaithSource } from "./cli";
export type { RunFaithOptions } from "./cli";

const isMain =
	import.meta.main ?? process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
	await runCli(process.argv.slice(2));
}
