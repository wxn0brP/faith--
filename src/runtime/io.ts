import { FaithExitError } from "./errors";
import type { FaithIoEnv } from "./types";
import { FaithValue } from "./types";
import { formatFaithValue } from "./values";

function hasProcess() {
	return (
		typeof process !== "undefined" &&
		typeof process.stdout?.write === "function"
	);
}

export class IoManager {
	private stdinBuffer = "";
	private stdinEof = false;
	private stdinFs: typeof import("node:fs") | null = null;

	constructor(
		private readonly randomInt: (min: number, max: number) => number,
		private readonly env: FaithIoEnv,
		private readonly output?: (line: string) => void,
	) {}

	print(value: FaithValue) {
		const line = formatFaithValue(value);
		if (this.output !== undefined) {
			this.output(line);
			return;
		}
		if (this.env === "browser" || !hasProcess()) {
			this.browserPrint(value);
			return;
		}
		process.stdout.write(`${line}\n`);
	}

	private browserPrint(value: FaithValue) {
		const doc = (
			globalThis as {
				document?: Document;
			}
		).document;
		const consolePane = doc?.getElementById("faith--console");
		if (consolePane) {
			const line = doc!.createElement("div");
			line.textContent = formatFaithValue(value);
			consolePane.appendChild(line);
			consolePane.scrollTop = consolePane.scrollHeight;
			return;
		}
		console.log(formatFaithValue(value));
	}

	async read(prompt: string | null = null) {
		const line = await this.readLine(prompt);
		const value = Number.parseInt(line, 10);
		return Number.isNaN(value) ? 0 : value;
	}

	exit(code: number): never {
		const finalCode = code === 47 ? 0 : this.randomInt(1, 255);
		if (this.env === "browser" || !hasProcess()) {
			throw new FaithExitError(finalCode);
		}
		process.exit(finalCode);
	}

	private async readLine(prompt: string | null = null) {
		if (this.env === "browser" || !hasProcess()) {
			const host = globalThis as unknown as {
				prompt?: (text: string) => string | null;
			};
			const line = host.prompt?.(prompt ?? "") ?? "";
			return line.endsWith("\r") ? line.slice(0, -1) : line;
		}

		if (prompt !== null) {
			process.stdout.write(prompt);
		}

		const nodeLine = this.takeBufferedLine();
		if (nodeLine !== null) {
			return nodeLine;
		}

		if (this.stdinFs === null) {
			this.stdinFs = await import("node:fs");
		}
		const { readSync } = this.stdinFs;

		while (true) {
			const chunk = Buffer.allocUnsafe(1024);
			const bytesRead = readSync(0, chunk, 0, chunk.length, null);
			if (bytesRead === 0) {
				this.stdinEof = true;
				break;
			}
			this.stdinBuffer += chunk.toString("utf8", 0, bytesRead);
			const line = this.takeBufferedLine();
			if (line !== null) {
				return line;
			}
			if (bytesRead < chunk.length) {
				break;
			}
		}

		if (this.stdinBuffer.length > 0) {
			this.stdinEof = true;
			const line = this.stdinBuffer;
			this.stdinBuffer = "";
			return line.endsWith("\r") ? line.slice(0, -1) : line;
		}

		if (this.stdinEof) {
			return "";
		}

		return "";
	}

	private takeBufferedLine(): string | null {
		const newlineIndex = this.stdinBuffer.indexOf("\n");
		if (newlineIndex < 0) {
			return null;
		}
		const line = this.stdinBuffer.slice(0, newlineIndex);
		this.stdinBuffer = this.stdinBuffer.slice(newlineIndex + 1);
		return line.endsWith("\r") ? line.slice(0, -1) : line;
	}
}
