import { callBuiltin, BuiltinResult } from "./builtins";
import { RuntimeError } from "./errors";
import { FunctionManager } from "./functions";
import { IoManager } from "./io";
import { ModuleManager } from "./modules";
import { PropertyManager } from "./properties";
import { evaluateBinaryOp, evaluateUnaryOp } from "./operators";
import { seededRandom } from "./random";
import { ScopeManager } from "./scope";
import {
	FaithExportHandler,
	FaithFunction,
	FaithImportHandler,
	FaithIoEnv,
	FaithRuntimeOptions,
	FaithThunk,
	FaithValue,
} from "./types";
import { normalizeFaithValue } from "./values";

// biome-ignore lint/complexity/useArrowFunction: .
const SummonFunction = Object.getPrototypeOf(async function () {})
	.constructor as new (
	...args: string[]
) => (
	__rt: FaithRuntime,
	args: FaithValue[],
	__faithImport: (specifier: string) => Promise<unknown>,
) => Promise<unknown>;

function rewriteDynamicImports(code: string) {
	return code.replace(/\bimport\s*\(/g, "__faithImport(");
}

export class FaithRuntime {
	readonly variables: Record<string, FaithValue> = {};
	readonly sticky = new Set<string>();
	readonly unstable = new Set<string>();

	baseDir: string;
	importHandler: FaithImportHandler | null;
	exportHandler: FaithExportHandler | null;
	env: FaithIoEnv;

	readonly io: IoManager;
	readonly modules: ModuleManager;
	readonly functions: FunctionManager;
	readonly scope: ScopeManager;
	readonly properties: PropertyManager;

	private randomSource: () => number;
	private readonly listeners = new Map<string, FaithValue[]>();
	private readonly hooks = new Map<
		string,
		(left: FaithValue, right: FaithValue) => FaithValue
	>();

	constructor(options: FaithRuntimeOptions = {}) {
		const env = options.env ?? "node";
		this.baseDir =
			options.baseDir ??
			(typeof process !== "undefined" && typeof process.cwd === "function"
				? process.cwd()
				: "/");
		this.importHandler = options.importHandler ?? null;
		this.exportHandler = options.exportHandler ?? null;
		this.randomSource =
			options.random ??
			(options.seed === undefined ? Math.random : seededRandom(options.seed));
		this.env = env;

		this.io = new IoManager(
			(min, max) => this.randomInt(min, max),
			env,
			options.output,
		);
		this.modules = new ModuleManager(this);
		this.functions = new FunctionManager(this);
		this.scope = new ScopeManager(this);
		this.properties = new PropertyManager(this);
	}

	setImportHandler(handler: FaithImportHandler) {
		this.importHandler = handler;
	}

	setExportHandler(handler: FaithExportHandler) {
		this.exportHandler = handler;
	}

	setArgv(args: string[]) {
		args.forEach((arg, index) => {
			const parsed = Number.parseInt(arg, 10);
			this.variables[`arg_${index}`] = Number.isNaN(parsed) ? 0 : parsed;
		});
	}

	get(name: string) {
		const scope = this.scope.scopeForGet(name);
		let value = scope.variables[name];
		if (value === undefined) {
			const fn = this.functions.getFunction(name);
			if (fn !== undefined) {
				return this.functions.functionValue(fn);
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

	set(name: string, value: unknown) {
		const scope = this.scope.scopeFor(name);
		scope.variables[name] = normalizeFaithValue(value);
	}

	async assign(
		name: string,
		getValue: FaithThunk | (() => Promise<FaithValue>),
		kind: string,
	) {
		const scope = this.scope.scopeFor(name);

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

	print(value: FaithValue) {
		this.io.print(value);
	}

	read(prompt: string | null = null) {
		return this.io.read(prompt);
	}
	num(value: FaithValue) {
		if (typeof value === "number") {
			return value;
		}
		if (typeof value === "string" || Array.isArray(value)) {
			return value.length;
		}
		if (typeof value === "object" && value !== null) {
			return Object.keys(value).length;
		}
		throw new RuntimeError("Cannot use opaque JS value in Faith operator");
	}

	bin(op: string, leftValue: FaithValue, rightValue: FaithValue): FaithValue {
		const hook = this.hooks.get(op);
		if (hook !== undefined) {
			return normalizeFaithValue(hook(leftValue, rightValue));
		}
		return evaluateBinaryOp(op, leftValue, rightValue);
	}

	on(name: string, fn: FaithValue) {
		const listeners = this.listeners.get(name) ?? [];
		listeners.push(fn);
		this.listeners.set(name, listeners);
	}

	async emit(name: string, args: FaithValue[]): Promise<FaithValue> {
		const listeners = [
			...(this.listeners.get(name) ?? []),
		].reverse();
		let result: FaithValue = 0;
		for (const listener of listeners) {
			if (typeof listener !== "function") {
				continue;
			}
			result = normalizeFaithValue(await listener(...args));
		}
		return result;
	}

	hook(op: string, fn: FaithValue) {
		if (typeof fn !== "function") {
			throw new RuntimeError("hook requires a function");
		}
		this.hooks.set(
			op,
			fn as (left: FaithValue, right: FaithValue) => FaithValue,
		);
	}

	unhook(op: string) {
		this.hooks.delete(op);
	}

	unary(op: string, value: FaithValue): FaithValue {
		return evaluateUnaryOp(op, value);
	}

	index(target: FaithValue, indexValue: FaithValue): FaithValue {
		return this.properties.index(target, indexValue);
	}

	iterate(value: FaithValue): FaithValue[] {
		return this.properties.iterate(value);
	}

	random() {
		return this.randomSource();
	}

	reseed(seed: number) {
		this.randomSource = seededRandom(seed);
	}

	listFunctions() {
		return this.functions.listFunctions();
	}

	randomInt(min: number, max: number) {
		return Math.floor(this.random() * (max - min + 1)) + min;
	}

	async importFaith(name: string, args: number[]) {
		return this.modules.importFaith(name, args);
	}

	async exportFaith(name: string, args: number[], alias: string | null = null) {
		return this.modules.exportFaith(name, args, alias);
	}

	defineFunction(name: string, params: string[], callback: FaithFunction) {
		this.functions.defineFunction(name, params, callback);
	}

	createLambda(
		params: string[],
		callback: FaithFunction,
	): (...args: FaithValue[]) => Promise<FaithValue> {
		return this.functions.createLambda(params, callback);
	}

	async callFunction(name: string, args: FaithValue[]): Promise<FaithValue> {
		return this.functions.callFunction(name, args);
	}

	async callBuiltin(name: string, args: FaithValue[]): Promise<BuiltinResult> {
		return callBuiltin(this, name, args);
	}

	async callValue(value: FaithValue, args: FaithValue[]): Promise<FaithValue> {
		return this.functions.callValue(value, args);
	}

	async callMember(
		target: FaithValue,
		keyValue: FaithValue,
		args: FaithValue[],
	): Promise<FaithValue> {
		return this.functions.callMember(target, keyValue, args);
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
		if (this.env === "browser") {
			throw new RuntimeError(
				"summon module import is not supported in the browser",
			);
		}
		const { isAbsolute, resolve } = await import("node:path");
		const { pathToFileURL } = await import("node:url");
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

		const { createRequire } = await import("node:module");
		const require = createRequire(resolve(this.baseDir, "faith--summon.js"));
		const resolved = require.resolve(specifier);
		return import(pathToFileURL(resolved).href);
	}

	exit(value: FaithValue): never {
		this.io.exit(this.num(value));
	}

	async withImportArgs(args: number[], callback: () => Promise<void> | void) {
		return this.modules.withImportArgs(args, callback);
	}

	async withExportAlias(alias: string, callback: () => Promise<void> | void) {
		return this.modules.withExportAlias(alias, callback);
	}

	member(target: FaithValue, key: string) {
		return this.properties.member(target, key);
	}

	async setProperty(
		target: FaithValue,
		keyValue: FaithValue,
		getValue: FaithThunk | (() => Promise<FaithValue>),
		kind: string,
	) {
		return this.properties.setProperty(target, keyValue, getValue, kind);
	}

	ensureObject(name: string) {
		return this.properties.ensureObject(name);
	}

	propertyKey(value: FaithValue) {
		return this.properties.propertyKey(value);
	}
}
