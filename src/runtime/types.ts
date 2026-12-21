import type { FaithRuntime } from "./runtime";

export type FaithOpaqueValue = object | ((...args: unknown[]) => unknown);
export interface FaithObject {
	[key: string]: FaithValue;
}
export type FaithValue =
	| number
	| string
	| FaithValue[]
	| FaithObject
	| ((...args: unknown[]) => unknown);
export type FaithThunk = () => FaithValue;
export type FaithFunction = (
	runtime: FaithRuntime,
) => Promise<FaithValue> | FaithValue;
export type FaithImportHandler = (
	source: string,
	runtime: FaithRuntime,
) => Promise<void> | void;
export type FaithExportHandler = (
	source: string,
	runtime: FaithRuntime,
) => Promise<void> | void;

export type FaithIoEnv = "node" | "browser";

export interface FaithRuntimeOptions {
	baseDir?: string;
	importHandler?: FaithImportHandler;
	exportHandler?: FaithExportHandler;
	random?: () => number;
	seed?: number;
	output?: (line: string) => void;
	env?: FaithIoEnv;
}
