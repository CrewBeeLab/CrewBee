import { cpSync, readdirSync } from "node:fs";
import path from "node:path";
import { artifacts, packOpenCode, root, runNode, writeJson } from "./pack.mjs";

const { summary, env } = await packOpenCode();
const { packageRoot, runRoot } = summary;
const stagedTests = path.join(packageRoot, "tests/opencode");
cpSync(path.join(root, "tests/opencode"), stagedTests, { recursive: true });
const tests = [stagedTests, path.join(root, "tests/harnesses/opencode")].flatMap((directory) =>
  readdirSync(directory).filter((name) => name.endsWith(".test.mjs")).map((name) => path.join(directory, name)));
const output = runNode(["--test", "--test-reporter=tap", "--test-concurrency=1", ...tests],
  { cwd: packageRoot, env, log: path.join(runRoot, "tests.log") });
summary.testSummary = output.split(/\r?\n/).filter((line) => /^# (tests|pass|fail|skipped)/.test(line));
writeJson(path.join(runRoot, "summary.json"), summary);
writeJson(path.join(artifacts, "latest.json"), summary);
const { files, ...display } = summary;
console.log(JSON.stringify(display, null, 2));
