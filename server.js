// Endereço próprio do Portal de Jogos & Apps (criado por Daniel).
// Porta de entrada com identidade: capa/título/descrição verdadeiros para a
// prévia de compartilhamento, levando o visitante ao Portal.
// Preserva ?adm=1 (e qualquer outro parâmetro) ao redirecionar.
const http = require("http");
const coverBase64 = require("./cover");

const PORTAL =
  "https://muse.ai/s/portal-de-jogos-x0k6xkwvoy7xhxb/JCwNCKA89GrYrjgP7M6J_W3wOeezq0ExubS-ImIRTPs";
const TITLE = "Portal de Jogos & Apps";
const DESC = "Jogos e aplicativos para jogar no celular. Criado por Daniel.";
const cover = Buffer.from(coverBase64, "base64");

// Robôs de prévia (WhatsApp, Facebook, Telegram...) recebem a página com os
// metadados; pessoas são levadas direto ao Portal.
const CRAWLER =
  /(facebookexternalhit|whatsapp|telegram|twitterbot|linkedinbot|slackbot|discordbot|googlebot|bingbot|applebot|pinterest|embedly|quora|vkshare|skypeuripreview)/i;

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#2563eb"/><rect x="18" y="36" width="64" height="28" rx="14" fill="#fff"/><rect x="28" y="47" width="14" height="6" fill="#2563eb"/><rect x="32" y="43" width="6" height="14" fill="#2563eb"/><circle cx="66" cy="44" r="4" fill="#ef4444"/><circle cx="74" cy="52" r="4" fill="#f59e0b"/><circle cx="66" cy="60" r="4" fill="#22c55e"/></svg>`;

function page(origin, target) {
  const img = `${origin}/capa.png`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
<meta name="description" content="${DESC}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${TITLE}">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${DESC}">
<meta property="og:url" content="${origin}/">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${TITLE}">
<meta name="twitter:description" content="${DESC}">
<meta name="twitter:image" content="${img}">
<style>
  body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
       background:linear-gradient(180deg,#082f8c,#0284c7);color:#fff;
       min-height:100vh;display:flex;flex-direction:column;align-items:center;
       justify-content:center;text-align:center;padding:24px;box-sizing:border-box}
  img{width:min(92vw,560px);border-radius:20px;box-shadow:0 18px 50px rgba(0,0,0,.35)}
  h1{font-size:clamp(28px,6vw,44px);margin:26px 0 8px}
  p{font-size:clamp(16px,4vw,20px);color:#dbeafe;margin:0 0 26px}
  a{background:#fde047;color:#082f8c;font-weight:800;font-size:20px;
    padding:16px 42px;border-radius:999px;text-decoration:none;
    box-shadow:0 10px 26px rgba(0,0,0,.3)}
  small{margin-top:22px;color:#bfdbfe;font-size:14px}
</style>
</head>
<body>
  <img src="/capa.png" alt="Capa do ${TITLE}" width="1200" height="630">
  <h1>${TITLE}</h1>
  <p>Jogos e aplicativos para jogar no celular</p>
  <a href="${target}">Entrar no Portal</a>
  <small>Criado por Daniel</small>
</body>
</html>`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const origin = `https://${req.headers.host || "portal-de-jogos-e-apps.onrender.com"}`;

  if (url.pathname === "/capa.png") {
    res.writeHead(200, {
      "Content-Type": "image/png",
      "Content-Length": cover.length,
      "Cache-Control": "public, max-age=86400",
    });
    return res.end(req.method === "HEAD" ? undefined : cover);
  }
  if (url.pathname === "/favicon.svg" || url.pathname === "/favicon.ico") {
    res.writeHead(200, { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" });
    return res.end(favicon);
  }
  if (url.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    return res.end("ok");
  }
  if (url.pathname !== "/") {
    res.writeHead(302, { Location: "/" + url.search });
    return res.end();
  }

  // Preserva os parâmetros (ex.: ?adm=1) ao levar ao Portal.
  const target = PORTAL + url.search;
  const ua = req.headers["user-agent"] || "";
  if (!CRAWLER.test(ua) && url.searchParams.get("previa") !== "1") {
    res.writeHead(302, { Location: target, "Cache-Control": "no-store" });
    return res.end();
  }
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  res.end(page(origin, target));
});

const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`Portal de Jogos & Apps — entrada ouvindo na porta ${port}`));
