import { FaithValue } from "./types";

export interface FaithImportScope {
	variables: Record<string, FaithValue>;
	sticky: Set<string>;
	unstable: Set<string>;
}

export interface FaithFunctionScope extends FaithImportScope {}

export function isImportArgName(name: string): boolean {
	return /^fn_\d+$/.test(name);
}
