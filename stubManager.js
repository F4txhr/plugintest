// src/stubManager.js
// Simple stub manager untuk modul Python builtin / eksternal

const builtinPythonStubs = {
  math: {
    module: "math",
    aliases: [],
    functions: ["ceil", "floor", "sqrt", "sin", "cos"],
    classes: {},
  },
  os: {
    module: "os",
    aliases: [],
    functions: ["listdir", "remove", "mkdir", "rmdir"],
    classes: {},
  },
};

export class StubManager {
  constructor() {
    this.stubs = new Map();
    Object.keys(builtinPythonStubs).forEach((k) => {
      this.stubs.set(k, builtinPythonStubs[k]);
    });
  }

  addOrMergeStub(module, stub) {
    const existing =
      this.stubs.get(module) || {
        module,
        aliases: [],
        functions: [],
        classes: {},
      };

    if (stub.functions) {
      const setFn = new Set(existing.functions || []);
      stub.functions.forEach((f) => setFn.add(f));
      existing.functions = Array.from(setFn);
    }

    if (stub.classes) {
      existing.classes = existing.classes || {};
      for (const [cls, methods] of Object.entries(stub.classes)) {
        const setM = new Set(existing.classes[cls] || []);
        methods.forEach((m) => setM.add(m));
        existing.classes[cls] = Array.from(setM);
      }
    }

    this.stubs.set(module, existing);
  }

  getStub(module) {
    return this.stubs.get(module);
  }

  hasStub(module) {
    return this.stubs.has(module);
  }

  listModules() {
    return Array.from(this.stubs.keys());
  }
}