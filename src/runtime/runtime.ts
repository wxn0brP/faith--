import { readFileSync, readSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { RuntimeError } from "./errors";
import { FaithFunctionScope, FaithImportScope, isImportArgName } from "./import-scope";
import { evaluateBinaryOp, evaluateUnaryOp, numericValue } from "./operators";
import { FaithExportHandler, FaithFunction, FaithImportHandler, FaithRuntimeOptions, FaithThunk, FaithValue } from "./types";
import { formatFaithValue, normalizeFaithValue } from "./values";

const SummonFunction = Object.getPrototypeOf(async function () {}).constructor as new (
	...args: string[]
) => (__rt: FaithRuntime, args: FaithValue[]) => Promise<unknown>;

type VariableScope = FaithImportScope | {
	variables: Record<string, FaithValue>;
	sticky: Set<string>;
	unstable: Set<string>;
};

export class FaithRuntime {
	readonly variables: Record<string, FaithValue> = {};
	readonly sticky = new Set<string>();
	readonly unstable = new Set<string>();

	baseDir: string;

	private importHandler: FaithImportHandler | null;
	private exportHandler: FaithExportHandler | null;
	private readonly randomSource: () => number;
	private readonly importScopes: FaithImportScope[] = [];
	private readonly functionScopes: FaithFunctionScope[] = [];
	private readonly functions = new Map<string, { params: string[]; callback: FaithFunction }>();
	private stdinBuffer = "";
	private stdinEof = false;

	constructor(options: FaithRuntimeOptions = {}) {
		this.baseDir = options.baseDir ?? process.cwd();
		this.importHandler = options.importHandler ?? null;
		this.exportHandler = options.exportHandler ?? null;
		this.randomSource = options.random ?? Math.random;
	}

	setImportHandler(handler: FaithImportHandler): void {
		this.importHandler = handler;
	}

	setExportHandler(handler: FaithExportHandler): void {
		this.exportHandler = handler;
	}

	setArgv(args: string[]): void {
		args.forEach((arg, index) => {
			const parsed = Number.parseInt(arg, 10);
			this.variables[`arg_${index}`] = Number.isNaN(parsed) ? 0 : parsed;
		});
	}

	get(name: string): FaithValue {
		const scope = this.scopeFor(name);
		let value = scope.variables[name] ?? 0;
		if (scope.unstable.has(name)) {
			if (typeof value !== "number") {
				throw new RuntimeError(`Unstable variable '${name}' is not numeric`);
			}
			value += 1;
			scope.variables[name] = value;
		}
		return value;
	}

	set(name: string, value: unknown): void {
		const scope = this.scopeFor(name);
		scope.variables[name] = normalizeFaithValue(value);
	}

	async assign(name: string, getValue: FaithThunk | (() => Promise<FaithValue>), kind: string): Promise<void> {
		const scope = this.scopeFor(name);

		if (kind === "sticky" && scope.sticky.has(name)) {
			return;
		}

		if (kind === "sticky") {
			scope.sticky.add(name);
			scope.variables[name] = await getValue();
			return;
		}

		if (kind === "unstable") {
			scope.unstable.add(name);
			scope.variables[name] = await getValue();
			return;
		}

		if (kind === "maybe") {
			if (this.random() < 0.5) {
				scope.variables[name] = await getValue();
			}
			return;
		}

		scope.variables[name] = await getValue();
	}

	print(value: FaithValue): void {
		process.stdout.write(`${formatFaithValue(value)}\n`);
	}

	read(prompt: string | null = null): number {
		if (prompt !== null) {
			process.stdout.write(prompt);
		}

		const line = this.readLine();
		const value = Number.parseInt(line, 10);
		return Number.isNaN(value) ? 0 : value;
	}

	num(value: FaithValue): number {
		return numericValue(value);
	}

	bin(op: string, leftValue: FaithValue, rightValue: FaithValue): FaithValue {
		return evaluateBinaryOp(op, leftValue, rightValue);
	}

	unary(op: string, value: FaithValue): FaithValue {
		return evaluateUnaryOp(op, value);
	}

	index(target: FaithValue, indexValue: FaithValue): FaithValue {
		if (!Array.isArray(target)) {
			throw new RuntimeError("Can only index into lists");
		}
		if (target.length === 0) {
			throw new RuntimeError("Index out of range");
		}

		const index = this.num(indexValue);
		const actual = index >= 0 ? target.length - 1 - index : Math.abs(index) - 1;
		if (actual < 0 || actual >= target.length) {
			throw new RuntimeError("Index out of range");
		}
		return target[actual];
	}

	random(): number {
		return this.randomSource();
	}

	randomInt(min: number, max: number): number {
		return Math.floor(this.random() * (max - min + 1)) + min;
	}

	async importFaith(name: string, args: number[]): Promise<void> {
		if (this.importHandler === null) {
			throw new RuntimeError("Faith import requires an import handler");
		}

		const relPath = `${name.replaceAll(".", sep)}.faith`;
		const path = resolve(this.baseDir, relPath);
		const source = readFileSync(path, "utf8");
		await this.withImportArgs(args, async () => {
			const oldBaseDir = this.baseDir;
			this.baseDir = dirname(path);
			try {
				await this.importHandler!(source, this);
			} finally {
				this.baseDir = oldBaseDir;
			}
		});
	}

	async exportFaith(name: string, args: number[]): Promise<void> {
		if (this.exportHandler === null) {
			throw new RuntimeError("Faith export requires an export handler");
		}

		const relPath = `${name.replaceAll(".", sep)}.faith`;
		const path = resolve(this.baseDir, "f--", relPath);
		const source = readFileSync(path, "utf8");
		await this.withImportArgs(args, async () => {
			const oldBaseDir = this.baseDir;
			this.baseDir = dirname(path);
			try {
				await this.exportHandler!(source, this);
			} finally {
				this.baseDir = oldBaseDir;
			}
		});
	}


	defineFunction(name: string, params: string[], callback: FaithFunction): void {
		this.functions.set(name, { params, callback });
	}

	async callFunction(name: string, args: FaithValue[]): Promise<FaithValue> {
		const fn = this.functions.get(name);
		if (fn === undefined) {
			throw new RuntimeError(`Unknown function: ${name}`);
		}

		const scope: FaithFunctionScope = {
			variables: {},
			sticky: new Set<string>(),
			unstable: new Set<string>(),
		};
		const reversedArgs = [...args].reverse();
		fn.params.forEach((param, index) => {
			scope.variables[param] = reversedArgs[index] ?? 0;
		});

		this.functionScopes.push(scope);
		try {
			return await fn.callback(this);
		} finally {
			this.functionScopes.pop();
		}
	}

	async summon(code: string, args: FaithValue[]): Promise<FaithValue> {
		const fn = new SummonFunction("__rt", "args", `"use strict";\n${code}`);
		return normalizeFaithValue(await fn(this, args));
	}

	exit(value: FaithValue): never {
		const code = this.num(value) === 47 ? 0 : this.randomInt(1, 255);
		process.exit(code);
	}

	async withImportArgs(args: number[], callback: () => Promise<void> | void): Promise<void> {
		const scope: FaithImportScope = {
			variables: {},
			sticky: new Set<string>(),
			unstable: new Set<string>(),
		};
		args.forEach((value, index) => {
			scope.variables[`fn_${index}`] = value;
		});
		this.importScopes.push(scope);

		try {
			await callback();
		} finally {
			this.importScopes.pop();
		}
	}

	private scopeFor(name: string): VariableScope {
		const currentFunction = this.functionScopes[this.functionScopes.length - 1];
		if (currentFunction !== undefined) {
			return currentFunction;
		}

		if (isImportArgName(name)) {
			const current = this.importScopes[this.importScopes.length - 1];
			if (current !== undefined) {
				return current;
			}
		}
		return {
			variables: this.variables,
			sticky: this.sticky,
			unstable: this.unstable,
		};
	}

	private readLine(): string {
		while (true) {
			const newlineIndex = this.stdinBuffer.indexOf("\n");
			if (newlineIndex >= 0) {
				const line = this.stdinBuffer.slice(0, newlineIndex);
				this.stdinBuffer = this.stdinBuffer.slice(newlineIndex + 1);
				return line.endsWith("\r") ? line.slice(0, -1) : line;
			}

			if (this.stdinEof) {
				if (this.stdinBuffer.length === 0) {
					return "";
				}
				const line = this.stdinBuffer;
				this.stdinBuffer = "";
				return line.endsWith("\r") ? line.slice(0, -1) : line;
			}

			const chunk = Buffer.allocUnsafe(1024);
			const bytesRead = readSync(0, chunk, 0, chunk.length, null);
			if (bytesRead === 0) {
				this.stdinEof = true;
				continue;
			}
			this.stdinBuffer += chunk.toString("utf8", 0, bytesRead);
		}
	}
}
