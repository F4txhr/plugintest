// src/pythonScanner.js
// Scanner sederhana untuk file Python:
// - cari def & class
// - cari import dan from-import

// Regex def & class (simpel)
const FUNC_REGEX = /^def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/gm;
const CLASS_REGEX = /^class\s+([A-Za-z_][A-Za-z0-9_]*)\s*(\(|:)/gm;

// Regex import
const IMPORT_REGEX =
  /^import\s+([A-Za-z_][A-Za-z0-9_\.]*)(\s+as\s+([A-Za-z_][A-Za-z0-9_]*))?/gm;
const FROM_IMPORT_REGEX =
  /^from\s+([A-Za-z_][A-Za-z0-9_\.]*)\s+import\s+(.+)$/gm;

/**
 * Extract fungsi & class dari 1 file Python.
 * @param {string} code
 * @returns {{functions: string[], classes: string[]}}
 */
export function extractDefinitions(code) {
  const functions = [];
  const classes = [];
  let match;

  while ((match = FUNC_REGEX.exec(code)) !== null) {
    functions.push(match[1]);
  }

  while ((match = CLASS_REGEX.exec(code)) !== null) {
    classes.push(match[1]);
  }

  return { functions, classes };
}

/**
 * Extract informasi import (library + alias).
 * @param {string} code
 * @returns {{modules: Set<string>, aliasMap: Map<string, string>}}
 */
export function extractImports(code) {
  const modules = new Set();
  const aliasMap = new Map();
  let match;

  // import pandas as pd
  while ((match = IMPORT_REGEX.exec(code)) !== null) {
    const fullName = match[1];
    const alias = match[3];
    const baseModule = fullName.split(".")[0];

    modules.add(baseModule);
    if (alias) {
      aliasMap.set(alias, baseModule);
    } else {
      aliasMap.set(baseModule, baseModule);
    }
  }

  // from pandas import DataFrame, read_csv as rc
  while ((match = FROM_IMPORT_REGEX.exec(code)) !== null) {
    const moduleName = match[1];
    const importedPart = match[2];
    const baseModule = moduleName.split(".")[0];

    modules.add(baseModule);

    const items = importedPart.split(",").map((s) => s.trim());
    for (const item of items) {
      const parts = item.split(/\s+as\s+/);
      const importedName = parts[0];
      const alias = parts[1];

      if (!alias) {
        aliasMap.set(importedName, baseModule);
      } else {
        aliasMap.set(alias, baseModule);
      }
    }
  }

  return { modules, aliasMap };
}

/**
 * Scan banyak file Python.
 * (di versi ini kita pakai 1 file aktif saja, tapi fungsi ini siap untuk multi-file)
 *
 * @param {{path: string, content: string}[]} files
 * @returns {{
 *   projectSymbols: {functions: Set<string>, classes: Set<string>},
 *   modules: Set<string>,
 *   aliasMap: Map<string, string>
 * }}
 */
export function scanPythonProject(files) {
  const projectSymbols = {
    functions: new Set(),
    classes: new Set(),
  };
  const modules = new Set();
  const aliasMapGlobal = new Map();

  for (const file of files) {
    const code = file.content || "";

    const defs = extractDefinitions(code);
    defs.functions.forEach((fn) => projectSymbols.functions.add(fn));
    defs.classes.forEach((cl) => projectSymbols.classes.add(cl));

    const { modules: mods, aliasMap } = extractImports(code);
    mods.forEach((m) => modules.add(m));
    for (const [alias, mod] of aliasMap.entries()) {
      aliasMapGlobal.set(alias, mod);
    }
  }

  return { projectSymbols, modules, aliasMap: aliasMapGlobal };
}