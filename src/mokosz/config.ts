import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export interface MokoszConfig {
	repos: string[];
	installed: Record<string, string>;
}

const CONFIG_FILE = "mokosz.json";

export function getConfigPath(baseDir: string): string {
	return resolve(baseDir, CONFIG_FILE);
}

export function readConfig(baseDir: string): MokoszConfig | null {
	const configPath = getConfigPath(baseDir);
	if (!existsSync(configPath)) {
		return null;
	}
	const content = readFileSync(configPath, "utf8");
	return JSON.parse(content) as MokoszConfig;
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
