# Nijinn Design Tokens

Shared design tokens (CSS variables & JSON) for Nijinn web applications (`nijinn.io` and sub-sites) and email/public templates (`news.nijinn.io` / Listmonk).

## Installation (via GitHub)

In your project's `package.json`:

```json
{
  "dependencies": {
    "@nijinn/design-tokens": "github:Nijinn-io/nijinn-design-tokens#v0.2.0"
  }
}
```

Or via CLI:

```bash
npm install github:Nijinn-io/nijinn-design-tokens#v0.2.0
```

`npm` automatically runs `prepare` (`npm run build`) on install to generate `dist/`.

## Usage

### 1. CSS (Web apps & Listmonk public pages)

Import the main stylesheet:

```css
@import "@nijinn/design-tokens";
```

Switch themes (`light` / `dark`) and product brands (`nijinn`, `weather`, `frenchpresidential2027`) via HTML attributes:

```html
<html data-theme="dark" data-brand="weather">
```

Or import a standalone brand bundle (sets `:root` to that brand):

```css
@import "@nijinn/design-tokens/brands/weather.css";
```

### 2. JSON (Email templates, JS/TS, Tailwind)

```js
import tokens from "@nijinn/design-tokens/json" with { type: "json" };
import weatherBrand from "@nijinn/design-tokens/brands/weather.json" with { type: "json" };
```

Each `dist/brands/<brand>.json` contains `meta` (`name`, `siteUrl`, `logoUrl`, `footerText`), `core`, `themes` (`light`/`dark`), `tokens`, and pre-flattened `cssVariables`.

## Build

```bash
npm run build
```

Sources live in `src/tokens/` (`core.json`, `themes/*.json`, `brands/*.json`) and compile to `dist/`.
