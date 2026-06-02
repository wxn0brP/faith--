import { createFaithRuntime, runFaithSource } from "../src/index";

const runtime = createFaithRuntime();

runtime.set("user", "ash");
runtime.set("limit", 10);
runtime.set("api", {
	score(name: string) {
		return `${name}:${name.length * 47}`;
	},
});

await runFaithSource(
	`
result = summon '
	const limit = __rt.get("limit")
	return "hello " + args[0] + " / " + limit
' user

score = summon '
	const api = __rt.get("api")
	return api.score(args[0])
' user
`,
	{ runtime },
);

console.log(runtime.get("result"));
console.log(runtime.get("score"));
