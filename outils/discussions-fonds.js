// Club House › Discussions : enregistre les fonds de conversation (dessinés par outils/discussions-fonds.html) dans assets/discussions/.
// Usage : node outils/discussions-fonds.js   (nécessite Playwright + Chromium)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const racine = path.resolve(__dirname, '..');
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(racine, 'outils/discussions-fonds.html'));
  await p.waitForFunction(() => window.pret === true);
  fs.mkdirSync(path.join(racine, 'assets/discussions'), { recursive: true });
  for (const id of ['mer', 'terrain']) {
    for (const [suf, W, H] of [['portrait', 900, 1600], ['paysage', 1600, 1000]]) {
      const url = await p.evaluate(([i, w, h]) => window.dessiner(i, w, h), [id, W, H]);
      const f = path.join(racine, 'assets/discussions', id + '-' + suf + '.jpg');
      fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
      console.log(f, fs.statSync(f).size);
    }
  }
  await b.close();
})();
