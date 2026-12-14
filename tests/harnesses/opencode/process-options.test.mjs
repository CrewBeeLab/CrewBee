import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

// Parse source only: never import the executable scripts or start a child process.
const root = fileURLToPath(new URL("../../../", import.meta.url));
const methods = new Set(["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"]);
function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? files(full) : /\.[cm]?[jt]s$/.test(entry.name) ? [full] : [];
  });
}
for (const directory of ["scripts/harnesses/opencode", "tests/harnesses/opencode", "tests/opencode"]) {
  for (const file of files(path.join(root, directory))) {
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
    const imports = new Map();
    const namespaces = new Set();
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !/^(node:)?child_process$/.test(statement.moduleSpecifier.text)) continue;
      const bindings = statement.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) {
        for (const item of bindings.elements) imports.set(item.name.text, (item.propertyName ?? item.name).text);
      } else if (bindings && ts.isNamespaceImport(bindings)) namespaces.add(bindings.name.text);
      if (statement.importClause?.name) namespaces.add(statement.importClause.name.text);
    }
    function visit(node) {
      if (ts.isCallExpression(node)) {
        const callee = node.expression;
        const method = ts.isIdentifier(callee) ? imports.get(callee.text)
          : ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression) && namespaces.has(callee.expression.text) ? callee.name.text : undefined;
        if (methods.has(method)) {
          const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
          test(`${path.relative(root, file)}:${line} ${method} explicitly hides its direct child`, () => {
            const options = node.arguments.at(-1);
            assert.ok(options && ts.isObjectLiteralExpression(options), "Inspect nonliteral options before allowing this launch");
            // Last relevant write must be literal true; a later spread could undo it.
            const writes = options.properties.filter((p) => ts.isSpreadAssignment(p) || p.name?.getText(source).replaceAll(/["']/g, "") === "windowsHide");
            const last = writes.at(-1);
            assert.ok(last && ts.isPropertyAssignment(last) && last.initializer.kind === ts.SyntaxKind.TrueKeyword, "Expected windowsHide: true with no later override");
          });
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
}
