import {
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { extractFaithBlock } from "./markdown";

const CACHE_DIR = resolve(homedir(), ".cache", "mokosz");
const CACHE_TTL_MS = 60 * 60 * 1000;

function getCacheDir(repo: string) {
	return resolve(CACHE_DIR, repo.replace("/", "__"));
}

function getRawUrl(repo: string, page: string) {
	return `https://raw.githubusercontent.com/wiki/${repo}/${encodeURIComponent(page)}.md`;
}

async function fetchRaw(url: string) {
	const res = await fetch(url, {
		signal: AbortSignal.timeout(10000),
		headers: {
			"User-Agent": "faith--/mokosz",
		},
	});
	if (!res.ok) {
		throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
	}
	return res.text();
}

async function ensureWikiCache(repo: string) {
	const cacheDir = getCacheDir(repo);
	const stamp = resolve(cacheDir, ".mokosz-cache");
	const fresh =
		existsSync(cacheDir) &&
		existsSync(stamp) &&
		Date.now() - Number(readFileSync(stamp, "utf8")) < CACHE_TTL_MS;
	const { execFileSync } = await import("node:child_process");
	const wikiUrl = `https://github.com/${repo}.wiki.git`;

	if (fresh) {
		return cacheDir;
	}
	if (existsSync(cacheDir)) {
		try {
			execFileSync(
				"git",
				[
					"-C",
					cacheDir,
					"fetch",
					"--depth=1",
					"origin",
				],
				{
					stdio: "pipe",
				},
			);
			execFileSync(
				"git",
				[
					"-C",
					cacheDir,
					"reset",
					"--hard",
					"origin/HEAD",
				],
				{
					stdio: "pipe",
				},
			);
			writeFileSync(stamp, String(Date.now()), "utf8");
			return cacheDir;
		} catch {
			rmSync(cacheDir, {
				recursive: true,
				force: true,
			});
		}
	}

	mkdirSync(cacheDir, {
		recursive: true,
	});
	execFileSync(
		"git",
		[
			"clone",
			"--depth=1",
			wikiUrl,
			cacheDir,
		],
		{
			stdio: "pipe",
		},
	);
	writeFileSync(stamp, String(Date.now()), "utf8");
	return cacheDir;
}

export async function fetchWikiPage(
	repo: string,
	page: string,
): Promise<string> {
	const url = getRawUrl(repo, page);
	const markdown = await fetchRaw(url);
	const faith = extractFaithBlock(markdown);
	if (faith === null) {
		throw new Error(`No faith-- block found in ${page}`);
	}
	return faith;
}

export async function listWikiPages(repo: string) {
	const cacheDir = await ensureWikiCache(repo);
	const files = readdirSync(cacheDir);
	return files
		.filter(file => file.endsWith(".md"))
		.map(file => file.replace(".md", ""));
}

export async function publishWikiPage(
	repo: string,
	name: string,
	content: string,
	token: string,
) {
	const cacheDir = await ensureWikiCache(repo);
	const pagePath = resolve(cacheDir, `${name}.md`);
	writeFileSync(pagePath, content, "utf8");

	const { execFileSync } = await import("node:child_process");
	try {
		execFileSync(
			"git",
			[
				"-C",
				cacheDir,
				"add",
				"--",
				`${name}.md`,
			],
			{
				stdio: "pipe",
			},
		);
		const status = execFileSync(
			"git",
			[
				"-C",
				cacheDir,
				"status",
				"--porcelain",
			],
			{
				encoding: "utf8",
				stdio: [
					"ignore",
					"pipe",
					"pipe",
				],
			},
		);
		if (status.trim().length > 0) {
			execFileSync(
				"git",
				[
					"-C",
					cacheDir,
					"-c",
					"user.name=faith--",
					"-c",
					"user.email=faith@local",
					"commit",
					"-m",
					`Upload ${name}`,
				],
				{
					stdio: "pipe",
				},
			);
		}
		execFileSync(
			"git",
			[
				"-C",
				cacheDir,
				"push",
				`https://x-access-token:${token}@github.com/${repo}.wiki.git`,
				"HEAD",
			],
			{
				stdio: "pipe",
			},
		);
	} catch {
		throw new Error(`Failed to publish ${name} to ${repo}`);
	}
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

export function listInstalled(baseDir: string) {
	const dir = resolve(baseDir, "f--");
	if (!existsSync(dir)) {
		return [];
	}
	return readdirSync(dir)
		.filter(file => file.endsWith(".faith"))
		.map(file => file.replace(".faith", ""));
}

export function removeInstalled(baseDir: string, name: string) {
	const filePath = resolve(baseDir, "f--", `${name}.faith`);
	if (!existsSync(filePath)) {
		return false;
	}
	rmSync(filePath);
	return true;
}
