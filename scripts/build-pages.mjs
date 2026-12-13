import { cp, mkdir, rm } from "node:fs/promises";

const output = "docs";
await rm(output, { recursive: true, force: true });
await mkdir(`${output}/src`, { recursive: true });
await cp("index.html", `${output}/index.html`);
await cp("src/styles.css", `${output}/styles.css`);
await cp("dist/src/app.js", `${output}/src/app.js`);
await cp("dist/src/game.js", `${output}/src/game.js`);
await cp(".nojekyll", `${output}/.nojekyll`);
