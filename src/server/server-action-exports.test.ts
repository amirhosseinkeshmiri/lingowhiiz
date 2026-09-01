import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import ts from "typescript";
import { describe, expect, it } from "vitest";

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(entryPath);
    return /\.[jt]sx?$/.test(entry.name) ? [entryPath] : [];
  });
}

function hasModifier(node: ts.Node, kind: ts.SyntaxKind) {
  return ts.canHaveModifiers(node)
    ? (ts.getModifiers(node)?.some((modifier) => modifier.kind === kind) ??
        false)
    : false;
}

function exportedRuntimeViolation(statement: ts.Statement) {
  if (!hasModifier(statement, ts.SyntaxKind.ExportKeyword)) {
    if (ts.isExportDeclaration(statement) && !statement.isTypeOnly)
      return "runtime re-export";
    return null;
  }
  if (
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement)
  )
    return null;
  if (
    ts.isFunctionDeclaration(statement) &&
    hasModifier(statement, ts.SyntaxKind.AsyncKeyword)
  )
    return null;
  return ts.SyntaxKind[statement.kind];
}

describe('file-level "use server" modules', () => {
  it("export only async actions at runtime", () => {
    const root = path.join(process.cwd(), "src");
    const violations = sourceFiles(root).flatMap((file) => {
      const source = ts.createSourceFile(
        file,
        readFileSync(file, "utf8"),
        ts.ScriptTarget.Latest,
        true,
      );
      const first = source.statements[0];
      const isServerActionModule =
        first &&
        ts.isExpressionStatement(first) &&
        ts.isStringLiteral(first.expression) &&
        first.expression.text === "use server";
      if (!isServerActionModule) return [];

      return source.statements.flatMap((statement) => {
        const violation = exportedRuntimeViolation(statement);
        return violation
          ? [`${path.relative(process.cwd(), file)}: ${violation}`]
          : [];
      });
    });

    expect(violations).toEqual([]);
  });
});
