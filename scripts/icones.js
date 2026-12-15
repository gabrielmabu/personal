"use strict";
// node scripts/icones.js — tira os PNG do ícone (public/icone-180.png, -192, -512) de public/icone.svg, no Chromium do
// Playwright (o mesmo dos testes): nada baixado, nada de serviço de fora. Rode de novo quando mudar o SVG.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const PUBLIC = path.join(__dirname, "..", "public");

(async () => {
  const svg = fs.readFileSync(path.join(PUBLIC, "icone.svg"), "utf8");
  const browser = await chromium.launch();
  try {
    for (const lado of [180, 192, 512]) {
      const p = await browser.newPage({ viewport: { width: lado, height: lado }, deviceScaleFactor: 1 });
      await p.setContent(`<style>html,body{margin:0}svg{display:block;width:${lado}px;height:${lado}px}</style>${svg}`);
      await p.screenshot({ path: path.join(PUBLIC, `icone-${lado}.png`), clip: { x: 0, y: 0, width: lado, height: lado } });
      await p.close();
      console.log(`public/icone-${lado}.png`);
    }
  } finally {
    await browser.close();
  }
})();
