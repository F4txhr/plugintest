// src/suggestEngine.js
// Engine suggestion sederhana untuk Python

function detectContext(line, cursorCol) {
  const left = line.slice(0, cursorCol);

  const m = left.match(/([A-Za-z_][A-Za-z0-9_]*)\.$/);
  if (m) {
    return { type: "module-attr", base: m[1] };
  }

  const t = left.match(/([A-Za-z_][A-Za-z0-9_]*)$/);
  if (t) {
    return { type: "bare", prefix: t[1] };
  }

  return { type: "none" };
}

/**
 * @typedef {Object} Suggestion
 * @property {string} label
 * @property {string} insert
 * @property {string} kind   // "function" | "class" | "module"
 */

/**
 * Engine suggest Python
 * @param {{
 *   line: string,
 *   cursorCol: number,
 *   aliasMap: Map<string,string>,
 *   stubManager: StubManager,
 *   projectSymbols: {functions: Set<string>, classes: Set<string>}
 * }} ctx
 * @returns {Suggestion[]}
 */
export function getPythonSuggestions(ctx) {
  const { line, cursorCol, aliasMap, stubManager, projectSymbols } = ctx;

  const contextInfo = detectContext(line, cursorCol);
  const suggestions = [];

  if (contextInfo.type === "module-attr") {
    const base = contextInfo.base;
    const module = aliasMap.get(base) || base;

    const stub = stubManager.getStub(module);
    if (!stub) return suggestions;

    (stub.functions || []).forEach((fn) => {
      suggestions.push({
        label: fn + "()",
        insert: fn + "()",
        kind: "function",
      });
    });

    const classes = stub.classes || {};
    for (const clsName in classes) {
      const methods = classes[clsName] || [];
      methods.forEach((m) => {
        suggestions.push({
          label: `${clsName}.${m}()`,
          insert: m + "()",
          kind: "function",
        });
      });
    }

    return suggestions;
  }

  if (contextInfo.type === "bare") {
    const prefix = contextInfo.prefix || "";

    projectSymbols.functions.forEach((fn) => {
      if (fn.startsWith(prefix)) {
        suggestions.push({
          label: fn + "()",
          insert: fn + "()",
          kind: "function",
        });
      }
    });

    projectSymbols.classes.forEach((cl) => {
      if (cl.startsWith(prefix)) {
        suggestions.push({
          label: cl,
          insert: cl,
          kind: "class",
        });
      }
    });

    stubManager.listModules().forEach((mod) => {
      if (mod.startsWith(prefix)) {
        suggestions.push({
          label: mod,
          insert: mod,
          kind: "module",
        });
      }
    });

    return suggestions;
  }

  return suggestions;
}