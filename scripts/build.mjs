// Build script for design tokens
import { mkdir, readFile, writeFile } from "node:fs/promises";

const files = [
    "src/tokens.css",
    "src/themes/light.css",
    "src/themes/dark.css"
];

const contents = await Promise.all(files.map((file) => readFile(file, "utf8")));
const output = contents.join("\n\n");

await mkdir("dist", { recursive: true });
await writeFile("dist/index.css", output, "utf8");