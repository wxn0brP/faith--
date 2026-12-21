import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import {
	bundleFaithFileToJsModule,
	bundleFaithFileToFullJsModule,
	bundleFaithFileToWebModule,
	compileFaithToJsBody,
	compileFaithToJsModule,
} from "./compiler";
import { mokoszCommand } from "./mokosz";
import { repl } from "./repl";
import { createFaithRuntime, FaithRuntime } from "./runtime";

export interface RunFaithOptions {
	baseDir?: string;
	args?: string[];
	runtime?: FaithRuntime;
	onlyFunctions?: boolean;
	seed?: number;
}

export async function runFaithSource(
	source: string,
	options: RunFaithOptions = {},
) {
	const runtime =
		options.runtime ??
		createFaithRuntime({
			baseDir: options.baseDir,
			seed: options.seed,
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
	const AsyncFunction = Object.getPrototypeOf(async () => {})
		.constructor as new (
		...args: string[]
	) => (runtime: FaithRuntime) => Promise<void>;
	const fn = new AsyncFunction("__rt", `"use strict";\n${body}`);
	await fn(runtime);
	return runtime;
}

export async function runFaithFile(
	path: string,
	args: string[] = [],
	options: RunFaithOptions = {},
) {
	const source = readFileSync(path, "utf8");
	return runFaithSource(source, {
		...options,
		baseDir: dirname(path),
		args,
	});
}

async function runTryCommand(target: string, seed: number | undefined) {
	let files: string[];
	if (statSync(target).isDirectory()) {
		files = readdirSync(target)
			.filter(name => name.endsWith(".faith"))
			.map(name => join(target, name));
	} else {
		files = [
			target,
		];
	}

	let passed = 0;
	let failed = 0;
	for (const path of files) {
		const source = readFileSync(path, "utf8");
		const expected = expectedOutput(source);
		const seedMatch = source.match(/^#\s*seed:\s*(\S+)\s*$/m);
		const fileSeed = seedMatch === null ? undefined : Number(seedMatch[1]);
		const lines: string[] = [];

		try {
			await runFaithSource(source, {
				runtime: createFaithRuntime({
					baseDir: dirname(path),
					seed: fileSeed ?? seed,
					output: line => lines.push(line),
				}),
			});
		} catch (error) {
			console.error(
				`ERROR: ${path}: ${error instanceof Error ? error.message : String(error)}`,
			);
			failed += 1;
			continue;
		}

		if (expected === null) {
			console.log(`SKIP: ${path}`);
			continue;
		}
		const actual = lines.join("\n");
		if (actual === expected) {
			console.log(`MATCH: ${path}`);
			passed += 1;
			continue;
		}
		console.error(`DRIFT: ${path}`);
		console.error(`  expected: ${JSON.stringify(expected)}`);
		console.error(`  actual:   ${JSON.stringify(actual)}`);
		failed += 1;
	}

	console.log(`try: ${passed} matched, ${failed} drifted`);
	if (failed > 0) {
		process.exit(1);
	}
}

function expectedOutput(source: string) {
	const expected: string[] = [];
	for (const line of source.split(/\r?\n/)) {
		const match = line.match(/^#\s*expect:\s?(.*)$/);
		if (match !== null) {
			expected.push(match[1]);
		}
	}
	return expected.length === 0 ? null : expected.join("\n");
}

function validateFaithFile(path: string) {
	let source: string;
	try {
		source = readFileSync(path, "utf8");
	} catch (e) {
		console.error(`Cannot read file: ${path}`);
		process.exit(1);
	}

	const lines = source.split("\n");

	try {
		compileFaithToJsBody(source, {});
		console.log(`OK: ${path}`);
	} catch (e) {
		const err = e as Error;
		const match = err.message.match(/at (\d+):(\d+)/);

		if (match) {
			const line = Number.parseInt(match[1], 10);
			const column = Number.parseInt(match[2], 10);
			const sourceLine = lines[line - 1] || "";

			console.error(`Error in ${path}:${line}:${column}`);
			console.error("");
			console.error(`  ${line} | ${sourceLine}`);
			console.error(
				`  ${" ".repeat(String(line).length)} | ${" ".repeat(column - 1)}^`,
			);
			console.error("");
			console.error(err.message.replace(/ at \d+:\d+$/, ""));
		} else {
			console.error(`Error in ${path}`);
			console.error(err.message);
		}
		process.exit(1);
	}
}

export async function runCli(argv: string[]) {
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
			seed: {
				type: "string",
			},
			web: {
				type: "boolean",
				short: "w",
			},
		},
	});

	if (values.help) {
		printUsage();
		return;
	}

	const seedValue = values.seed;
	let seed: number | undefined;
	if (seedValue !== undefined) {
		seed = Number(seedValue);
		if (!Number.isFinite(seed)) {
			console.error("--seed requires a number");
			process.exit(1);
		}
		seed = Math.trunc(seed);
	}

	if (positionals[0] === "mokosz") {
		await mokoszCommand(positionals.slice(1), process.cwd());
		return;
	}

	if (positionals[0] === "47") {
		const path = positionals[1];
		if (path === undefined) {
			console.error("Usage: faith-- 47 <file.faith>");
			process.exit(1);
		}
		validateFaithFile(path);
		return;
	}

	if (positionals[0] === "try") {
		const target = positionals[1];
		if (target === undefined) {
			console.error("Usage: faith-- try <file.faith|dir>");
			process.exit(1);
		}
		await runTryCommand(target, seed);
		return;
	}

	const positionalRepl = positionals[0] === "repl";
	const selectedModes =
		Number(Boolean(values.bundle)) +
		Number(Boolean(values["bundle-full"])) +
		Number(Boolean(values.emit)) +
		Number(Boolean(values.repl)) +
		Number(Boolean(values.web)) +
		Number(positionalRepl);
	if (selectedModes > 1) {
		process.stderr.write(
			"Choose only one of --emit, --bundle, --bundle-full, --web, or --repl.\n",
		);
		process.exit(1);
	}

	if (values.repl || positionalRepl) {
		await repl(runFaithSource, {
			seed,
		});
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

	if (values.web) {
		const path = positionals[0];
		if (path === undefined) {
			printUsage();
			process.exit(1);
		}
		process.stdout.write(
			await bundleFaithFileToWebModule({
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
			seed,
		});
		return;
	}

	if (positionals.length === 0) {
		printUsage();
		return;
	}

	await runFaithFile(positionals[0], positionals.slice(1), {
		seed,
	});
}

function printUsage() {
	console.log("Faith-- JS runtime");
	console.log("Usage: faith-- <file.faith> [args...]");
	console.log("  --emit, -e 	                    show js output");
	console.log("  --bundle, -b                     bundle to one file");
	console.log(
		"  --bundle-full, -c                bundle to one file with runtime pasted",
	);
	console.log(
		"  --web, -w                        bundle to browser-compatible js",
	);
	console.log("  --repl, -r                       start interactive repl");
	console.log("  repl                             start interactive repl");
	console.log("  47 <file.faith>                  validate file syntax");
	console.log("  try <file.faith|dir>             run # expect: checks");
	console.log(
		"  --seed <n>                       make random behavior repeatable",
	);
}
