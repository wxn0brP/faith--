import {
	existsSync,
	mkdirSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { extractFaithBlock } from "./markdown";

const CACHE_DIR = resolve(homedir(), ".cache", "mokosz");

function getCacheDir(repo: string): string {
	return resolve(CACHE_DIR, repo.replace("/", "__"));
}

function getRawUrl(repo: string, page: string): string {
	return `https://raw.githubusercontent.com/wiki/${repo}/${page}.md`;
}

async function fetchRaw(url: string): Promise<string> {
	const res = await fetch(url);
	if (!res.ok) {
		throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
	}
	return res.text();
}

export async function fetchWikiPage(
	repo: string,
	page: string,
): Promise<string> {
	const url = getRawUrl(repo, page);
	const markdown = await fetchRaw(url);
	const faith = extractFaithBlock(markdown);
	if (faith === null) {
		throw new Error(`No \`\`\`faith-- block found in ${page}`);
	}
	return faith;
}

export async function listWikiPages(repo: string): Promise<string[]> {
	const wikiUrl = `https://github.com/${repo}.wiki.git`;
	const cacheDir = getCacheDir(repo);

	if (existsSync(cacheDir)) {
		rmSync(cacheDir, {
			recursive: true,
			force: true,
		});
	}
	mkdirSync(cacheDir, {
		recursive: true,
	});

	const { execSync } = await import("node:child_process");
	execSync(`git clone --depth=1 ${wikiUrl} ${cacheDir}`, {
		stdio: "pipe",
	});

	const files = readdirSync(cacheDir);
	return files.filter(f => f.endsWith(".md")).map(f => f.replace(".md", ""));
}

export function saveFaithFile(baseDir: string, name: string, content: string) {
	const dir = resolve(baseDir, "f--");
	if (!existsSync(dir)) {
		mkdirSync(dir, {
			recursive: true,
		});
	}
	const filePath = resolve(dir, `${name}.faith`);
	writeFileSync(filePath, content, "utf8");
}

export function listInstalled(baseDir: string): string[] {
	const dir = resolve(baseDir, "f--");
	if (!existsSync(dir)) {
		return [];
	}
	return readdirSync(dir)
		.filter(f => f.endsWith(".faith"))
		.map(f => f.replace(".faith", ""));
}

export function removeInstalled(baseDir: string, name: string): boolean {
	const filePath = resolve(baseDir, "f--", `${name}.faith`);
	if (!existsSync(filePath)) {
		return false;
	}
	rmSync(filePath);
	return true;
}
