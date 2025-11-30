// src/requirementsParser.js
// Parser sederhana untuk requirements.txt

/**
 * Parse requirements.txt → daftar package name
 * @param {string} text
 * @returns {string[]} packages
 */
export function parseRequirements(text) {
  const packages = [];
  const lines = text.split(/\r?\n/);

  for (let line of lines) {
    line = line.trim();
    if (!line || line.startsWith("#")) continue;

    const m = line.match(/^([A-Za-z0-9_\-]+)/);
    if (m) {
      packages.push(m[1]);
    }
  }

  return packages;
}