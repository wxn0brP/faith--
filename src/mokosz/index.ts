import { readConfig, writeConfig } from "./config";
import { fetchWikiPage, listWikiPages, saveFaithFile } from "./wiki";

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
			const config = readConfig(baseDir) ?? {
				repos: [],
				installed: {},
			};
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

			for (const repo of reposToTry) {
				try {
					console.log(`Trying ${repo}...`);
					const content = await fetchWikiPage(repo, name);
					saveFaithFile(baseDir, name, content);
					config.installed[name] = repo;
					writeConfig(baseDir, config);
					console.log(`Saved to ./f--/${name}.faith (from ${repo})`);
					return;
				} catch {}
			}
			console.error(`Library '${name}' not found in any repository.`);
			process.exit(1);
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

		case "ulti": {
			const config = readConfig(baseDir);
			if (config === null || Object.keys(config.installed).length === 0) {
				console.log("No libraries to ulti.");
				return;
			}
			for (const [name, repo] of Object.entries(config.installed)) {
				try {
					console.log(`Ulti-ing ${name} from ${repo}...`);
					const content = await fetchWikiPage(repo, name);
					saveFaithFile(baseDir, name, content);
				} catch (err) {
					console.error(`Failed to ulti ${name}: ${err}`);
				}
			}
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

			const allPages: {
				repo: string;
				pages: string[];
			}[] = [];
			for (const repo of config.repos) {
				try {
					console.log(`Fetching from ${repo}...`);
					const pages = await listWikiPages(repo);
					allPages.push({
						repo,
						pages,
					});
				} catch (err) {
					console.error(`Failed to fetch from ${repo}: ${err}`);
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

		default:
			console.error(`Unknown subcommand: ${subcommand}`);
			printUsage();
			process.exit(1);
	}
}

function printUsage() {
	console.log("Faith-- mokosz - library distribution via GitHub Wiki");
	console.log("Usage:");
	console.log("  faith-- mokosz init <user/repo>   Add wiki repository");
	console.log("  faith-- mokosz rm <name>          Install library from wiki");
	console.log("  faith-- mokosz rm <repo>:<name>   Install from specific repo");
	console.log("  faith-- mokosz add                List installed libraries");
	console.log(
		"  faith-- mokosz ulti               Update all installed libraries",
	);
	console.log(
		"  faith-- mokosz upload             List available libraries from wiki",
	);
}
