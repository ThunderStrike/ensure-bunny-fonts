export const BUNNY_FONTS_HOST = "fonts.bunny.net";

const GOOGLE_FONTS_CSS_HOST = "fonts.googleapis.com";
const GOOGLE_FONTS_STATIC_HOST = "fonts.gstatic.com";

/**
 * Bunny Fonts is designed as a Google Fonts-compatible font CSS API.
 * The safest automated migration is therefore:
 * - fonts.googleapis.com/css...  -> fonts.bunny.net/css...
 * - fonts.googleapis.com/css2... -> fonts.bunny.net/css2...
 *
 * Standard Google Fonts preconnect URLs are also rewritten to Bunny Fonts:
 * - fonts.googleapis.com          -> fonts.bunny.net
 * - fonts.gstatic.com             -> fonts.bunny.net
 *
 * Direct fonts.gstatic.com font-file URLs are intentionally flagged instead of
 * rewritten, because Google static font file paths cannot be reliably mapped to
 * Bunny Fonts file paths without fetching and interpreting the generated CSS.
 */
const SUPPORTED_GOOGLE_FONTS_CSS_PATHS = new Set(["/css", "/css2"]);

function stripTrailingPunctuation(rawUrl) {
  return rawUrl.replace(/[.,;]+$/, "");
}

function unsupported(from, host, reason) {
  return {
    type: "unsupported-google-fonts",
    from,
    host,
    reason,
  };
}

function rewriteHost(cleanUrl) {
  return cleanUrl.replace(/^(https?:\/\/)([^/?#:]+)/i, `$1${BUNNY_FONTS_HOST}`);
}

function sourceForPath(pathname) {
  if (pathname === "/css2") return "Google Fonts CSS API v2";
  if (pathname === "/css") return "Google Fonts CSS API v1";
  return "Google Fonts preconnect";
}

function isHostOnlyUrl(parsed) {
  return parsed.pathname === "/" && parsed.search === "" && parsed.hash === "";
}

function hasMaterialIconFamily(parsed) {
  const families = parsed.searchParams.getAll("family");

  return families.some((family) => /^Material (Icons|Symbols)\b/i.test(family));
}

/**
 * Converts a Google Fonts URL to Bunny Fonts when it is safe to rewrite.
 *
 * @param {string} rawUrl
 * @returns {null | {type: "already-bunny-fonts", from: string} | {type: "rewrite", from: string, to: string, source: string} | {type: "unsupported-google-fonts", from: string, host: string, reason: string}}
 */
export function convertUrl(rawUrl) {
  const cleanUrl = stripTrailingPunctuation(rawUrl);

  let parsed;

  try {
    parsed = new URL(cleanUrl);
  } catch {
    return null;
  }

  if (parsed.hostname === BUNNY_FONTS_HOST) {
    return {
      type: "already-bunny-fonts",
      from: cleanUrl,
    };
  }

  if (parsed.hostname === GOOGLE_FONTS_CSS_HOST) {
    if (isHostOnlyUrl(parsed) || SUPPORTED_GOOGLE_FONTS_CSS_PATHS.has(parsed.pathname)) {
      if (hasMaterialIconFamily(parsed)) {
        return unsupported(
          cleanUrl,
          parsed.hostname,
          "Material Icons and Material Symbols are not automatically migrated because Bunny Fonts is intended for web font families, not Google's icon font APIs"
        );
      }

      return {
        type: "rewrite",
        from: cleanUrl,
        to: rewriteHost(cleanUrl),
        source: sourceForPath(parsed.pathname),
      };
    }

    return unsupported(
      cleanUrl,
      parsed.hostname,
      "Google Fonts URL is not a supported /css or /css2 stylesheet URL for automatic Bunny Fonts migration"
    );
  }

  if (parsed.hostname === GOOGLE_FONTS_STATIC_HOST) {
    if (isHostOnlyUrl(parsed)) {
      return {
        type: "rewrite",
        from: cleanUrl,
        to: rewriteHost(cleanUrl),
        source: "Google Fonts static preconnect",
      };
    }

    return unsupported(
      cleanUrl,
      parsed.hostname,
      "Direct Google Fonts static file URLs cannot be automatically mapped to Bunny Fonts; replace the Google Fonts CSS API URL instead or regenerate the embed from Bunny Fonts"
    );
  }

  return null;
}
