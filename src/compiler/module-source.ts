export type RuntimeSourceOptions = {
	kind: "package";
	runtimeImport: string;
	inlineImports: boolean;
	baseDirExpression: string;
};

export function buildModuleSource(
	body: string,
	options: RuntimeSourceOptions,
): string {
	const lines = [
		`import { createFaithRuntime${options.inlineImports ? "" : ", runFaithSource"} } from ${JSON.stringify(options.runtimeImport)};`,
		"",
		"const __rt = createFaithRuntime({",
		`  baseDir: ${options.baseDirExpression},`,
		"});",
		"",
	];

	if (!options.inlineImports) {
		lines.push(
			"__rt.setImportHandler((source, runtime) => runFaithSource(source, { runtime }));",
			"",
		);
		lines.push(
			"__rt.setExportHandler((source, runtime) => runFaithSource(source, { runtime, onlyFunctions: true }));",
			"",
		);
	}

	lines.push("await (async (__rt) => {", body, "})(__rt);", "");
	return lines.join("\n");
}
