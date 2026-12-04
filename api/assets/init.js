// External, not inline: index.html's CSP has no 'unsafe-inline' in script-src.
Redoc.init(
  "./openapi.json",
  {
    disableGoogleFont: true,
    expandResponses: "200",
    theme: {
      typography: {
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        headings: { fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" },
        code: { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" }
      }
    }
  },
  document.getElementById("redoc")
);
