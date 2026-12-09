const fs = require("fs");
const path = require("path");

const root = __dirname;
const out = path.join(root, "www");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

const filesToCopy = [
  "index.html",
  "meaning.html",
  "statistics.html",
  "enigma.html",
  "sctript.js",
  "config.js",
];

const dirsToCopy = ["img", "js", "pages", "task-1", "task-2"];

for (const file of filesToCopy) {
  const src = path.join(root, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(out, file));
  }
}

fs.mkdirSync(path.join(out, "scss"), { recursive: true });
const cssSrc = path.join(root, "scss", "main.css");
if (fs.existsSync(cssSrc)) {
  fs.copyFileSync(cssSrc, path.join(out, "scss", "main.css"));
}

for (const dir of dirsToCopy) {
  const srcDir = path.join(root, dir);
  if (fs.existsSync(srcDir)) {
    fs.cpSync(srcDir, path.join(out, dir), { recursive: true });
  }
}

console.log("Built www/ successfully.");
