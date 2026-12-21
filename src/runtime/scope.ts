import { FaithImportScope, isImportArgName } from "./import-scope";
import type { FaithRuntime } from "./runtime";
import { FaithValue } from "./types";

export type VariableScope =
	| FaithImportScope
	| {
			variables: Record<string, FaithValue>;
			sticky: Set<string>;
			unstable: Set<string>;
	  };

export class ScopeManager {
	constructor(private readonly rt: FaithRuntime) {}

	scopeFor(name: string): VariableScope {
		const currentFunction = this.rt.functions.getCurrentFunctionScope();
		if (currentFunction !== undefined) {
			return currentFunction;
		}

		if (isImportArgName(name)) {
			const current = this.rt.modules.getCurrentImportScope();
			if (current !== undefined) {
				return current;
			}
		}
		return {
			variables: this.rt.variables,
			sticky: this.rt.sticky,
			unstable: this.rt.unstable,
		};
	}

	scopeForGet(name: string): VariableScope {
		const currentFunction = this.rt.functions.getCurrentFunctionScope();
		if (
			currentFunction !== undefined &&
			Object.hasOwn(currentFunction.variables, name)
		) {
			return currentFunction;
		}

		if (isImportArgName(name)) {
			const current = this.rt.modules.getCurrentImportScope();
			if (current !== undefined && Object.hasOwn(current.variables, name)) {
				return current;
			}
		}

		return {
			variables: this.rt.variables,
			sticky: this.rt.sticky,
			unstable: this.rt.unstable,
		};
	}
}
