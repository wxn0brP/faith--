export { FaithExitError, RuntimeError } from "./errors";
export { seededRandom } from "./random";
export { FaithRuntime } from "./runtime";
export type {
	FaithExportHandler,
	FaithImportHandler,
	FaithIoEnv,
	FaithRuntimeOptions,
	FaithThunk,
	FaithValue,
} from "./types";
export { formatFaithValue } from "./values";

import { FaithRuntime } from "./runtime";
import type { FaithRuntimeOptions } from "./types";

export function createFaithRuntime(
	options: FaithRuntimeOptions = {},
): FaithRuntime {
	return new FaithRuntime(options);
}
