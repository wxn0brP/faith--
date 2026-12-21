import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export interface MokoszConfig {
	repos: string[];
	installed: Record<string, string>;
	hashes: Record<string, number>;
	versions: Record<string, string>;
	requires: Record<string, string[]>;
}

const CONFIG_FILE = "mokosz.json";

export function getConfigPath(baseDir: string) {
	return resolve(baseDir, CONFIG_FILE);
}

export function readConfig(baseDir: string) {
	const configPath = getConfigPath(baseDir);
	if (!existsSync(configPath)) {
		return null;
	}
	const content = readFileSync(configPath, "utf8");
	const config = JSON.parse(content) as MokoszConfig;
	config.hashes ??= {};
	config.versions ??= {};
	config.requires ??= {};
	return config;
}

export function writeConfig(baseDir: string, config: MokoszConfig) {
	const configPath = getConfigPath(baseDir);
	const dir = resolve(baseDir, "f--");
	if (!existsSync(dir)) {
		mkdirSync(dir, {
			recursive: true,
		});
	}
	writeFileSync(configPath, JSON.stringify(config, null, 2), "utf8");
}

export function emptyConfig(): MokoszConfig {
	return {
		repos: [],
		installed: {},
		hashes: {},
		versions: {},
		requires: {},
	};
}
