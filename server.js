const http = require("http");
const fs = require("fs");
const path = require("path");

const rootDir = __dirname;
const envPath = path.join(rootDir, ".env.local");
const port = Number(process.env.PORT || 3000);

function loadEnvFile() {
  if (!fs.existsSync(envPath)) {
    return {};
  }

  const content = fs.readFileSync(envPath, "utf8");
  const entries = {};

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    entries[key] = value;
  }

  return entries;
}

const env = {
  ...loadEnvFile(),
  ...process.env
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function sendFile(res, filePath, contentType) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      sendJson(res, 404, { success: false, error: "Datei nicht gefunden." });
      return;
    }

    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
}

async function handleGuests(res) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    sendJson(res, 503, {
      success: false,
      error: "Dashboard ist nicht konfiguriert. Prüfen Sie .env.local."
    });
    return;
  }

  try {
    const response = await fetch(`${env.SUPABASE_URL}/rest/v1/guests?select=id,name,email,phone&order=id.desc`, {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      sendJson(res, response.status, {
        success: false,
        error: data.message || "Gästeliste konnte nicht geladen werden."
      });
      return;
    }

    sendJson(res, 200, {
      success: true,
      guests: Array.isArray(data) ? data : []
    });
  } catch (error) {
    console.error(error);
    sendJson(res, 500, {
      success: false,
      error: "Unerwarteter Fehler beim Laden der Gästeliste."
    });
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);

  if (url.pathname === "/api/guests") {
    handleGuests(res);
    return;
  }

  if (url.pathname === "/" || url.pathname === "/index.html") {
    sendFile(res, path.join(rootDir, "index.html"), "text/html; charset=utf-8");
    return;
  }

  if (url.pathname === "/dashboard.css") {
    sendFile(res, path.join(rootDir, "dashboard.css"), "text/css; charset=utf-8");
    return;
  }

  if (url.pathname === "/dashboard.js") {
    sendFile(res, path.join(rootDir, "dashboard.js"), "application/javascript; charset=utf-8");
    return;
  }

  if (url.pathname === "/logo.png") {
    sendFile(res, path.join(rootDir, "logo.png"), "image/png");
    return;
  }

  sendJson(res, 404, { success: false, error: "Nicht gefunden." });
});

server.listen(port, () => {
  console.log(`INVLIST läuft auf http://localhost:${port}`);
});
