import { existsSync, readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { compileFaithToJsBody } from "../compiler";
import { stableHash } from "../runtime/values";
import { emptyConfig, readConfig, writeConfig } from "./config";
import type { MokoszConfig } from "./config";
import { parseFaithMeta } from "./markdown";
import {
	fetchWikiPage,
	listWikiPages,
	publishWikiPage,
	removeInstalled,
	saveFaithFile,
} from "./wiki";

export async function mokoszCommand(args: string[], baseDir: string) {
	const subcommand = args[0];

	if (subcommand === undefined) {
		printUsage();
		return;
	}

	switch (subcommand) {
		case "init": {
			const repo = args[1];
			if (repo === undefined) {
				console.error("Usage: faith-- mokosz init <user/repo>");
				process.exit(1);
			}
			const config = readConfig(baseDir) ?? emptyConfig();
			if (config.repos.includes(repo)) {
				console.log(`Repository ${repo} already added.`);
				return;
			}
			config.repos.push(repo);
			writeConfig(baseDir, config);
			console.log(`Added repository: ${repo}`);
			break;
		}

		case "rm": {
			const nameArg = args[1];
			if (nameArg === undefined) {
				console.error("Usage: faith-- mokosz rm <name> or <repo>:<name>");
				process.exit(1);
			}
			const config = readConfig(baseDir);
			if (config === null || config.repos.length === 0) {
				console.error(
					"No mokosz config found. Run: faith-- mokosz init <user/repo>",
				);
				process.exit(1);
			}

			const colonIndex = nameArg.indexOf(":");
			const forceRepo =
				colonIndex > 0 ? nameArg.slice(0, colonIndex) : undefined;
			const name = colonIndex > 0 ? nameArg.slice(colonIndex + 1) : nameArg;
			const reposToTry = forceRepo
				? [
						forceRepo,
					]
				: config.repos;

			if (
				!(await fetchAndInstall(name, reposToTry, config, baseDir, new Set()))
			) {
				console.error(`Library '${name}' not found in any repository.`);
				process.exit(1);
			}
			console.log(
				`Saved to ./f--/${name}.faith (from ${config.installed[name]})`,
			);
			break;
		}

		case "add": {
			const config = readConfig(baseDir);
			if (config === null || Object.keys(config.installed).length === 0) {
				console.log("No libraries installed.");
				return;
			}
			console.log("Installed libraries:");
			for (const [lib, repo] of Object.entries(config.installed)) {
				console.log(`  ${lib} (from ${repo})`);
			}
			break;
		}

		case "ban": {
			const name = args[1];
			if (name === undefined) {
				console.error("Usage: faith-- mokosz ban <name>");
				process.exit(1);
			}
			const config = readConfig(baseDir);
			if (config === null || !removeInstalled(baseDir, name)) {
				console.error(`Library '${name}' is not installed.`);
				process.exit(1);
			}
			delete config.installed[name];
			delete config.hashes[name];
			delete config.versions[name];
			delete config.requires[name];
			writeConfig(baseDir, config);
			console.log(`Banned ${name}.`);
			break;
		}

		case "ulti": {
			const config = readConfig(baseDir);
			if (config === null || Object.keys(config.installed).length === 0) {
				console.log("No libraries to ulti.");
				return;
			}
			const force = args[2] === "force";
			for (const [name, repo] of Object.entries(config.installed)) {
				try {
					const content = await fetchWikiPage(repo, name);
					validateContent(name, content);
					const meta = parseFaithMeta(content);
					const version = meta.version ?? "";
					const current = diskHash(baseDir, name);

					if (!force && current !== null && current !== config.hashes[name]) {
						console.log(`${name} modified locally, skipping.`);
						continue;
					}
					if (!force && version !== "" && config.versions[name] === version) {
						console.log(`${name} pinned at ${version}.`);
						continue;
					}
					const hash = stableHash(content);
					if (
						!force &&
						hash === config.hashes[name] &&
						version === (config.versions[name] ?? "")
					) {
						console.log(`${name} unchanged.`);
						continue;
					}

					console.log(`Ulti-ing ${name} from ${repo}...`);
					saveFaithFile(baseDir, name, content);
					config.hashes[name] = hash;
					config.versions[name] = version;
					config.requires[name] = meta.requires;
				} catch (err) {
					console.error(`Failed to ulti ${name}: ${errorMessage(err)}`);
				}
			}
			writeConfig(baseDir, config);
			console.log("Ulti complete.");
			break;
		}

		case "upload": {
			const config = readConfig(baseDir);
			if (config === null || config.repos.length === 0) {
				console.error(
					"No mokosz config found. Run: faith-- mokosz init <user/repo>",
				);
				process.exit(1);
			}

			const file = args[1];
			if (file === undefined) {
				const allPages: {
					repo: string;
					pages: string[];
				}[] = [];
				for (const repo of config.repos) {
					try {
						console.log(`Fetching from ${repo}...`);
						allPages.push({
							repo,
							pages: await listWikiPages(repo),
						});
					} catch (err) {
						console.error(`Failed to fetch from ${repo}: ${errorMessage(err)}`);
					}
				}

				console.log("Available libraries:");
				for (const { repo, pages } of allPages) {
					console.log(`  [${repo}]`);
					for (const page of pages) {
						console.log(`    ${page}`);
					}
				}
				break;
			}

			const repo = args[2] ?? config.repos[0];
			const name = basename(file, ".faith");
			let source: string;
			try {
				source = readFileSync(file, "utf8");
			} catch {
				console.error(`Cannot read file: ${file}`);
				process.exit(1);
			}
			try {
				validateContent(name, source);
			} catch (err) {
				console.error(errorMessage(err));
				process.exit(1);
			}

			const token = process.env.GITHUB_TOKEN;
			if (token === undefined || token.length === 0) {
				console.error("Set GITHUB_TOKEN to upload a library.");
				process.exit(1);
			}
			const page = [
				`# ${name}`,
				"",
				"```faith--",
				source.trim(),
				"```",
				"",
			].join("\n");
			try {
				await publishWikiPage(repo, name, page, token);
			} catch (err) {
				console.error(errorMessage(err));
				process.exit(1);
			}
			console.log(`Uploaded ${name} to ${repo}.`);
			break;
		}

		default:
			console.error(`Unknown subcommand: ${subcommand}`);
			printUsage();
			process.exit(1);
	}
}

async function fetchAndInstall(
	name: string,
	repos: string[],
	config: MokoszConfig,
	baseDir: string,
	seen: Set<string>,
	verbose = true,
) {
	const errors: string[] = [];
	for (const repo of repos) {
		try {
			if (verbose) {
				console.log(`Trying ${repo}...`);
			}
			const content = await fetchWikiPage(repo, name);
			validateContent(name, content);
			const meta = parseFaithMeta(content);
			seen.add(name);
			for (const dep of meta.requires) {
				if (seen.has(dep)) {
					continue;
				}
				const depPath = resolve(baseDir, "f--", `${dep}.faith`);
				if (config.installed[dep] !== undefined && existsSync(depPath)) {
					continue;
				}
				await fetchAndInstall(dep, repos, config, baseDir, seen, false);
			}
			saveFaithFile(baseDir, name, content);
			config.installed[name] = repo;
			config.hashes[name] = stableHash(content);
			config.versions[name] = meta.version ?? "";
			config.requires[name] = meta.requires;
			writeConfig(baseDir, config);
			return true;
		} catch (err) {
			errors.push(`${repo}: ${errorMessage(err)}`);
		}
	}
	if (verbose) {
		for (const error of errors) {
			console.error(`  ${error}`);
		}
	}
	return false;
}

function validateContent(name: string, content: string) {
	try {
		compileFaithToJsBody(content, {});
	} catch (err) {
		throw new Error(
			`Library '${name}' has invalid source: ${errorMessage(err)}`,
		);
	}
}

function diskHash(baseDir: string, name: string) {
	try {
		return stableHash(
			readFileSync(resolve(baseDir, "f--", `${name}.faith`), "utf8"),
		);
	} catch {
		return null;
	}
}

function errorMessage(error: unknown) {
	return error instanceof Error ? error.message : String(error);
}

function printUsage() {
	console.log("Faith-- mokosz - library distribution via GitHub Wiki");
	console.log("Usage:");
	console.log("  faith-- mokosz init <user/repo>   Add wiki repository");
	console.log("  faith-- mokosz rm <name>          Install library from wiki");
	console.log("  faith-- mokosz rm <repo>:<name>   Install from specific repo");
	console.log("  faith-- mokosz add                List installed libraries");
	console.log("  faith-- mokosz ban <name>         Uninstall library");
	console.log(
		"  faith-- mokosz ulti [force]       Update libraries, skip local edits",
	);
	console.log(
		"  faith-- mokosz upload [file]      List pages or publish a file",
	);
}
