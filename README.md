# ensure-bunny-fonts

A small Node.js CLI that audits and optionally rewrites compatible Google Fonts URLs to use [Bunny Fonts](https://fonts.bunny.net/).

It scans common source and template files for static Google Fonts URLs and converts supported Google Fonts CSS API URLs to `https://fonts.bunny.net/...`, preserving the existing font family, weight, style, `display`, `text`, and other query parameters.

## Install

```bash
aube install -D ensure-bunny-fonts
```

Or run directly with `aubr` (or others) after publishing:

```bash
aube ensure-bunny-fonts
```

## Usage

Audit the current project:

```bash
ensure-bunny-fonts
```

Rewrite supported Google Fonts URLs:

```bash
ensure-bunny-fonts --write
```

Fail CI when rewrite candidates or unsupported Google Fonts URLs are found:

```bash
ensure-bunny-fonts --check
```

Scan a specific directory:

```bash
ensure-bunny-fonts --root ./src
```

## package.json scripts

```json
{
  "scripts": {
    "fonts:check": "ensure-bunny-fonts --check",
    "fonts:fix": "ensure-bunny-fonts --write"
  }
}
```

## Bunny Fonts URL formats this package targets

Bunny Fonts is intended as a drop-in replacement for Google Fonts, so the canonical migration is to change the Google Fonts host while preserving the path and query string:

```txt
https://fonts.googleapis.com/css?family={family...}
https://fonts.googleapis.com/css2?family={family...}
```

becomes:

```txt
https://fonts.bunny.net/css?family={family...}
https://fonts.bunny.net/css2?family={family...}
```

For example:

```txt
https://fonts.bunny.net/css?family=Roboto:400,700&display=swap
https://fonts.bunny.net/css2?family=Inter:wght@400;700&display=swap
```

## What gets rewritten

Google Fonts CSS API v2 URLs:

```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap" rel="stylesheet">
```

become:

```html
<link href="https://fonts.bunny.net/css2?family=Inter:wght@400;700&display=swap" rel="stylesheet">
```

Google Fonts CSS API v1 URLs:

```css
@import url("https://fonts.googleapis.com/css?family=Roboto:400,700&display=swap");
```

become:

```css
@import url("https://fonts.bunny.net/css?family=Roboto:400,700&display=swap");
```

Standard Google Fonts preconnects:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
```

become:

```html
<link rel="preconnect" href="https://fonts.bunny.net">
<link rel="preconnect" href="https://fonts.bunny.net" crossorigin>
```

## Supported automatic rewrites

This package intentionally rewrites only URL shapes that match Bunny Fonts' Google Fonts-compatible stylesheet scope:

- `https://fonts.googleapis.com/css...`
- `https://fonts.googleapis.com/css2...`
- host-only `https://fonts.googleapis.com` preconnect URLs
- host-only `https://fonts.gstatic.com` preconnect URLs

## Flagged for manual review

These are not automatically rewritten:

- direct `fonts.gstatic.com` font-file URLs such as `.woff2` files, because Google static font paths cannot be reliably mapped to Bunny Fonts paths without regenerating the stylesheet
- Google Fonts URLs that do not use `/css` or `/css2`, such as `/icon`
- Google Material Icons and Material Symbols families, because Bunny Fonts targets web font families rather than Google's icon font APIs

## Notes

This tool only checks static URL-based font imports and asset references. It does not modify CSS declarations like:

```css
body {
  font-family: "Inter", sans-serif;
}
```

Those declarations can stay as they are; the font family names remain the same after switching the stylesheet host.

If an HTML tag already has an `integrity` attribute, the hash is content-based and is likely tied to the exact CSS or font bytes returned by Google. Recheck or remove stale SRI values after rewriting, because Bunny Fonts may return equivalent font CSS from a different host with different bytes.

## Development

Run tests:

```bash
aubr test
```

Run the smoke check against the sample project:

```bash
aubr test:smoke
```

## License

MIT
