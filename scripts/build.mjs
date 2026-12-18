// Build script for @nijinn/design-tokens
// Reads structured JSON tokens from src/tokens/ and emits CSS + JSON artifacts into dist/.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const TOKENS_DIR = path.join(ROOT, "src", "tokens");
const DIST_DIR = path.join(ROOT, "dist");
const DIST_BRANDS_DIR = path.join(DIST_DIR, "brands");

async function readJson(filePath) {
    return JSON.parse(await readFile(filePath, "utf8"));
}

/**
 * Flatten a nested token object into [cssVarName, value] pairs prefixed with `--nij-`.
 * Supports `{ cssName, value }` leaf overrides for special legacy names (e.g. `--nij-radius`).
 */
function flattenTokens(obj, prefix = []) {
    const entries = [];
    for (const [key, val] of Object.entries(obj)) {
        if (val === null || val === undefined) continue;
        if (typeof val === "object" && !Array.isArray(val)) {
            if ("cssName" in val && "value" in val) {
                entries.push([val.cssName, String(val.value)]);
            } else {
                entries.push(...flattenTokens(val, [...prefix, key]));
            }
        } else {
            entries.push([`--nij-${[...prefix, key].join("-")}`, String(val)]);
        }
    }
    return entries;
}

function formatCssBlock(selector, entries, comment) {
    const lines = entries.map(([name, value]) => `    ${name}: ${value};`);
    const header = comment ? `/* ${comment} */\n` : "";
    return `${header}${selector} {\n${lines.join("\n")}\n}`;
}

async function main() {
    const core = await readJson(path.join(TOKENS_DIR, "core.json"));
    const light = await readJson(path.join(TOKENS_DIR, "themes", "light.json"));
    const dark = await readJson(path.join(TOKENS_DIR, "themes", "dark.json"));

    const brandFiles = (await readdir(path.join(TOKENS_DIR, "brands")))
        .filter((f) => f.endsWith(".json"))
        .sort();
    const brands = await Promise.all(
        brandFiles.map((f) => readJson(path.join(TOKENS_DIR, "brands", f)))
    );

    const coreEntries = flattenTokens(core);
    const lightEntries = flattenTokens(light);
    const darkEntries = flattenTokens(dark);

    const coreBlock = formatCssBlock(":root", coreEntries, "Core tokens definitions");
    const lightBlock = formatCssBlock(
        ':root,\n[data-theme="light"]',
        lightEntries,
        "Light theme design tokens"
    );
    const darkBlock = formatCssBlock('[data-theme="dark"]', darkEntries, "Dark theme design tokens");

    const brandBlocks = brands.map((brand) => {
        const selector =
            brand.id === "nijinn"
                ? `:root,\n[data-brand="${brand.id}"]`
                : `[data-brand="${brand.id}"]`;
        return formatCssBlock(
            selector,
            flattenTokens(brand.tokens),
            `Brand overrides: ${brand.meta?.name ?? brand.id}`
        );
    });

    await mkdir(DIST_BRANDS_DIR, { recursive: true });

    // 1. Main bundle (backward compatible + all themes & brands)
    const indexCss = [coreBlock, lightBlock, darkBlock, ...brandBlocks].join("\n\n") + "\n";
    await writeFile(path.join(DIST_DIR, "index.css"), indexCss, "utf8");

    // 2. Per-brand CSS & JSON bundles
    for (const brand of brands) {
        const brandBlock = formatCssBlock(
            `:root,\n[data-brand="${brand.id}"]`,
            flattenTokens(brand.tokens),
            `Brand: ${brand.meta?.name ?? brand.id}`
        );
        const brandCss = [coreBlock, lightBlock, darkBlock, brandBlock].join("\n\n") + "\n";
        await writeFile(path.join(DIST_BRANDS_DIR, `${brand.id}.css`), brandCss, "utf8");

        const brandBundle = {
            id: brand.id,
            meta: brand.meta,
            core,
            themes: { light, dark },
            tokens: brand.tokens,
            cssVariables: Object.fromEntries([
                ...coreEntries,
                ...flattenTokens(brand.tokens),
            ]),
        };
        await writeFile(
            path.join(DIST_BRANDS_DIR, `${brand.id}.json`),
            JSON.stringify(brandBundle, null, 2) + "\n",
            "utf8"
        );
    }

    // 3. Full JSON bundle
    const tokensJson = {
        core,
        themes: { light, dark },
        brands: Object.fromEntries(brands.map((b) => [b.id, b])),
    };
    await writeFile(
        path.join(DIST_DIR, "tokens.json"),
        JSON.stringify(tokensJson, null, 2) + "\n",
        "utf8"
    );

    console.log(
        `Built @nijinn/design-tokens: index.css, tokens.json, and ${brands.length} brand(s) (${brands.map((b) => b.id).join(", ")}).`
    );
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
