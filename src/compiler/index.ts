import { Stmt } from "../ast";
import { tokenize } from "../lexer";
import { Parser } from "../parser";
import { FaithBundler } from "./bundler";
import { JsGenerator } from "./generator";
import { inlineRuntimeModuleSource } from "./inline-runtime";
import { buildModuleSource } from "./module-source";
import { indent } from "./text";

export interface CompileModuleOptions {
	runtimeImport?: string;
	baseDirExpression?: string;
	inlineImports?: boolean;
	onlyFunctions?: boolean;
}

export interface BundleModuleOptions extends CompileModuleOptions {
	entryPath: string;
}

export function parseFaith(source: string) {
	return new Parser(tokenize(source)).parseProgram();
}

export function compileFaithToJsBody(
	source: string,
	options: {
		onlyFunctions?: boolean;
	} = {},
) {
	return compileProgram(filterProgram(parseFaith(source), options));
}

export function compileProgram(stmts: Stmt[]) {
	const generator = new JsGenerator();
	return generator.program(stmts);
}

export function filterProgram(
	stmts: Stmt[],
	options: {
		onlyFunctions?: boolean;
	} = {},
) {
	if (!options.onlyFunctions) {
		return stmts;
	}
	return stmts.filter(
		stmt =>
			stmt.type === "FunctionDef" ||
			stmt.type === "Import" ||
			stmt.type === "Export",
	);
}

export function compileFaithToJsModule(
	source: string,
	options: CompileModuleOptions = {},
) {
	if (options.inlineImports) {
		throw new Error(
			"inlineImports requires an entry file; use bundleFaithFileToJsModule()",
		);
	}

	const runtimeImport = options.runtimeImport ?? "@wxn0brp/faith--";
	const baseDirExpression = options.baseDirExpression ?? "process.cwd()";
	const body = indent(compileFaithToJsBody(source, options), 2);

	return buildModuleSource(body, {
		kind: "package",
		runtimeImport,
		inlineImports: options.inlineImports ?? false,
		baseDirExpression,
	});
}

export function bundleFaithFileToJsModule(options: BundleModuleOptions) {
	const runtimeImport = options.runtimeImport ?? "@wxn0brp/faith--";
	const body = compileFaithFileToJsBody(options.entryPath);

	return buildModuleSource(indent(body, 2), {
		kind: "package",
		runtimeImport,
		inlineImports: true,
		baseDirExpression: "import.meta.dirname",
	});
}

export function bundleFaithFileToFullJsModule(options: BundleModuleOptions) {
	const body = compileFaithFileToJsBody(options.entryPath);
	const runtimeSource = inlineRuntimeModuleSource();
	return [
		runtimeSource.trimEnd(),
		"",
		"const __rt = createFaithRuntime({",
		"  baseDir: import.meta.dirname,",
		"});",
		"",
		"await (async (__rt) => {",
		indent(body, 2),
		"})(__rt);",
		"",
	].join("\n");
}

export function bundleFaithFileToWebModule(options: BundleModuleOptions) {
	const body = compileFaithFileToJsBody(options.entryPath);
	const runtimeSource = inlineRuntimeModuleSource();
	return [
		runtimeSource.trimEnd(),
		"",
		'const __rt = createFaithRuntime({ env: "browser" });',
		"",
		"try {",
		"  await (async (__rt) => {",
		indent(body, 4),
		"  })(__rt);",
		"} catch (error) {",
		"  if (!(error instanceof FaithExitError)) {",
		"    throw error;",
		"  }",
		"}",
		"",
	].join("\n");
}

export function compileFaithFileToJsBody(path: string) {
	const bundler = new FaithBundler();
	return bundler.compileFile(path);
}
