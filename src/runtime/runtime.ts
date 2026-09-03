import { createRequire } from "node:module";
import { readFileSync, readSync } from "node:fs";
import { dirname, isAbsolute, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { RuntimeError } from "./errors";
import {
	FaithFunctionScope,
	FaithImportScope,
	isImportArgName,
} from "./import-scope";
import { evaluateBinaryOp, evaluateUnaryOp, numericValue } from "./operators";
import {
	FaithExportHandler,
	FaithFunction,
	FaithImportHandler,
	FaithRuntimeOptions,
	FaithThunk,
	FaithValue,
} from "./types";
import { formatFaithValue, normalizeFaithValue } from "./values";

// biome-ignore lint/complexity/useArrowFunction: .
const SummonFunction = Object.getPrototypeOf(async function () {})
	.constructor as new (
	...args: string[]
) => (
	__rt: FaithRuntime,
	args: FaithValue[],
	__faithImport: (specifier: string) => Promise<unknown>,
) => Promise<unknown>;

type VariableScope =
	| FaithImportScope
	| {
			variables: Record<string, FaithValue>;
			sticky: Set<string>;
			unstable: Set<string>;
	  };

function rewriteDynamicImports(code: string): string {
	return code.replace(/\bimport\s*\(/g, "__faithImport(");
}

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
	private readonly functions = new Map<
		string,
		{
			params: string[];
			callback: FaithFunction;
		}
	>();
	private readonly exportAliases: string[] = [];
	private readonly exportRoots: string[] = [];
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
		const scope = this.scopeForGet(name);
		let value = scope.variables[name];
		if (value === undefined) {
			const fn = this.functions.get(name);
			if (fn !== undefined) {
				return this.functionValue(fn);
			}
			return 0;
		}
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

	async assign(
		name: string,
		getValue: FaithThunk | (() => Promise<FaithValue>),
		kind: string,
	): Promise<void> {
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
			return this.member(target, this.propertyKey(indexValue));
		}

		const index = this.num(indexValue);
		if (target.length === 0) {
			throw new RuntimeError("Index out of range");
		}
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

	async exportFaith(
		name: string,
		args: number[],
		alias: string | null = null,
	): Promise<void> {
		if (this.exportHandler === null) {
			throw new RuntimeError("Faith export requires an export handler");
		}

		const relPath = `${name.replaceAll(".", sep)}.faith`;
		const exportRoot =
			this.exportRoots[this.exportRoots.length - 1] ??
			resolve(this.baseDir, "f--");
		const path = resolve(exportRoot, relPath);
		const source = readFileSync(path, "utf8");
		await this.withImportArgs(args, async () => {
			const oldBaseDir = this.baseDir;
			this.baseDir = dirname(path);
			this.exportRoots.push(exportRoot);
			try {
				if (alias === null) {
					await this.exportHandler!(source, this);
				} else {
					await this.withExportAlias(alias, async () => {
						await this.exportHandler!(source, this);
					});
				}
			} finally {
				this.exportRoots.pop();
				this.baseDir = oldBaseDir;
			}
		});
	}

	defineFunction(
		name: string,
		params: string[],
		callback: FaithFunction,
	): void {
		const alias = this.exportAliases[this.exportAliases.length - 1];
		if (alias !== undefined) {
			const target = this.ensureObject(alias);
			target[name] = async (...args: FaithValue[]) => {
				return this.callDefinedFunction(
					{
						params,
						callback,
					},
					args,
				);
			};
			return;
		}
		this.functions.set(name, {
			params,
			callback,
		});
	}

	async callFunction(name: string, args: FaithValue[]): Promise<FaithValue> {
		const builtin = await this.callBuiltin(name, args);
		if (builtin.handled) {
			return builtin.value;
		}

		const fn = this.functions.get(name);
		if (fn === undefined) {
			const value = this.get(name);
			if (typeof value === "function") {
				return this.callValue(value, args);
			}
			throw new RuntimeError(`Unknown function: ${name}`);
		}

		return this.callDefinedFunction(fn, args);
	}

	private async callBuiltin(
		name: string,
		args: FaithValue[],
	): Promise<
		| {
				handled: true;
				value: FaithValue;
		  }
		| {
				handled: false;
		  }
	> {
		if (name === "print") {
			const value = args[0] ?? 0;
			this.print(value);
			return {
				handled: true,
				value,
			};
		}
		if (name === "input" || name === "read") {
			const prompt = typeof args[0] === "string" ? args[0] : null;
			return {
				handled: true,
				value: this.read(prompt),
			};
		}
		if (name === "int" || name === "number") {
			const value = args[0] ?? 0;
			if (typeof value === "number") {
				return {
					handled: true,
					value,
				};
			}
			if (typeof value === "string") {
				const parsed = Number.parseInt(value, 10);
				return {
					handled: true,
					value: Number.isNaN(parsed) ? 0 : parsed,
				};
			}
			return {
				handled: true,
				value: this.num(value),
			};
		}
		if (name === "exit") {
			this.exit(args[0] ?? 0);
		}
		return {
			handled: false,
		};
	}

	async callValue(value: FaithValue, args: FaithValue[]): Promise<FaithValue> {
		if (typeof value !== "function") {
			throw new RuntimeError("Can only call functions");
		}
		return normalizeFaithValue(await value(...args));
	}

	async callMember(
		target: FaithValue,
		keyValue: FaithValue,
		args: FaithValue[],
	): Promise<FaithValue> {
		const key = this.propertyKey(keyValue);
		const value = this.member(target, key);
		if (typeof value !== "function") {
			throw new RuntimeError(`Property '${key}' is not callable`);
		}
		return normalizeFaithValue(await value.apply(target, args));
	}

	private async callDefinedFunction(
		fn: {
			params: string[];
			callback: FaithFunction;
		},
		args: FaithValue[],
	): Promise<FaithValue> {
		const scope: FaithFunctionScope = {
			variables: {},
			sticky: new Set<string>(),
			unstable: new Set<string>(),
		};
		const reversedArgs = [
			...args,
		].reverse();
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

	private functionValue(fn: {
		params: string[];
		callback: FaithFunction;
	}): (...args: FaithValue[]) => Promise<FaithValue> {
		return async (...args: FaithValue[]) => this.callDefinedFunction(fn, args);
	}

	async summon(code: string, args: FaithValue[]): Promise<FaithValue> {
		const fn = new SummonFunction(
			"__rt",
			"args",
			"__faithImport",
			`"use strict";\n${rewriteDynamicImports(code)}`,
		);
		return normalizeFaithValue(
			await fn(this, args, specifier => this.importModule(specifier)),
		);
	}

	async importModule(specifier: string): Promise<unknown> {
		if (specifier.startsWith("node:")) {
			return import(specifier);
		}
		if (
			specifier.startsWith(".") ||
			specifier.startsWith("/") ||
			specifier.startsWith("file:")
		) {
			const url = specifier.startsWith("file:")
				? specifier
				: pathToFileURL(
						isAbsolute(specifier)
							? specifier
							: resolve(this.baseDir, specifier),
					).href;
			return import(url);
		}

		const require = createRequire(resolve(this.baseDir, "faith--summon.js"));
		const resolved = require.resolve(specifier);
		return import(pathToFileURL(resolved).href);
	}

	exit(value: FaithValue): never {
		const code = this.num(value) === 47 ? 0 : this.randomInt(1, 255);
		process.exit(code);
	}

	async withImportArgs(
		args: number[],
		callback: () => Promise<void> | void,
	): Promise<void> {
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

	async withExportAlias(
		alias: string,
		callback: () => Promise<void> | void,
	): Promise<void> {
		this.ensureObject(alias);
		this.exportAliases.push(alias);
		try {
			await callback();
		} finally {
			this.exportAliases.pop();
		}
	}

	member(target: FaithValue, key: string): FaithValue {
		if (
			target === null ||
			target === undefined ||
			(typeof target !== "object" && typeof target !== "function")
		) {
			throw new RuntimeError("Can only access properties on objects");
		}
		return normalizeFaithValue((target as Record<string, unknown>)[key]);
	}

	async setProperty(
		target: FaithValue,
		keyValue: FaithValue,
		getValue: FaithThunk | (() => Promise<FaithValue>),
		kind: string,
	): Promise<void> {
		if (target === null || typeof target !== "object") {
			throw new RuntimeError("Can only assign properties on objects");
		}
		const key = this.propertyKey(keyValue);
		if (kind === "maybe" && this.random() >= 0.5) {
			return;
		}
		if (kind === "sticky" && Object.hasOwn(target, key)) {
			return;
		}
		(target as Record<string, FaithValue>)[key] = await getValue();
	}

	private ensureObject(name: string): Record<string, FaithValue> {
		const existing = this.get(name);
		if (
			typeof existing === "object" &&
			existing !== null &&
			!Array.isArray(existing)
		) {
			return existing as Record<string, FaithValue>;
		}
		const value: Record<string, FaithValue> = {};
		this.set(name, value);
		return value;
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

	private scopeForGet(name: string): VariableScope {
		const currentFunction = this.functionScopes[this.functionScopes.length - 1];
		if (
			currentFunction !== undefined &&
			Object.hasOwn(currentFunction.variables, name)
		) {
			return currentFunction;
		}

		if (isImportArgName(name)) {
			const current = this.importScopes[this.importScopes.length - 1];
			if (current !== undefined && Object.hasOwn(current.variables, name)) {
				return current;
			}
		}

		return {
			variables: this.variables,
			sticky: this.sticky,
			unstable: this.unstable,
		};
	}

	private propertyKey(value: FaithValue): string {
		if (typeof value === "string" || typeof value === "number") {
			return String(value);
		}
		throw new RuntimeError("Object property keys must be strings or numbers");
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
