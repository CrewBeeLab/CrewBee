import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { planMarketplaceRelease } from "./marketplace.mjs";

const { values } = parseArgs({ options: {
  candidate: { type: "string" },
  tag: { type: "string" },
  materials: { type: "string" },
  "require-ready": { type: "boolean" },
} });
try {
  if (!values.candidate) throw new Error("--candidate is required.");
  const materials = values.materials ? JSON.parse(readFileSync(values.materials, "utf8")) : undefined;
  const plan = planMarketplaceRelease(values.candidate, { tag: values.tag, materials });
  console.log(JSON.stringify(plan, null, 2));
  if (plan.status === "blocked" && values["require-ready"]) process.exitCode = 1;
} catch (error) {
  console.log(JSON.stringify({
    route: "desktop-marketplace",
    status: "blocked",
    blocked: [{ code: "input", message: error.message }],
    remoteWritten: false,
  }, null, 2));
  if (values["require-ready"]) process.exitCode = 1;
}
