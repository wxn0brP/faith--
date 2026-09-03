import { createInterface } from "node:readline";
import { stdin as input, stdout as output } from "node:process";
import { createFaithRuntime, FaithRuntime } from "./runtime";
import { parseFaith } from "./compiler";
import { tokenize } from "./lexer";
import { ExpressionParser } from "./parser/expressions";
import { ParserState } from "./parser/state";
import { TokenKind } from "./tokens";

const BLOCK_START = /^(if|else|loop|switch|break|graph)\b/;

export type ReplRunner = (
	source: string,
	options: {
		runtime: FaithRuntime;
	},
) => Promise<FaithRuntime>;

export async function repl(runFaithSource: ReplRunner): Promise<void> {
	const runtime = createFaithRuntime({
		baseDir: process.cwd(),
	});
	const interactive = Boolean(input.isTTY);
	const rl = createInterface({
		input,
		output,
		terminal: interactive,
	});
	const buffer: string[] = [];
	let depth = 0;

	if (interactive) {
		console.log("Faith-- REPL");
		console.log("Type 'exit' or 'quit' to leave.");
		rl.setPrompt("faith> ");
		rl.prompt();
	}

	try {
		for await (const line of rl) {
			const trimmed = line.trim();

			if (depth === 0 && (trimmed === "exit" || trimmed === "quit")) {
				break;
			}

			if (trimmed.length === 0 && depth === 0) {
				prompt(rl, depth, interactive);
				continue;
			}

			buffer.push(line);
			depth += blockDelta(trimmed);
			if (depth < 0) {
				depth = 0;
			}

			if (depth > 0) {
				prompt(rl, depth, interactive);
				continue;
			}

			await executeBuffer(buffer, runtime, runFaithSource);
			prompt(rl, depth, interactive);
		}

		if (buffer.length > 0) {
			await executeBuffer(buffer, runtime, runFaithSource);
		}
	} catch (error) {
		if (!isReadlineClosed(error)) {
			throw error;
		}
	} finally {
		rl.close();
	}
}

async function executeBuffer(
	buffer: string[],
	runtime: FaithRuntime,
	runFaithSource: ReplRunner,
): Promise<void> {
	const source = buffer.join("\n");
	buffer.length = 0;
	try {
		const replSource = sourceWithReplEcho(source);
		await runFaithSource(replSource, {
			runtime,
		});
	} catch (error) {
		console.error(error instanceof Error ? error.message : String(error));
	}
}

function sourceWithReplEcho(source: string): string {
	const stmts = tryParseStatements(source);
	if (stmts.length === 1) {
		const stmt = stmts[0];
		if (stmt.type === "Assign") {
			return `${source}\nprint(${stmt.target})`;
		}
		return source;
	}

	const expr = tryCompileExpression(source);
	if (expr !== null) {
		return expr;
	}

	return source;
}

function tryParseStatements(source: string) {
	try {
		return parseFaith(source);
	} catch {
		return [];
	}
}

function tryCompileExpression(source: string): string | null {
	try {
		const tokens = tokenize(source);
		const state = new ParserState(tokens);
		const expr = new ExpressionParser(state).parseExpr();
		state.skipNewlines();
		if (state.peek().kind !== TokenKind.Eof) {
			return null;
		}
		return `print(${source})`;
	} catch {
		return null;
	}
}

function prompt(
	rl: ReturnType<typeof createInterface>,
	depth: number,
	interactive: boolean,
): void {
	if (!interactive) {
		return;
	}
	rl.setPrompt(depth > 0 ? "... " : "faith> ");
	rl.prompt();
}

function blockDelta(line: string): number {
	if (line === "end") {
		return -1;
	}
	return BLOCK_START.test(line) ? 1 : 0;
}

function isReadlineClosed(error: unknown): boolean {
	return error instanceof Error && error.message === "readline was closed";
}
