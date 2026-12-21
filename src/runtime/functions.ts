import { RuntimeError } from "./errors";
import { FaithFunctionScope } from "./import-scope";
import type { FaithRuntime } from "./runtime";
import { FaithFunction, FaithValue } from "./types";
import { normalizeFaithValue } from "./values";

export interface StoredFunction {
	params: string[];
	callback: FaithFunction;
}

export class FunctionManager {
	private readonly functions = new Map<string, StoredFunction>();
	private readonly functionScopes: FaithFunctionScope[] = [];

	constructor(private readonly rt: FaithRuntime) {}

	getFunction(name: string) {
		return this.functions.get(name);
	}

	listFunctions() {
		return [
			...this.functions,
		].map(([name, fn]) => ({
			name,
			params: [
				...fn.params,
			],
		}));
	}

	defineFunction(name: string, params: string[], callback: FaithFunction) {
		const alias = this.rt.modules.currentExportAlias;
		if (alias !== undefined) {
			const target = this.rt.ensureObject(alias);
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

	createLambda(
		params: string[],
		callback: FaithFunction,
	): (...args: FaithValue[]) => Promise<FaithValue> {
		return async (...args: FaithValue[]) => {
			return this.callLambda(params, callback, args);
		};
	}

	async callFunction(name: string, args: FaithValue[]): Promise<FaithValue> {
		const builtin = await this.rt.callBuiltin(name, args);
		if (builtin.handled) {
			return builtin.value;
		}

		const fn = this.functions.get(name);
		if (fn === undefined) {
			const value = this.rt.get(name);
			if (typeof value === "function") {
				return this.rt.callValue(value, args);
			}
			throw new RuntimeError(`Unknown function: ${name}`);
		}

		return this.callDefinedFunction(fn, args);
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
		const key = this.rt.propertyKey(keyValue);
		const value = this.rt.member(target, key);
		if (typeof value !== "function") {
			throw new RuntimeError(`Property '${key}' is not callable`);
		}
		return normalizeFaithValue(await value.apply(target, args));
	}

	async callDefinedFunction(
		fn: StoredFunction,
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
			return await fn.callback(this.rt);
		} finally {
			this.functionScopes.pop();
		}
	}

	private async callLambda(
		params: string[],
		callback: FaithFunction,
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
		params.forEach((param, index) => {
			scope.variables[param] = reversedArgs[index] ?? 0;
		});

		this.functionScopes.push(scope);
		try {
			return await callback(this.rt);
		} finally {
			this.functionScopes.pop();
		}
	}

	functionValue(
		fn: StoredFunction,
	): (...args: FaithValue[]) => Promise<FaithValue> {
		return async (...args: FaithValue[]) => this.callDefinedFunction(fn, args);
	}

	getCurrentFunctionScope() {
		return this.functionScopes[this.functionScopes.length - 1];
	}

	pushFunctionScope(scope: FaithFunctionScope) {
		this.functionScopes.push(scope);
	}

	popFunctionScope() {
		this.functionScopes.pop();
	}
}
