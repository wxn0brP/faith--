export class RuntimeError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "RuntimeError";
	}
}

export class FaithExitError extends Error {
	constructor(public readonly code: number) {
		super(`exit ${code}`);
		this.name = "FaithExitError";
	}
}
