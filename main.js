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
  async scanEntireProject() {
    const loader = acode.require('loader');
    const fs = acode.require('fs');
    const toast = acode.require('toast');

    try {
      loader.create("Python Helper", "Scanning project...");

      const files = [];
      const folders = editorManager.addedFolder;

      if (!folders || folders.length === 0) {
        toast("No folder opened.");
        return;
      }

      // Helper function to recursively scan directories
      async function scanDirectory(path) {
        const dir = fs(path);
        const entries = await dir.lsDir();
        for (const entry of entries) {
          if (entry.isDirectory) {
            await scanDirectory(entry.url);
          } else if (entry.name.endsWith('.py')) {
            const file = fs(entry.url);
            const content = await file.readFile('utf-8');
            files.push({ path: entry.url, content });
          }
        }
      }

      // Start scanning from all root folders
      for (const folder of folders) {
        await scanDirectory(folder.url);
      }

      // Reset symbols and alias map before new scan
      this.projectSymbols = { functions: new Set(), classes: new Set() };
      this.aliasMap = new Map();

      const result = scanPythonProject(files);
      this.projectSymbols = result.projectSymbols;
      this.aliasMap = result.aliasMap;

      toast(`Project scan complete. Found ${this.projectSymbols.functions.size} functions and ${this.projectSymbols.classes.size} classes.`);

    } catch (err) {
      console.error("[PythonHelper] scanEntireProject error:", err);
      toast(`Scan failed: ${err}`);
    } finally {
      loader.destroy();
    }
  }

  // === (method ini tidak lagi digunakan) ===

  // === (method ini tidak lagi digunakan) ===

  // === init dipanggil saat plugin dimuat ===
  init(baseUrl, $page, cache) {
    const toast = acode.require('toast');

    // Initial scan on load
    this.scanEntireProject();

    // Re-scan on save
    editorManager.on('save-file', (file) => {
      if (file.filename.endsWith('.py')) {
        this.scanEntireProject();
      }
    });

    // Clear symbols when a folder is removed
    editorManager.on('remove-folder', () => {
      this.projectSymbols = { functions: new Set(), classes: new Set() };
      this.aliasMap = new Map();
      toast("Project symbols cleared.");
    });

    // Register the completion provider
    acode.registerCompletionItemProvider('python', {
      getCompletions: (editor, session, pos, prefix, callback) => {
        const line = session.getLine(pos.row);
        const suggestions = getPythonSuggestions({
          line,
          cursorCol: pos.column,
          aliasMap: this.aliasMap,
          stubManager: this.stubManager,
          projectSymbols: this.projectSymbols,
        });

        // Map to acode's completion format
        const completions = suggestions.map(s => ({
          caption: s.label,
          value: s.label,
          meta: s.kind,
          score: 1000 // Give high score to our suggestions
        }));

        callback(null, completions);
      }
    });

    toast("Python Helper loaded");
  }

  // === destroy dipanggil saat plugin di-uninstall/disable ===
  destroy() {
    // It's good practice to try to remove listeners,
    // though Acode's API for this is not explicitly documented for 'save-file'.
    // We'll leave this empty for now as the editor handles teardown.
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