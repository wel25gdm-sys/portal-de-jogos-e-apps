// MUNDO APP — criado por Daniel.
// Loja web estilo Play Store morando no endereço próprio do Daniel.
// Sem dependências: só Node. Catálogo inicial (seed) permanente no código;
// envios/avaliações/reportes/ajustes/senha em data.json no servidor, com
// backup exportável/importável no ADM (o plano grátis pode apagar o arquivo
// num reinício — por isso o backup existe e isso é avisado no painel).
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const coverBase64 = require("./cover");
const icons = require("./icons");
const logoBase64 = require("./logo");

const TITLE = "MUNDO APP";
const DESC = "Descubra. Jogue. Explore. Um universo de jogos e aplicativos para você se divertir! Criado por Daniel.";
const ADMIN_EMAIL = "wel.25gdm@gmail.com";
const DATA_FILE = path.join(__dirname, "data.json");
// Endereços públicos oficiais: o atual e o curto. Atrás do endereço curto,
// o proxy manda x-forwarded-host; só hosts desta lista viram OG/canonical,
// para ninguém forjar a prévia com um host qualquer.
const PUBLIC_HOSTS = ["portal-de-jogos-e-apps.onrender.com", "mundo-app.onrender.com"];
function publicOrigin(req) {
  const clean = (v) => String(v || "").split(",")[0].trim().toLowerCase().split(":")[0];
  const forwarded = clean(req.headers["x-forwarded-host"]);
  const host = clean(req.headers.host);
  const chosen = PUBLIC_HOSTS.includes(forwarded) ? forwarded
    : PUBLIC_HOSTS.includes(host) ? host
    : PUBLIC_HOSTS[0];
  return `https://${chosen}`;
}
const cover = Buffer.from(coverBase64, "base64");
const icon192 = Buffer.from(icons.icon192, "base64");
const icon512 = Buffer.from(icons.icon512, "base64");
const logoWide = Buffer.from(logoBase64, "base64");

// ---------- Catálogo inicial real (permanente) ----------
const SEED = [
  {
    id: "raposa-aventureira",
    type: "jogo",
    name: "Raposa Aventureira",
    creator: "Daniel",
    category: "Aventura",
    desc: "15 fases em 5 mundos, voo, chefões, medalhas, várias raposas jogáveis, modo online e Infinito. Direto no celular, sem baixar nada.",
    cover: "https://jogo-raposinha.onrender.com/og-cover.jpg",
    gallery: ["https://jogo-raposinha.onrender.com/og-cover.jpg"],
    priceType: "gratis",
    price: "",
    link: "https://jogo-raposinha.onrender.com/",
    linkType: "web",
    orientation: "Deitado ou em pé",
    requirements: "Celular com navegador e internet",
    plan: "base",
    status: "approved",
    paused: false,
    featured: true,
    featuredUntil: null,
    sponsored: false,
    pixConfirmed: true,
    tested: true,
    createdAt: "2026-12-23T00:00:00.000Z",
  },
  {
    id: "coroa-de-ouro",
    type: "jogo",
    name: "Coroa de Ouro — Reino dos Tesouros",
    creator: "Daniel",
    category: "Quebra-cabeças",
    desc: "Combine gemas, faça combos explosivos, enfrente Guardiões chefão, use a Carta Real e reconstrua o reino. 120 fases para desafiar os amigos.",
    cover: "https://coroa-de-ouro.onrender.com/assets/capa-oficial-v25.jpg",
    gallery: ["https://coroa-de-ouro.onrender.com/assets/capa-oficial-v25.jpg"],
    priceType: "gratis",
    price: "",
    link: "https://coroa-de-ouro.onrender.com/",
    linkType: "web",
    orientation: "Em pé",
    requirements: "Celular com navegador e internet",
    plan: "base",
    status: "approved",
    paused: false,
    featured: true,
    featuredUntil: null,
    sponsored: false,
    pixConfirmed: true,
    tested: true,
    createdAt: "2026-12-23T00:00:00.000Z",
  },
];

const CATEGORIES = [
  "Aventura", "Ação", "Quebra-cabeças", "Corrida", "Esportes", "Simulador",
  "RPG", "Estratégia", "Cartas", "Tabuleiros", "Infantil", "Utilidades",
  "Educação", "Finanças", "Saúde", "Outros",
];

// ---------- Dados persistidos (arquivo JSON) ----------
function defaultData() {
  return {
    items: [], // envios e edições (itens com id do seed substituem o seed)
    ratings: {}, // itemId -> { deviceId: estrelas }
    reports: [],
    settings: { price7: "", price30: "", pixKey: "", vagas: 6 },
    admin: { passHash: null, salt: null },
    secret: crypto.randomBytes(32).toString("hex"),
  };
}
let data = defaultData();
try {
  const raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  data = Object.assign(defaultData(), raw);
  data.settings = Object.assign(defaultData().settings, raw.settings || {});
  data.admin = Object.assign(defaultData().admin, raw.admin || {});
} catch (e) { /* primeiro uso: começa do zero */ }

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 1)); }
    catch (e) { console.error("Falha ao salvar data.json:", e.message); }
  }, 150);
}

function allItems() {
  const byId = new Map(SEED.map((i) => [i.id, { ...i }]));
  for (const it of data.items) byId.set(it.id, { ...(byId.get(it.id) || {}), ...it });
  return [...byId.values()];
}
function featuredActive(it, now) {
  if (it.status !== "approved" || it.paused) return false;
  if (it.sponsored) return it.featuredUntil && new Date(it.featuredUntil) > now;
  return !!it.featured;
}
function ratingOf(id) {
  const r = data.ratings[id] || {};
  const vals = Object.values(r);
  if (!vals.length) return { avg: null, count: 0 };
  return { avg: Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10, count: vals.length };
}
function publicItem(it, now) {
  const { contact, pixProof, ...pub } = it;
  return { ...pub, featuredActive: featuredActive(it, now), rating: ratingOf(it.id) };
}

// ---------- Autenticação ADM ----------
function hashPass(pass, salt) {
  return crypto.scryptSync(pass, salt, 64).toString("hex");
}
function sessionToken() {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30;
  const body = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  const sig = crypto.createHmac("sha256", data.secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}
function isAdmin(req) {
  const cookie = req.headers.cookie || "";
  const m = cookie.match(/(?:^|;\s*)portal_adm=([^;]+)/);
  if (!m) return false;
  const [body, sig] = decodeURIComponent(m[1]).split(".");
  if (!body || !sig) return false;
  const expect = crypto.createHmac("sha256", data.secret).update(body).digest("base64url");
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return false;
  try { return JSON.parse(Buffer.from(body, "base64url").toString()).exp > Date.now(); }
  catch (e) { return false; }
}
const loginTries = new Map();

// ---------- Utilidades HTTP ----------
function send(res, code, body, type) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
  res.writeHead(code, { "Content-Type": type || "text/plain; charset=utf-8", "Content-Length": buf.length, "Cache-Control": "no-store" });
  res.end(buf);
}
function sendJson(res, code, obj) { send(res, code, JSON.stringify(obj), "application/json; charset=utf-8"); }
function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => { raw += c; if (raw.length > 2_000_000) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(raw || "{}")); } catch (e) { resolve({}); } });
    req.on("error", () => resolve({}));
  });
}
const clean = (v, max) => String(v == null ? "" : v).trim().slice(0, max || 500);
const isUrl = (v) => /^https?:\/\/[^\s]+\.[^\s]+/i.test(v || "");

const indexHtml = () => fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const appJs = () => fs.readFileSync(path.join(__dirname, "app.js"), "utf8");
const swJs = () => fs.readFileSync(path.join(__dirname, "sw.js"), "utf8");

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#0b5ed7"/><circle cx="50" cy="46" r="27" fill="#1293e8"/><path d="M30 38c6-8 16-11 24-7-3 6-10 7-14 12-4 4-11 2-10-5zM55 58c7-3 15 1 16 7-6 6-16 6-21 1 0-4 2-7 5-8z" fill="#7ed321"/><ellipse cx="50" cy="52" rx="42" ry="13" fill="none" stroke="#ffc400" stroke-width="6" transform="rotate(-14 50 52)"/></svg>`;

function manifest(adm) {
  return JSON.stringify({
    name: adm ? "ADM MUNDO APP" : TITLE,
    short_name: adm ? "ADM Mundo" : "MUNDO APP",
    description: DESC,
    lang: "pt-BR",
    start_url: adm ? "/adm" : "/",
    scope: adm ? "/adm" : "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b5ed7",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = url.pathname;
  const now = new Date();

  try {
    // ----- Arquivos e identidade -----
    if (p === "/capa.png") {
      res.writeHead(200, { "Content-Type": "image/png", "Content-Length": cover.length, "Cache-Control": "public, max-age=86400" });
      return res.end(req.method === "HEAD" ? undefined : cover);
    }
    if (p === "/icon-192.png" || p === "/icon-512.png") {
      const buf = p.includes("192") ? icon192 : icon512;
      res.writeHead(200, { "Content-Type": "image/png", "Content-Length": buf.length, "Cache-Control": "public, max-age=86400" });
      return res.end(req.method === "HEAD" ? undefined : buf);
    }
    if (p === "/logo-mundo-app.png") {
      res.writeHead(200, { "Content-Type": "image/png", "Content-Length": logoWide.length, "Cache-Control": "public, max-age=86400" });
      return res.end(req.method === "HEAD" ? undefined : logoWide);
    }
    if (p === "/favicon.svg" || p === "/favicon.ico") return send(res, 200, faviconSvg, "image/svg+xml");
    if (p === "/manifest.webmanifest") return send(res, 200, manifest(false), "application/manifest+json");
    if (p === "/manifest-adm.webmanifest") return send(res, 200, manifest(true), "application/manifest+json");
    if (p === "/app.js") return send(res, 200, appJs(), "text/javascript; charset=utf-8");
    if (p === "/sw.js") return send(res, 200, swJs(), "text/javascript; charset=utf-8");
    if (p === "/health") return send(res, 200, "ok");

    // ----- API pública -----
    if (p === "/api/catalog" && req.method === "GET") {
      const items = allItems()
        .filter((i) => i.status === "approved" && !i.paused)
        .map((i) => publicItem(i, now));
      const ocupadas = items.filter((i) => i.featuredActive).length;
      return sendJson(res, 200, {
        items,
        categories: CATEGORIES,
        settings: {
          price7: data.settings.price7, price30: data.settings.price30,
          pixKey: data.settings.pixKey, vagas: data.settings.vagas,
        },
        radar: { vagas: data.settings.vagas, ocupadas, livres: Math.max(0, data.settings.vagas - ocupadas) },
      });
    }

    if (p === "/api/submit" && req.method === "POST") {
      const b = await readBody(req);
      const item = {
        id: "item-" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex"),
        type: b.type === "app" ? "app" : "jogo",
        name: clean(b.name, 80), creator: clean(b.creator, 60),
        category: CATEGORIES.includes(b.category) ? b.category : "Outros",
        desc: clean(b.desc, 1200), cover: clean(b.cover, 500),
        gallery: Array.isArray(b.gallery) ? b.gallery.map((g) => clean(g, 500)).filter(isUrl).slice(0, 6) : [],
        priceType: b.priceType === "pago" ? "pago" : "gratis",
        price: clean(b.price, 30), link: clean(b.link, 500),
        linkType: ["web", "apk", "externo"].includes(b.linkType) ? b.linkType : "web",
        orientation: clean(b.orientation, 40), requirements: clean(b.requirements, 200),
        plan: ["base", "d7", "d30"].includes(b.plan) ? b.plan : "base",
        contact: clean(b.contact, 200), pixProof: clean(b.pixProof, 500),
        status: "pending", paused: false, featured: false, featuredUntil: null,
        sponsored: false, pixConfirmed: false, tested: false,
        createdAt: now.toISOString(),
      };
      if (!item.name || !item.creator || !isUrl(item.link) || !isUrl(item.cover))
        return sendJson(res, 400, { error: "Preencha nome, criador, link do jogo/app e link da capa (endereços completos, começando com https://)." });
      if (item.priceType === "pago" && !item.price)
        return sendJson(res, 400, { error: "Informe o preço ou marque como Grátis." });
      if (!item.gallery.length) item.gallery = [item.cover];
      data.items.push(item); save();
      return sendJson(res, 200, { ok: true });
    }

    if (p === "/api/rate" && req.method === "POST") {
      const b = await readBody(req);
      const stars = Math.round(Number(b.stars));
      const device = clean(b.device, 80);
      const item = allItems().find((i) => i.id === b.id && i.status === "approved" && !i.paused);
      if (!item || !device || stars < 1 || stars > 5) return sendJson(res, 400, { error: "Avaliação inválida." });
      data.ratings[item.id] = data.ratings[item.id] || {};
      data.ratings[item.id][device] = stars; save();
      return sendJson(res, 200, { ok: true, rating: ratingOf(item.id) });
    }

    if (p === "/api/report" && req.method === "POST") {
      const b = await readBody(req);
      const item = allItems().find((i) => i.id === b.id);
      if (!item || !clean(b.reason, 500)) return sendJson(res, 400, { error: "Escreva o motivo do reporte." });
      data.reports.push({
        id: "rep-" + Date.now().toString(36), itemId: item.id, itemName: item.name,
        reason: clean(b.reason, 500), contact: clean(b.contact, 200),
        status: "aberto", createdAt: now.toISOString(),
      });
      save();
      return sendJson(res, 200, { ok: true });
    }

    // ----- ADM -----
    if (p === "/api/admin/status" && req.method === "GET") {
      return sendJson(res, 200, { hasPassword: !!data.admin.passHash, logged: isAdmin(req), email: ADMIN_EMAIL });
    }
    if ((p === "/api/admin/setup" || p === "/api/admin/login") && req.method === "POST") {
      const b = await readBody(req);
      const ip = req.socket.remoteAddress || "?";
      const tries = (loginTries.get(ip) || []).filter((t) => Date.now() - t < 10 * 60 * 1000);
      if (tries.length >= 10) return sendJson(res, 429, { error: "Muitas tentativas. Aguarde alguns minutos." });
      const emailOk = clean(b.email, 120).toLowerCase() === ADMIN_EMAIL;
      const pass = String(b.password || "");
      if (p.endsWith("setup")) {
        if (data.admin.passHash) return sendJson(res, 400, { error: "A senha já foi criada. Use o login." });
        if (!emailOk) return sendJson(res, 400, { error: "E-mail de administrador incorreto." });
        if (pass.length < 6) return sendJson(res, 400, { error: "Crie uma senha com pelo menos 6 caracteres." });
        data.admin.salt = crypto.randomBytes(16).toString("hex");
        data.admin.passHash = hashPass(pass, data.admin.salt); save();
      } else {
        const ok = emailOk && data.admin.passHash &&
          crypto.timingSafeEqual(Buffer.from(hashPass(pass, data.admin.salt)), Buffer.from(data.admin.passHash));
        if (!ok) {
          tries.push(Date.now()); loginTries.set(ip, tries);
          return sendJson(res, 401, { error: "E-mail ou senha incorretos." });
        }
      }
      res.setHeader("Set-Cookie",
        `portal_adm=${encodeURIComponent(sessionToken())}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""}`);
      return sendJson(res, 200, { ok: true });
    }
    if (p === "/api/admin/logout" && req.method === "POST") {
      res.setHeader("Set-Cookie", "portal_adm=; Path=/; HttpOnly; Max-Age=0");
      return sendJson(res, 200, { ok: true });
    }

    if (p.startsWith("/api/admin/")) {
      if (!isAdmin(req)) return sendJson(res, 401, { error: "Faça login no painel." });

      if (p === "/api/admin/state" && req.method === "GET") {
        const items = allItems().map((i) => ({ ...i, featuredActive: featuredActive(i, now), rating: ratingOf(i.id) }));
        const ocupadas = items.filter((i) => i.featuredActive).length;
        return sendJson(res, 200, {
          items, reports: data.reports, settings: data.settings,
          radar: { vagas: data.settings.vagas, ocupadas, livres: Math.max(0, data.settings.vagas - ocupadas) },
        });
      }

      if (p === "/api/admin/item" && req.method === "POST") {
        const b = await readBody(req);
        const current = allItems().find((i) => i.id === b.id);
        if (!current) return sendJson(res, 404, { error: "Item não encontrado." });
        const it = { ...current };
        const action = b.action;
        if (action === "approve") {
          const querDestaquePago = it.plan !== "base";
          if (querDestaquePago && !it.pixConfirmed && b.pixConfirmed !== true)
            return sendJson(res, 400, { error: "Confirme o Pix recebido antes de aprovar com destaque pago." });
          if (b.pixConfirmed === true) it.pixConfirmed = true;
          it.status = "approved"; it.paused = false;
          if (querDestaquePago) {
            const dias = it.plan === "d30" ? 30 : 7;
            it.sponsored = true; it.featured = false;
            it.featuredUntil = new Date(Date.now() + dias * 86400000).toISOString();
          }
        } else if (action === "reject") it.status = "rejected";
        else if (action === "pause") it.paused = true;
        else if (action === "unpause") it.paused = false;
        else if (action === "confirmPix") it.pixConfirmed = true;
        else if (action === "feature7" || action === "feature30") {
          if (!it.pixConfirmed && b.pixConfirmed !== true)
            return sendJson(res, 400, { error: "Confirme o Pix recebido antes de destacar." });
          it.pixConfirmed = true; it.sponsored = true; it.featured = false;
          it.featuredUntil = new Date(Date.now() + (action === "feature30" ? 30 : 7) * 86400000).toISOString();
        } else if (action === "featureEditorial") { it.featured = true; it.sponsored = false; it.featuredUntil = null; }
        else if (action === "unfeature") { it.featured = false; it.sponsored = false; it.featuredUntil = null; }
        else if (action === "tested") it.tested = b.value === true;
        else if (action === "price") {
          it.priceType = b.priceType === "pago" ? "pago" : "gratis";
          it.price = clean(b.price, 30);
        } else if (action === "delete") {
          data.items = data.items.filter((i) => i.id !== it.id);
          if (SEED.some((s) => s.id === it.id))
            data.items.push({ ...it, status: "rejected", paused: true, featured: false, sponsored: false });
          save(); return sendJson(res, 200, { ok: true });
        } else return sendJson(res, 400, { error: "Ação desconhecida." });

        const idx = data.items.findIndex((i) => i.id === it.id);
        if (idx >= 0) data.items[idx] = it; else data.items.push(it);
        save();
        return sendJson(res, 200, { ok: true, item: { ...it, featuredActive: featuredActive(it, now), rating: ratingOf(it.id) } });
      }

      if (p === "/api/admin/settings" && req.method === "POST") {
        const b = await readBody(req);
        data.settings.price7 = clean(b.price7, 30);
        data.settings.price30 = clean(b.price30, 30);
        data.settings.pixKey = clean(b.pixKey, 200);
        const vagas = Math.round(Number(b.vagas));
        if (vagas >= 1 && vagas <= 50) data.settings.vagas = vagas;
        save();
        return sendJson(res, 200, { ok: true, settings: data.settings });
      }

      if (p === "/api/admin/report" && req.method === "POST") {
        const b = await readBody(req);
        const rep = data.reports.find((r) => r.id === b.id);
        if (!rep) return sendJson(res, 404, { error: "Reporte não encontrado." });
        rep.status = b.status === "resolvido" ? "resolvido" : "aberto";
        save();
        return sendJson(res, 200, { ok: true });
      }

      if (p === "/api/admin/password" && req.method === "POST") {
        const b = await readBody(req);
        const pass = String(b.password || "");
        if (pass.length < 6) return sendJson(res, 400, { error: "A nova senha precisa de pelo menos 6 caracteres." });
        data.admin.salt = crypto.randomBytes(16).toString("hex");
        data.admin.passHash = hashPass(pass, data.admin.salt); save();
        return sendJson(res, 200, { ok: true });
      }

      if (p === "/api/admin/backup" && req.method === "GET") {
        const { secret, ...rest } = data;
        res.setHeader("Content-Disposition", `attachment; filename="portal-backup-${now.toISOString().slice(0, 10)}.json"`);
        return sendJson(res, 200, { portalBackup: 1, exportedAt: now.toISOString(), data: rest });
      }
      if (p === "/api/admin/restore" && req.method === "POST") {
        const b = await readBody(req);
        const incoming = b && b.data ? b.data : b;
        if (!incoming || !Array.isArray(incoming.items))
          return sendJson(res, 400, { error: "Arquivo de backup inválido." });
        const secret = data.secret;
        data = Object.assign(defaultData(), incoming);
        data.secret = secret;
        data.settings = Object.assign(defaultData().settings, incoming.settings || {});
        data.admin = Object.assign(defaultData().admin, incoming.admin || {});
        save();
        return sendJson(res, 200, { ok: true });
      }
      return sendJson(res, 404, { error: "Rota não encontrada." });
    }

    // ----- Páginas (MUNDO APP e ADM, mesmo app) -----
    if (p === "/" || p === "/adm" || p === "/index.html") {
      let html = indexHtml();
      const origin = publicOrigin(req);
      html = html.replaceAll("__ORIGIN__", origin);
      return send(res, 200, html, "text/html; charset=utf-8");
    }
    return send(res, 404, "Página não encontrada.");
  } catch (e) {
    console.error(e);
    return sendJson(res, 500, { error: "Erro no servidor. Tente de novo." });
  }
});

const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`${TITLE} ouvindo na porta ${port}`));
