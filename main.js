// src/main.js - Python Helper untuk Acode (pakai template acode-plugin)

// import modul-modul pendukung (dibundle oleh esbuild)
import { scanPythonProject } from "./pythonScanner";
import { parseRequirements } from "./requirementsParser.js";
import { StubManager } from "./stubManager";
import { getPythonSuggestions } from "./suggestEngine";

const PLUGIN_ID = "com.fatttod.pythonhelper";

class PythonHelperPlugin {
  constructor() {
    this.stubManager = new StubManager();
    this.projectSymbols = {
      functions: new Set(),
      classes: new Set(),
    };
    this.aliasMap = new Map();
  }

  // === scan file .py yang sedang dibuka ===
  // === scan file .py yang sedang dibuka ===
rescanCurrentFile() {
  try {
    // tampilkan popup loading
    const loader = acode.require('loader');
    loader.create("Python Helper", "Sedang scan file...");

    setTimeout(() => {
      try {
        const { editor, activeFile } = editorManager;
        const session = editor && editor.session;
        if (!session) {
          loader.destroy(); // Hancurkan loader jika editor tidak ada
          acode.alert("Python Helper", "Editor tidak tersedia.");
          return;
        }

        const code = session.getValue() || "";

        // reset data
        this.projectSymbols = {
          functions: new Set(),
          classes: new Set(),
        };
        this.aliasMap = new Map();

        const filename = activeFile?.filename || "current.py";

        const files = [
          {
            path: filename,
            content: code,
          },
        ];

        const result = scanPythonProject(files);
        this.projectSymbols = result.projectSymbols;
        this.aliasMap = result.aliasMap;

        loader.destroy(); // Hancurkan loader setelah selesai

        // buat message debug
        const debugMsg = `
Scan selesai ✔️
File: ${filename}

🔹 Fungsi ditemukan: ${this.projectSymbols.functions.size}
${[...this.projectSymbols.functions].map(f => "- " + f).join("\n")}

🔹 Class ditemukan: ${this.projectSymbols.classes.size}
${[...this.projectSymbols.classes].map(c => "- " + c).join("\n")}

🔹 Alias import:
${[...this.aliasMap.entries()].map(([a, m]) => `- ${a} → ${m}`).join("\n") || "- (tidak ada)"}
        `;

        // tampilkan popup hasil scan
        acode.alert("Python Helper - Hasil Scan", debugMsg.trim());

      } catch (e) {
        loader.destroy(); // Hancurkan loader jika ada error
        console.error("[PythonHelper] Scan error:", e);
        acode.alert("Python Helper Error", String(e));
      }
    }, 200); // delay untuk menampilkan popup pertama
  } catch (err) {
    console.error("[PythonHelper] rescanCurrentFile error:", err);
    acode.alert("Python Helper Error", String(err));
  }
}

  // === ambil suggestion berdasarkan posisi cursor ===
  showSuggestionsForCurrentLine() {
    try {
      const { editor } = editorManager;
      const session = editor && editor.session;
      if (!session) {
        acode.alert("Python Helper", "Editor tidak tersedia.");
        return;
      }

      const pos = editor.getCursorPosition();
      const line = session.getLine(pos.row);
      const column = pos.column;

      const suggestions = getPythonSuggestions({
        line,
        cursorCol: column,
        aliasMap: this.aliasMap,
        stubManager: this.stubManager,
        projectSymbols: this.projectSymbols,
      });

      if (!suggestions.length) {
        acode.toast("Python Helper: tidak ada suggestion.");
        return;
      }

      // sementara tampilkan via alert sederhana
      const lines = suggestions
        .slice(0, 20)
        .map((s) => `${s.label}  [${s.kind}]`);
      const msg = lines.join("\n");

      acode.alert("Python Helper Suggestions", msg);
    } catch (err) {
      console.error("[PythonHelper] showSuggestionsForCurrentLine error:", err);
      acode.alert("Python Helper Error", String(err));
    }
  }

  // === init dipanggil saat plugin dimuat ===
  init(baseUrl, $page, cache) {
    const { editor } = editorManager;
    const { commands } = editor;

    // command untuk scan file aktif
    commands.addCommand({
      name: "python-helper-rescan-current",
      description: "Python Helper: scan file Python yang sedang dibuka",
      exec: () => this.rescanCurrentFile(),
    });

    // command untuk tampilkan suggestion
    commands.addCommand({
      name: "python-helper-suggest",
      description: "Python Helper: tampilkan suggestion sederhana",
      exec: () => this.showSuggestionsForCurrentLine(),
    });

    acode.toast("Python Helper loaded");
  }

  // === destroy dipanggil saat plugin di-uninstall/disable ===
  destroy() {
    try {
      const { editor } = editorManager;
      const { commands } = editor;
      commands.removeCommand("python-helper-rescan-current");
      commands.removeCommand("python-helper-suggest");
    } catch (err) {
      console.error("[PythonHelper] destroy error:", err);
    }
  }
}

// registrasi ke Acode
if (window.acode) {
  const plugin = new PythonHelperPlugin();

  acode.setPluginInit(PLUGIN_ID, (baseUrl, $page, cache) => {
    plugin.init(baseUrl, $page, cache);
  });

  acode.setPluginUnmount(PLUGIN_ID, () => {
    plugin.destroy();
  });
}