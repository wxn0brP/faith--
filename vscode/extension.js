const vscode = require("vscode");
const fs = require("node:fs");
const path = require("node:path");
const { execFile } = require("node:child_process");

const docs = new Map([
	[
		"graph",
		[
			"Defines a Faith-- function.",
			"",
			"Parameters are written after the function name. The last expression before `end` is returned.",
			"",
			"```faith",
			"graph add a b",
			"    a - b",
			"end",
			"```",
			"",
			"Calls reverse argument order before binding parameters."
		].join("\n")
	],
	[
		"import",
		[
			"Loads and executes another `.faith` file.",
			"",
			"`import math` resolves `math.faith`; dotted names map to subdirectories.",
			"",
			"Import arguments are scoped as `fn_0`, `fn_1`, ..."
		].join("\n")
	],
	[
		"export",
		[
			"Loads functions from `./f--/<name>.faith`.",
			"",
			"With an alias, exported functions are grouped on an object instead of going to global scope.",
			"",
			"```faith",
			"export math libMath",
			"print(libMath.add(2, 3))",
			"```"
		].join("\n")
	],
	[
		"summon",
		[
			"Executes JavaScript with runtime access.",
			"",
			"`args` contains Faith-- arguments and `__rt` exposes runtime state.",
			"",
			"```faith",
			"summon '",
			"const path = await import(\"node:path\")",
			"__rt.set(\"path\", path)",
			"'",
			"```"
		].join("\n")
	],
	["if", "Probabilistic branch. Executes the body with probability `expr % 100 / 100`."],
	["else", "Deterministic branch keyword. Executes the body when `expr != 0`; it is independent, not a classic `else` branch."],
	["loop", "Unstable loop. Executes the body a random number of times from `1` to `n`."],
	["switch", "While loop. Executes while the expression is non-zero."],
	["break", "Counted loop. Executes the body exactly `expr` times when `expr > 0`."],
	["end", "Closes a `graph`, `if`, `else`, `loop`, `switch`, or `break` block."],
	["print", "Built-in function. Prints a value and returns the same value."],
	["input", "Built-in function. Reads an integer from stdin. Accepts an optional prompt string."],
	["read", "Alias for `input()`."],
	["exit", "Built-in function. `exit(47)` exits with code `0`; other values exit with a random code from `1` to `255`."],
	["int", "Built-in function. Converts a value to an integer. Invalid values become `0`."],
	["number", "Built-in function. Converts a value to a number. Invalid values become `0`."],
	["doubt", "Inverse branch. Executes the body with probability `1 - (expr % 100) / 100`."],
	["give", "Returns immediately from the current `graph`. Outside a graph it ends the program."],
	["seed", "Built-in function. Reseeds the random source and returns the seed."],
	["graphs", "Built-in function. Lists defined graphs in reverse order."],
	["arity", "Built-in function. Returns the parameter count of a graph."],
	["answer", "Built-in function. Always returns `47`."],
	["truth", "Built-in function. Returns `1` for zero and `0` otherwise."],
	["listen", "Built-in function. Registers a listener under a name."],
	["signal", "Built-in function. Calls listeners in reverse order."],
	["hook", "Built-in function. Replaces a binary operator with a synchronous function."],
	["unhook", "Built-in function. Restores the default operator."]
]);

const operatorDocs = new Map([
	["+", "`+` means numeric XOR."],
	["-", "`-` means addition."],
	["*", "`*` means bitwise AND."],
	["/", "`/` means right shift by `b mod 4`."],
	["%", "`%` returns `a` when `hash(a) % b == 0`, otherwise `b`."],
	["&&", "`&&` returns `max(a, b)`."],
	["||", "`||` returns `min(a, b)`."],
	["~=", "`~=` compares hash drift: `hash(a) % 10 == hash(b) % 10`."],
	["=~", "`=~` is actual equality."],
	["][", "`][` is actual less-than."],
	["[]", "`[]` is actual greater-than."],
	["~-", "`~-` is actual subtraction."],
	[">", "`>` is numeric negation via bitwise NOT."],
	["=", "`=` is regular assignment."],
	["=:", "`=:` is sticky assignment: first write wins."],
	["=:?", "`=:?` is unstable assignment: value increments on each read."],
	["=?", "`=?` assigns with 50% probability."],
	["..", "`..` is reversed concatenation: `b .. a`."]
]);

function activate(context) {
	context.subscriptions.push(
		vscode.languages.registerHoverProvider("faith--", {
			provideHover(document, position) {
				const operator = operatorAt(document, position);
				if (operator) {
					return markdownHover(operatorDocs.get(operator));
				}

				const range = document.getWordRangeAtPosition(position, /[A-Za-z_][A-Za-z0-9_]*/);
				if (!range) {
					return undefined;
				}

				const projectDocs = docsForDocument(document);
				const member = memberAt(document, position);
				if (member) {
					const aliasDocs = docsForImportAlias(projectDocs, document, member.object);
					if (aliasDocs && member.hovered === "member") {
						const memberDoc = aliasDocs.functions.get(member.member) ?? aliasDocs.variables.get(member.member);
						if (memberDoc) {
							return markdownHover(formatSymbolDoc(`${member.object}.${member.member}`, memberDoc));
						}
					}
					if (aliasDocs && member.hovered === "object" && aliasDocs.moduleDoc) {
						return markdownHover(formatSymbolDoc(member.object, aliasDocs.moduleDoc));
					}
				}

				const word = document.getText(range);
				const symbolDoc = projectDocs.functions.get(word) ?? projectDocs.variables.get(word);
				if (symbolDoc) {
					return markdownHover(formatSymbolDoc(word, symbolDoc));
				}

				const importDocs = docsForImportAlias(projectDocs, document, word);
				if (importDocs?.moduleDoc) {
					return markdownHover(formatSymbolDoc(word, importDocs.moduleDoc));
				}

				for (const imported of projectDocs.unaliasedImports) {
					const importedDocs = docsForModule(document, imported);
					const importedSymbolDoc = importedDocs?.functions.get(word) ?? importedDocs?.variables.get(word);
					if (importedSymbolDoc) {
						return markdownHover(formatSymbolDoc(word, importedSymbolDoc));
					}
				}

				const text = docs.get(word);
				return text ? markdownHover(text) : undefined;
			}
		})
	);
	context.subscriptions.push(
		vscode.commands.registerCommand("faith.run", () => runCommand("run")),
		vscode.commands.registerCommand("faith.emit", () => runCommand("emit"))
	);
}

function runCommand(kind) {
	const editor = vscode.window.activeTextEditor;
	if (!editor || editor.document.languageId !== "faith--") {
		vscode.window.showErrorMessage("Open a .faith file first.");
		return;
	}

	const filePath = editor.document.fileName;
	const interpreter = vscode.workspace.getConfiguration("faith").get("interpreter") || "faith--";
	if (kind === "emit") {
		execFile(interpreter, ["--emit", filePath], { cwd: path.dirname(filePath) }, (error, stdout, stderr) => {
			const channel = vscode.window.createOutputChannel("Faith-- emit");
			channel.clear();
			channel.appendLine(stderr || "");
			channel.appendLine(stdout || "");
			channel.show();
		});
		return;
	}

	const terminal = vscode.window.createTerminal("Faith--");
	terminal.sendText(`${JSON.stringify(interpreter)} ${JSON.stringify(filePath)}`);
	terminal.show();
}

function docsForDocument(document) {
	return parseFaithDocs(document.getText());
}

function parseFaithDocs(source) {
	const result = {
		moduleDoc: "",
		functions: new Map(),
		variables: new Map(),
		imports: new Map(),
		unaliasedImports: []
	};
	const lines = source.split(/\r?\n/);
	let pending = [];
	let sawCode = false;

	for (const line of lines) {
		const comment = line.match(/^\s*#\s?(.*)$/);
		if (comment) {
			pending.push(comment[1]);
			continue;
		}

		if (/^\s*$/.test(line)) {
			if (!sawCode && pending.length > 0 && !result.moduleDoc) {
				result.moduleDoc = cleanDoc(pending);
			}
			pending = [];
			continue;
		}

		const graph = line.match(/^\s*graph\s+([A-Za-z_][A-Za-z0-9_]*)\b/);
		if (graph && pending.length > 0) {
			result.functions.set(graph[1], cleanDoc(pending));
		}

		const assignment = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*(?:=:\?|=:|=\?|=)/);
		if (assignment && pending.length > 0) {
			result.variables.set(assignment[1], cleanDoc(pending));
		}

		const importDecl = parseImportDecl(line);
		if (importDecl) {
			if (pending.length > 0) {
				result.variables.set(importDecl.alias ?? importDecl.name, cleanDoc(pending));
			}
			if (importDecl.alias) {
				result.imports.set(importDecl.alias, importDecl);
			} else {
				result.unaliasedImports.push(importDecl);
			}
		}

		sawCode = true;
		pending = [];
	}

	if (!sawCode && pending.length > 0) {
		result.moduleDoc = cleanDoc(pending);
	}

	return result;
}

function parseImportDecl(line) {
	const parts = line.trim().split(/\s+/);
	if (parts.length < 2 || (parts[0] !== "import" && parts[0] !== "export")) {
		return undefined;
	}

	const name = parts[1];
	if (!/^[A-Za-z_][A-Za-z0-9_.]*$/.test(name)) {
		return undefined;
	}

	const alias = parts.length >= 3 && /^[A-Za-z_][A-Za-z0-9_]*$/.test(parts[parts.length - 1])
		? parts[parts.length - 1]
		: undefined;

	return {
		kind: parts[0],
		name,
		alias
	};
}

function docsForImportAlias(projectDocs, document, alias) {
	const importDecl = projectDocs.imports.get(alias);
	return importDecl ? docsForModule(document, importDecl) : undefined;
}

function docsForModule(document, importDecl) {
	const modulePath = resolveFaithModulePath(document, importDecl);
	if (!modulePath) {
		return undefined;
	}

	try {
		return parseFaithDocs(fs.readFileSync(modulePath, "utf8"));
	} catch {
		return undefined;
	}
}

function resolveFaithModulePath(document, importDecl) {
	if (document.uri.scheme !== "file") {
		return undefined;
	}

	const baseDir = path.dirname(document.uri.fsPath);
	const relative = `${importDecl.name.replaceAll(".", path.sep)}.faith`;
	const candidate = importDecl.kind === "export"
		? path.join(baseDir, "f--", relative)
		: path.join(baseDir, relative);

	return fs.existsSync(candidate) ? candidate : undefined;
}

function cleanDoc(lines) {
	return lines.join("\n").trim();
}

function memberAt(document, position) {
	const line = document.lineAt(position.line).text;
	const index = position.character;
	const memberPattern = /([A-Za-z_][A-Za-z0-9_]*)\.([A-Za-z_][A-Za-z0-9_]*)/g;
	let match;

	while ((match = memberPattern.exec(line))) {
		const objectStart = match.index;
		const objectEnd = objectStart + match[1].length;
		const memberStart = objectEnd + 1;
		const memberEnd = memberStart + match[2].length;

		if (index >= objectStart && index <= objectEnd) {
			return {
				object: match[1],
				member: match[2],
				hovered: "object"
			};
		}

		if (index >= memberStart && index <= memberEnd) {
			return {
				object: match[1],
				member: match[2],
				hovered: "member"
			};
		}
	}

	return undefined;
}

function formatSymbolDoc(name, text) {
	return [`**${name}**`, "", text].join("\n");
}

function operatorAt(document, position) {
	const line = document.lineAt(position.line).text;
	const index = position.character;
	const operators = [...operatorDocs.keys()].sort((a, b) => b.length - a.length);

	for (const op of operators) {
		const start = Math.max(0, index - op.length + 1);
		const end = Math.min(line.length, index + op.length);

		for (let i = start; i <= end - op.length; i += 1) {
			if (line.slice(i, i + op.length) !== op) {
				continue;
			}

			if (index >= i && index <= i + op.length) {
				return op;
			}
		}
	}

	return undefined;
}

function markdownHover(text) {
	const markdown = new vscode.MarkdownString(text);
	markdown.supportHtml = false;
	markdown.isTrusted = false;
	return new vscode.Hover(markdown);
}

function deactivate() { }

module.exports = {
	activate,
	deactivate
};
