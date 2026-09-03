#!/usr/bin/env bun

import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
	bundleFaithFileToJsModule,
	bundleFaithFileToFullJsModule,
	compileFaithToJsBody,
	compileFaithToJsModule,
} from "./compiler";
import { mokoszCommand } from "./mokosz";
import { repl } from "./repl";
import { createFaithRuntime, FaithRuntime } from "./runtime";

export * from "./ast";
export * from "./compiler";
export * from "./lexer";
export * from "./parser";
export * from "./runtime";
export * from "./tokens";

// biome-ignore lint/complexity/useArrowFunction: .
const AsyncFunction = Object.getPrototypeOf(async function () {})
	.constructor as new (
	...args: string[]
) => (runtime: FaithRuntime) => Promise<void>;

export interface RunFaithOptions {
	baseDir?: string;
	args?: string[];
	runtime?: FaithRuntime;
	onlyFunctions?: boolean;
}

export async function runFaithSource(
	source: string,
	options: RunFaithOptions = {},
): Promise<FaithRuntime> {
	const runtime =
		options.runtime ??
		createFaithRuntime({
			baseDir: options.baseDir,
		});

	runtime.setImportHandler(async (importedSource, importRuntime) => {
		await runFaithSource(importedSource, {
			runtime: importRuntime,
		});
	});
	runtime.setExportHandler(async (exportedSource, exportRuntime) => {
		await runFaithSource(exportedSource, {
			runtime: exportRuntime,
			onlyFunctions: true,
		});
	});

	if (options.args !== undefined && options.runtime === undefined) {
		runtime.setArgv(options.args);
	}

	const body = compileFaithToJsBody(source, {
		onlyFunctions: options.onlyFunctions,
	});
	const fn = new AsyncFunction("__rt", `"use strict";\n${body}`);
	await fn(runtime);
	return runtime;
}

export async function runFaithFile(
	path: string,
	args: string[] = [],
): Promise<FaithRuntime> {
	const source = readFileSync(path, "utf8");
	return runFaithSource(source, {
		baseDir: dirname(path),
		args,
	});
}

async function runCli(argv: string[]) {
	const { values, positionals } = parseArgs({
		args: argv,
		allowPositionals: true,
		strict: true,
		options: {
			bundle: {
				type: "boolean",
				short: "b",
			},
			"bundle-full": {
				type: "boolean",
				short: "c",
			},
			emit: {
				type: "boolean",
				short: "e",
			},
			help: {
				type: "boolean",
				short: "h",
			},
			repl: {
				type: "boolean",
				short: "r",
			},
		},
	});

	if (values.help) {
		printUsage();
		return;
	}

	if (positionals[0] === "mokosz") {
		await mokoszCommand(positionals.slice(1), process.cwd());
		return;
	}

	const positionalRepl = positionals[0] === "repl";
	const selectedModes =
		Number(Boolean(values.bundle)) +
		Number(Boolean(values["bundle-full"])) +
		Number(Boolean(values.emit)) +
		Number(Boolean(values.repl)) +
		Number(positionalRepl);
	if (selectedModes > 1) {
		process.stderr.write(
			"Choose only one of --emit, --bundle, --bundle-full, or --repl.\n",
		);
		process.exit(1);
	}

	if (values.repl || positionalRepl) {
		await repl(runFaithSource);
		return;
	}

	if (values.bundle) {
		const path = positionals[0];
		if (path === undefined) {
			printUsage();
			process.exit(1);
		}
		process.stdout.write(
			bundleFaithFileToJsModule({
				entryPath: path,
			}),
		);
		return;
	}

	if (values["bundle-full"]) {
		const path = positionals[0];
		if (path === undefined) {
			printUsage();
			process.exit(1);
		}
		process.stdout.write(
			await bundleFaithFileToFullJsModule({
				entryPath: path,
			}),
		);
		return;
	}

	if (values.emit) {
		const path = positionals[0];
		if (path === undefined) {
			printUsage();
			process.exit(1);
		}
		process.stdout.write(compileFaithToJsModule(readFileSync(path, "utf8")));
		return;
	}

	if (positionals.length === 0 && !process.stdin.isTTY) {
		await runFaithSource(readFileSync(0, "utf8"), {
			baseDir: process.cwd(),
		});
		return;
	}

	if (positionals.length === 0) {
		printUsage();
		return;
	}

	await runFaithFile(positionals[0], positionals.slice(1));
}

function printUsage() {
	console.log("Faith-- JS runtime");
	console.log("Usage: faith-- <file.faith> [args...]");
	console.log("  --emit, -e 	                    show js output");
	console.log("  --bundle, -b                     bundle to one file");
	console.log(
		"  --bundle-full, -c                bundle to one file with runtime pasted",
	);
	console.log("  --repl, -r                       start interactive repl");
	console.log("  repl                             start interactive repl");
}

const isMain =
	import.meta.main ?? process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
	await runCli(process.argv.slice(2));
}
