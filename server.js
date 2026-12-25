// MUNDO APP — criado por Daniel.
// Loja web estilo Play Store morando no endereço próprio do Daniel.
// Catálogo inicial (seed) permanente no código. Com DATABASE_URL (Neon),
// contas/projetos/avaliações/reportes/ajustes/senha ADM (hash) e segredo de
// sessão ficam em Postgres permanente e sobrevivem a deploys/reinícios.
// Sem DATABASE_URL (uso local/testes), cai para data.json. Backup do ADM
// continua exportável/importável como proteção extra.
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
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data.json");
const DATABASE_URL = process.env.DATABASE_URL || "";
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
    ownerId: "admin",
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
    version: "1.0.0",
    publishedVersion: "1.0.0",
    everPublished: true,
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
    ownerId: "admin",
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
    version: "1.0.0",
    publishedVersion: "1.0.0",
    everPublished: true,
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
    users: [], // contas de desenvolvedores (senha e código só como hash)
    ratings: {}, // legado etapa 1-5: itemId -> { deviceId: estrelas } (sem conta)
    reviews: [], // etapa 6: avaliações com conta (estrelas + comentário + moderação)
    itemStats: {}, // itemId -> { views, clicks, seen } (contagem real, etapa 2)
    statDaily: {}, // etapa 7: "AAAA-MM-DD" -> { views, clicks, items } (quebra diária do MESMO contador)
    statMonthly: {}, // etapa 7: "AAAA-MM" -> idem, dias antigos agregados (retenção)
    notifications: [], // central de notificações (etapa 10; inclui os avisos antigos do painel)
    announcements: [], // etapa 10: comunicados administrativos enviados pelo Daniel
    favorites: [], // etapa 9: biblioteca pessoal { id, userId, itemId, savedAt, snapshot }
    follows: [], // etapa 11: seguidores { id, followerId, devKey (userId ou "admin"), createdAt }
    communityPosts: [], // etapa 12: publicações da Comunidade (curtidas/comentários/denúncias dentro)
    adminProfile: null, // etapa 11: perfil público do Daniel (editável no ADM)
    reports: [],
    settings: { price7: "", price30: "", pixKey: "", vagas: 6 },
    admin: { passHash: null, salt: null, sessionVersion: 0 },
    secret: crypto.randomBytes(32).toString("hex"),
  };
}
function normalizeData(raw) {
  const base = defaultData();
  const out = Object.assign(base, raw && typeof raw === "object" ? raw : {});
  out.settings = Object.assign(defaultData().settings, (raw && raw.settings) || {});
  out.admin = Object.assign(defaultData().admin, (raw && raw.admin) || {});
  if (!Array.isArray(out.users)) out.users = [];
  if (!Array.isArray(out.items)) out.items = [];
  if (!Array.isArray(out.reports)) out.reports = [];
  if (!out.ratings || typeof out.ratings !== "object" || Array.isArray(out.ratings)) out.ratings = {};
  if (!Array.isArray(out.reviews)) out.reviews = [];
  if (!out.itemStats || typeof out.itemStats !== "object" || Array.isArray(out.itemStats)) out.itemStats = {};
  if (!out.statDaily || typeof out.statDaily !== "object" || Array.isArray(out.statDaily)) out.statDaily = {};
  if (!out.statMonthly || typeof out.statMonthly !== "object" || Array.isArray(out.statMonthly)) out.statMonthly = {};
  if (!Array.isArray(out.notifications)) out.notifications = [];
  out.notifications = out.notifications.filter((n) => n && typeof n === "object" && n.userId);
  if (!Array.isArray(out.announcements)) out.announcements = [];
  out.announcements = out.announcements.filter((a) => a && typeof a === "object" && a.id);
  if (!Array.isArray(out.favorites)) out.favorites = [];
  out.favorites = out.favorites.filter((f) => f && typeof f === "object" && f.userId && f.itemId);
  if (!Array.isArray(out.follows)) out.follows = [];
  out.follows = out.follows.filter((f) => f && typeof f === "object" && f.followerId && f.devKey);
  if (!out.adminProfile || typeof out.adminProfile !== "object" || Array.isArray(out.adminProfile))
    out.adminProfile = null;
  if (!Array.isArray(out.communityPosts)) out.communityPosts = [];
  out.communityPosts = out.communityPosts.filter((x) => x && typeof x === "object" && x.id && x.authorId);
  for (const post of out.communityPosts) {
    if (!Array.isArray(post.likes)) post.likes = [];
    if (!Array.isArray(post.comments)) post.comments = [];
    if (!Array.isArray(post.reports)) post.reports = [];
    for (const c of post.comments) if (!Array.isArray(c.reports)) c.reports = [];
  }
  if (!out.secret) out.secret = base.secret;
  return out;
}
let data = defaultData();
try { data = normalizeData(JSON.parse(fs.readFileSync(DATA_FILE, "utf8"))); }
catch (e) { /* primeiro uso local: começa do zero */ }

// Postgres permanente (Neon) quando DATABASE_URL existe. O estado inteiro
// (itens, usuários, avaliações, reportes, ajustes, admin e secret) fica em
// uma linha JSONB: mesmo formato do backup/data.json, sem duplicar o seed.
let dbPool = null;
let saveQueue = Promise.resolve();
// Prepara a DATABASE_URL sem re-serializar a URL: usuário, senha, host e
// banco ficam EXATAMENTE como vieram (sem decode/encode). Só removemos, de
// forma textual, os parâmetros de query do libpq (channel_binding/sslmode)
// que o driver pg não aceita; o SSL é configurado explicitamente no Pool.
function prepareDatabaseUrl(raw) {
  let s = String(raw || "").trim();
  if (s.length >= 2 && ((s[0] === '"' && s[s.length - 1] === '"') || (s[0] === "'" && s[s.length - 1] === "'")))
    s = s.slice(1, -1).trim();
  const q = s.indexOf("?");
  if (q === -1) return s;
  const hash = s.indexOf("#", q);
  const base = s.slice(0, q);
  const query = hash === -1 ? s.slice(q + 1) : s.slice(q + 1, hash);
  const fragment = hash === -1 ? "" : s.slice(hash);
  const kept = query.split("&").filter((p) => p && !/^(channel_binding|sslmode)=/i.test(p));
  return base + (kept.length ? "?" + kept.join("&") : "") + fragment;
}
async function initStorage() {
  if (!DATABASE_URL) return "data.json";
  const { Pool } = require("pg");
  const connectionString = prepareDatabaseUrl(DATABASE_URL);
  const localDb = /@(localhost|127\.0\.0\.1)(:|\/)/.test(connectionString) || /sslmode=disable/.test(DATABASE_URL);
  // Log seguro de diagnóstico: host/usuário/banco, nunca a senha nem a query.
  try {
    const u = new URL(connectionString);
    console.log(`Banco permanente: host=${u.hostname} usuario=${u.username} banco=${u.pathname.replace(/^\//, "")} ssl=${localDb ? "desligado" : "ligado"}`);
  } catch (e) {
    console.error("Banco permanente: DATABASE_URL não pôde ser interpretada como URL (valor não exibido).");
  }
  dbPool = new Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000,
    ssl: localDb ? false : { rejectUnauthorized: false },
  });
  // Neon Free acorda sob demanda: tenta algumas vezes antes de desistir.
  let lastErr = null;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      await dbPool.query(`CREATE TABLE IF NOT EXISTS mundo_app_state (
        id SMALLINT PRIMARY KEY CHECK (id = 1),
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`);
      lastErr = null;
      break;
    } catch (e) {
      lastErr = e;
      console.error(`Banco permanente, tentativa ${attempt}/5 falhou:`, e.code || "", e.message);
      if (attempt < 5) await new Promise((r) => setTimeout(r, attempt * 3000));
    }
  }
  if (lastErr) throw lastErr;
  const found = await dbPool.query("SELECT data FROM mundo_app_state WHERE id = 1");
  if (found.rows.length) {
    data = normalizeData(found.rows[0].data);
  } else {
    // Primeira vez no banco: migra o que houver no data.json atual (ou o
    // estado inicial) sem apagar nada; o seed continua só no código.
    await dbPool.query(
      "INSERT INTO mundo_app_state (id, data) VALUES (1, $1::jsonb) ON CONFLICT (id) DO NOTHING",
      [JSON.stringify(data)]
    );
    const migrated = await dbPool.query("SELECT data FROM mundo_app_state WHERE id = 1");
    if (migrated.rows.length) data = normalizeData(migrated.rows[0].data);
  }
  return "postgres";
}
function save() {
  const snapshot = JSON.stringify(data);
  const write = async () => {
    if (dbPool) {
      await dbPool.query(
        `INSERT INTO mundo_app_state (id, data, updated_at) VALUES (1, $1::jsonb, now())
         ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [snapshot]
      );
    } else {
      const tmp = DATA_FILE + ".tmp";
      fs.writeFileSync(tmp, JSON.stringify(JSON.parse(snapshot), null, 1));
      fs.renameSync(tmp, DATA_FILE);
    }
  };
  // Fila serial: uma escrita nunca atropela a outra; quem chama aguarda a
  // confirmação antes de responder (ex.: senha criada = senha gravada).
  saveQueue = saveQueue.then(write, write);
  return saveQueue;
}

function allItems() {
  const byId = new Map(SEED.map((i) => [i.id, { ...i }]));
  for (const it of data.items) {
    const merged = { ...(byId.get(it.id) || {}), ...it };
    if (!merged.ownerId) merged.ownerId = "admin";
    if (!merged.version) merged.version = "1.0.0";
    if (typeof merged.video !== "string") merged.video = "";
    if (!Array.isArray(merged.history)) merged.history = [];
    byId.set(it.id, merged);
  }
  return [...byId.values()];
}
function featuredActive(it, now) {
  if (it.status !== "approved" || it.paused) return false;
  if (it.sponsored) return it.featuredUntil && new Date(it.featuredUntil) > now;
  return !!it.featured;
}
// Etapa 6: avaliações e comentários. A média/total soma as avaliações
// antigas por aparelho (legado, sem comentário) com as avaliações com conta
// visíveis. Comentário ocultado/removido pela moderação sai da conta.
// Quando o usuário avalia logado no mesmo aparelho de uma avaliação antiga,
// a antiga daquele aparelho é substituída (sem dupla contagem); em outro
// aparelho não há como saber que era a mesma pessoa, então a antiga fica.
function visibleReviews(id) {
  return (data.reviews || []).filter((r) => r.itemId === id && r.status !== "hidden");
}
function ratingOf(id) {
  const legacy = Object.values(data.ratings[id] || {})
    .map(Number).filter((v) => v >= 1 && v <= 5);
  const vals = legacy.concat(visibleReviews(id).map((r) => r.stars));
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const v of vals) if (dist[v] != null) dist[v]++;
  if (!vals.length) return { avg: null, count: 0, dist, score: null };
  const avgRaw = vals.reduce((a, b) => a + b, 0) / vals.length;
  // Etapa 8: nota ponderada (bayesiana simples) para "Mais bem avaliados":
  // score = (soma das notas + 3,5 x 5) / (quantidade + 5). Uma única nota 5
  // não passa na frente de muitas notas altas; a média exibida continua real.
  const score = Math.round(((vals.reduce((a, b) => a + b, 0) + 3.5 * 5) / (vals.length + 5)) * 100) / 100;
  return { avg: Math.round(avgRaw * 10) / 10, count: vals.length, dist, score };
}
function publicReview(r, user) {
  return {
    id: r.id, itemId: r.itemId, name: r.userName || "Usuário do MUNDO APP",
    stars: r.stars, comment: r.comment || "",
    createdAt: r.createdAt, updatedAt: r.updatedAt || r.createdAt,
    edited: !!r.edited,
    mine: !!(user && r.userId === user.id),
    reportedByMe: !!(user && (r.reports || []).some((x) => x.userId === user.id)),
  };
}
// ---------- Etapa 10: Central de Notificações Inteligentes ----------
// Um único registro por acontecimento e por usuário, no mesmo banco. Os
// avisos antigos do painel do desenvolvedor (aprovação, recusa, pausa,
// destaque, Pix, moderação) são os mesmos registros, agora também na
// central do sino — sem cópia nem duplicação. O modelo já nasce pronto
// para push futuro: kind/type, destino (target) e payload estruturado,
// criados sempre por createNotification (ponto único). Para ligar push
// depois falta só: chaves VAPID no servidor, service worker com handler
// "push", guardar a assinatura de cada aparelho e enviar daqui — nenhum
// serviço externo foi contratado nesta etapa.
const NOTIF_KINDS = ["lancamentos", "favoritos", "categorias", "seguindo", "comunicados", "comunidade", "projeto"];
const NOTIF_KEEP_PER_USER = 200; // retenção: guarda as 200 mais recentes por usuário
function notifPrefsOf(user) {
  const saved = (user && user.notificationPreferences) || {};
  const prefs = {};
  for (const kind of NOTIF_KINDS) prefs[kind] = saved[kind] !== false;
  return prefs;
}
function unreadCountOf(userId) {
  return data.notifications.filter((n) => n.userId === userId && !n.read).length;
}
function createNotification(userId, opts) {
  const user = data.users.find((u) => u.id === userId);
  if (!user || user.blocked) return null;
  const kind = NOTIF_KINDS.includes(opts.kind) ? opts.kind : "projeto";
  if (!notifPrefsOf(user)[kind]) return null; // preferência desligada não gera
  const dedupeKey = opts.dedupeKey || "";
  if (dedupeKey && data.notifications.some((n) => n.userId === userId && n.dedupeKey === dedupeKey))
    return null; // mesmo acontecimento nunca duplica para o mesmo usuário
  const item = opts.item || null;
  const target = opts.target || (item ? { kind: "project", id: item.id } : { kind: "panel" });
  const notif = {
    id: "ntf-" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex"),
    userId, kind, type: opts.type || kind,
    title: opts.title || "", message: opts.message || "",
    itemId: item ? item.id : "", itemName: item ? item.name : "",
    target, dedupeKey,
    payload: { kind, type: opts.type || kind, title: opts.title || "",
      message: opts.message || "", target, itemId: item ? item.id : "" },
    read: false, createdAt: new Date().toISOString(),
  };
  data.notifications.push(notif);
  // Retenção por usuário: apaga as mais antigas dele acima do limite.
  const mine = data.notifications.filter((n) => n.userId === userId);
  if (mine.length > NOTIF_KEEP_PER_USER) {
    const drop = new Set(mine.slice(0, mine.length - NOTIF_KEEP_PER_USER).map((n) => n.id));
    data.notifications = data.notifications.filter((n) => !drop.has(n.id));
  }
  return notif;
}
function notifyUser(userId, item, type, title, message) {
  return createNotification(userId, { kind: "projeto", type, title, message, item });
}
// Novo lançamento (primeira publicação): um aviso por usuário, com o
// motivo mais específico — quem segue o desenvolvedor (etapa 11) recebe
// "seguindo"; senão, quem tem a categoria nos interesses recebe
// "categorias"; os demais, lançamento geral. Preferência desligada cai
// para o próximo motivo permitido. O dono não recebe (já tem aprovação).
function notifyLaunch(item) {
  let sent = 0;
  const dev = devInfoOf(item);
  const followerIds = new Set((data.follows || [])
    .filter((f) => f.devKey === (item.ownerId || "admin")).map((f) => f.followerId));
  for (const user of data.users) {
    if (user.id === item.ownerId || user.blocked) continue;
    const prefs = notifPrefsOf(user);
    const favCat = Array.isArray(user.favoriteCategories) &&
      user.favoriteCategories.includes(item.category);
    let kind = null, title = "", message = "";
    if (followerIds.has(user.id) && prefs.seguindo) {
      kind = "seguindo";
      title = `${dev.name} publicou um novo projeto 🎉`;
      message = `"${item.name}", de ${dev.name} — desenvolvedor que você segue — acabou de ser publicado na vitrine.`;
    } else if (favCat && prefs.categorias) {
      kind = "categorias";
      title = `Novidade em ${item.category} 🎉`;
      message = `"${item.name}", de ${item.creator}, acabou de chegar na categoria ${item.category}, uma das suas favoritas.`;
    } else if (prefs.lancamentos) {
      kind = "lancamentos";
      title = "Novo lançamento no MUNDO APP 🎉";
      message = `"${item.name}", de ${item.creator}, acabou de ser publicado na vitrine.`;
    }
    if (kind && createNotification(user.id, { kind, type: "lancamento", title, message, item,
      dedupeKey: `launch:${item.id}` })) sent++;
  }
  return sent;
}
// Projeto favoritado ganhou versão nova publicada: avisa quem salvou na
// biblioteca (menos o dono). Dedupe por projeto+versão.
function notifyFavoriteUpdate(item) {
  const userIds = [...new Set((data.favorites || [])
    .filter((f) => f.itemId === item.id).map((f) => f.userId))];
  let sent = 0;
  for (const userId of userIds) {
    if (userId === item.ownerId) continue;
    if (createNotification(userId, { kind: "favoritos", type: "favorito_atualizado",
      title: "Seu favorito foi atualizado ❤️",
      message: `"${item.name}" ganhou a versão ${item.version || "1.0.0"}. Toque para ver o que mudou.`,
      item, dedupeKey: `favupd:${item.id}:${item.version || "1.0.0"}` })) sent++;
  }
  return sent;
}
function announcementAudience(audience) {
  const ownerIds = new Set(allItems().map((i) => i.ownerId).filter((x) => x && x !== "admin"));
  return data.users.filter((u) => !u.blocked && notifPrefsOf(u).comunicados &&
    (audience !== "desenvolvedores" || ownerIds.has(u.id)));
}
function publicNotification(n) {
  // Registros antigos (antes da etapa 10) ganham kind/destino na leitura,
  // sem reescrever nem duplicar o registro guardado.
  return {
    id: n.id, kind: NOTIF_KINDS.includes(n.kind) ? n.kind : "projeto",
    type: n.type || "projeto", title: n.title || "", message: n.message || "",
    itemId: n.itemId || "", itemName: n.itemName || "",
    target: n.target || (n.itemId ? { kind: "project", id: n.itemId } : { kind: "panel" }),
    read: !!n.read, createdAt: n.createdAt,
  };
}
// Etapa 5: vídeo de apresentação opcional. Só aceitamos link https de
// YouTube, Vimeo ou arquivo .mp4 direto — nunca código embutido arbitrário.
// O embed é montado aqui, a partir do ID validado.
function videoEmbed(raw) {
  const v = String(raw || "").trim();
  if (!v) return "";
  let u;
  try { u = new URL(v); } catch (e) { return null; }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const ytId = (id) => /^[A-Za-z0-9_-]{6,20}$/.test(id || "") ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") return ytId(u.searchParams.get("v"));
    const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/);
    return m ? ytId(m[1]) : null;
  }
  if (host === "youtu.be") return ytId(u.pathname.replace(/^\//, "").split("/")[0]);
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = u.pathname.match(/^\/(?:video\/)?(\d{5,15})(?:\/|$)/);
    return m ? `https://player.vimeo.com/video/${m[1]}` : null;
  }
  if (/\.mp4$/i.test(u.pathname)) return v;
  return null;
}
const VIDEO_ERROR = "O link do vídeo precisa ser do YouTube, do Vimeo ou um arquivo .mp4 direto (https://). Deixe vazio se não tiver vídeo.";
function lastUpdateOf(it) {
  const dates = [it.updatedAt, it.createdAt,
    ...((it.history || []).map((h) => h && h.at))].filter(Boolean)
    .map((d) => new Date(d)).filter((d) => !Number.isNaN(d.getTime()));
  if (!dates.length) return null;
  return new Date(Math.max(...dates.map((d) => d.getTime()))).toISOString();
}
function publishedAtOf(it) {
  // Data real de publicação: última aprovação no histórico; sem histórico
  // (seed/projetos antigos), a data de cadastro. Nada é inventado.
  const approvals = (it.history || []).filter((h) => h && h.type === "aprovado" && h.at)
    .map((h) => new Date(h.at)).filter((d) => !Number.isNaN(d.getTime()));
  if (approvals.length) return new Date(Math.max(...approvals.map((d) => d.getTime()))).toISOString();
  if (it.decision && it.decision.type === "approved" && it.decision.at) return it.decision.at;
  return it.createdAt || null;
}
function recentStatsOf(id, now) {
  // Visualizações/cliques dos últimos 7 dias (quebra datada da etapa 7).
  let views = 0, clicks = 0;
  const today = spDateKey(now);
  for (let i = 0; i < 7; i++) {
    const bucket = (data.statDaily || {})[addDaysKey(today, -i)];
    const e = bucket && bucket.items ? bucket.items[id] : null;
    if (e) { views += e.views || 0; clicks += e.clicks || 0; }
  }
  return { views, clicks };
}
function publicItem(it, now) {
  const { contact, pixProof, ownerId, history, decision, everPublished, publishedVersion, ...pub } = it;
  const embed = videoEmbed(it.video);
  const publishedAt = publishedAtOf(it);
  const dev = devInfoOf(it);
  return { ...pub, version: it.version || "1.0.0", video: embed ? it.video : "",
    devSlug: dev.slug, devName: dev.name,
    videoEmbed: embed || "", lastUpdate: lastUpdateOf(it), publishedAt,
    isNew: !!publishedAt && (now - new Date(publishedAt)) >= 0 && (now - new Date(publishedAt)) <= 30 * 86400000,
    stats: statsOf(it.id), recent: recentStatsOf(it.id, now),
    featuredActive: featuredActive(it, now), rating: ratingOf(it.id),
    favorites: favoritesCountOf(it.id) };
}
function publicProject(id, now) {
  const it = allItems().find((i) => i.id === id && i.status === "approved" && !i.paused);
  return it ? publicItem(it, now) : null;
}
// Etapa 2: histórico por projeto, notificações do dono e estatísticas reais.
function statsOf(id) {
  const st = data.itemStats[id] || {};
  return { views: st.views || 0, clicks: st.clicks || 0 };
}
// Etapa 9: favoritos e Biblioteca Pessoal. Cada favorito pertence a uma
// conta e guarda um retrato mínimo do projeto (nome/capa/tipo) para a
// biblioteca mostrar "indisponível" — sem link nem acesso — se o projeto
// sair da vitrine (pausado, recusado, em correção ou excluído).
function favoritesCountOf(id) {
  return (data.favorites || []).filter((f) => f.itemId === id).length;
}
function favoriteIdsOf(userId) {
  return (data.favorites || []).filter((f) => f.userId === userId).map((f) => f.itemId);
}
function libraryEntries(user, now) {
  return (data.favorites || []).filter((f) => f.userId === user.id)
    .slice().sort((a, b) => String(b.savedAt || "").localeCompare(String(a.savedAt || "")))
    .map((f) => {
      const it = allItems().find((i) => i.id === f.itemId);
      const available = !!(it && it.status === "approved" && !it.paused);
      if (available)
        return { favoriteId: f.id, itemId: f.itemId, savedAt: f.savedAt, available: true, item: publicItem(it, now) };
      const snap = f.snapshot || {};
      return { favoriteId: f.id, itemId: f.itemId, savedAt: f.savedAt, available: false,
        item: { id: f.itemId, name: (it && it.name) || snap.name || "Projeto removido",
          cover: (it && it.cover) || snap.cover || "", type: (it && it.type) || snap.type || "jogo",
          creator: (it && it.creator) || snap.creator || "", category: (it && it.category) || snap.category || "" } };
    });
}

// ---------- Etapa 11: Perfil Público dos Desenvolvedores ----------
// Cada conta tem uma página pública /dev/<slug> (o Daniel, dono da loja,
// tem /dev/daniel, editável no ADM). O perfil mora na conta existente
// (user.profile) e no mesmo banco; seguidores ficam em data.follows,
// vinculados à conta. Conta sem projeto aprovado também tem perfil
// público, com estado honesto ("ainda sem projetos publicados") — assim
// o link já pode ser divulgado antes do primeiro lançamento. Conta
// bloqueada ou perfil ocultado pela moderação não abre publicamente.
// Nunca expõe e-mail, contato, Pix ou código de recuperação.
const ADMIN_SLUG = "daniel";
function slugifyName(name) {
  const s = String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40)
    .replace(/-+$/g, "");
  return s || "desenvolvedor";
}
function storedSlug(user) {
  const s = user && user.profile && user.profile.slug;
  return typeof s === "string" && /^[a-z0-9-]{2,50}$/.test(s) ? s : "";
}
// Slug estável e sem colisão: o gravado no perfil vale para sempre; contas
// antigas sem slug gravado recebem um determinístico (ordem de criação da
// conta), então o endereço não muda entre reinícios nem ao trocar o nome
// de exibição. "daniel" é reservado para o perfil do dono da loja.
function slugOf(user) {
  const stored = storedSlug(user);
  if (stored) return stored;
  const taken = new Set([ADMIN_SLUG]);
  for (const u of data.users) { const s = storedSlug(u); if (s) taken.add(s); }
  const ordered = data.users.slice().sort((a, b) =>
    String(a.createdAt || "").localeCompare(String(b.createdAt || "")) ||
    String(a.id).localeCompare(String(b.id)));
  let mine = "";
  for (const u of ordered) {
    if (storedSlug(u)) continue;
    const base = slugifyName(u.name);
    let slug = base, n = 2;
    while (taken.has(slug)) slug = `${base}-${n++}`;
    taken.add(slug);
    if (u.id === user.id) mine = slug;
  }
  return mine || slugifyName(user.name);
}
function uniqueSlugForNewUser(name) {
  const taken = new Set([ADMIN_SLUG]);
  for (const u of data.users) taken.add(slugOf(u));
  const base = slugifyName(name);
  let slug = base, n = 2;
  while (taken.has(slug)) slug = `${base}-${n++}`;
  return slug;
}
function profileOf(user) {
  const p = (user && user.profile) || {};
  return {
    slug: slugOf(user),
    displayName: p.displayName || user.name,
    photo: p.photo || "", logo: p.logo || "", banner: p.banner || "",
    bio: p.bio || "",
    links: Object.assign({ instagram: "", youtube: "", tiktok: "", x: "", site: "" },
      p.links && typeof p.links === "object" ? p.links : {}),
    hidden: !!p.hidden, updatedAt: p.updatedAt || null,
  };
}
function adminProfile() {
  const p = data.adminProfile || {};
  return {
    slug: ADMIN_SLUG,
    displayName: p.displayName || "Daniel",
    photo: p.photo || "", logo: p.logo || "", banner: p.banner || "",
    bio: p.bio || "",
    links: Object.assign({ instagram: "", youtube: "", tiktok: "", x: "", site: "" },
      p.links && typeof p.links === "object" ? p.links : {}),
    hidden: false, updatedAt: p.updatedAt || null,
  };
}
// Quem é o desenvolvedor dono de um projeto (para cards/página/notificação).
function devInfoOf(item) {
  if (!item || !item.ownerId || item.ownerId === "admin") {
    const p = adminProfile();
    return { key: "admin", slug: ADMIN_SLUG, name: p.displayName };
  }
  const owner = data.users.find((u) => u.id === item.ownerId);
  if (!owner) return { key: item.ownerId, slug: "", name: item.creator || "Desenvolvedor" };
  const p = profileOf(owner);
  return { key: owner.id, slug: p.slug, name: p.displayName };
}
function followersCountOf(devKey) {
  return (data.follows || []).filter((f) => f.devKey === devKey).length;
}
function isFollowing(userId, devKey) {
  return (data.follows || []).some((f) => f.followerId === userId && f.devKey === devKey);
}
// Resolve /dev/<slug>: devolve { key, user|null, profile } ou null.
function findDeveloperBySlug(slug) {
  const wanted = String(slug || "").trim().toLowerCase();
  if (!wanted) return null;
  if (wanted === ADMIN_SLUG) return { key: "admin", user: null, profile: adminProfile() };
  const user = data.users.find((u) => slugOf(u) === wanted);
  if (!user) return null;
  return { key: user.id, user, profile: profileOf(user) };
}
function publicProfilePayload(found, viewer, now, admin) {
  const { key, user, profile } = found;
  const projects = allItems()
    .filter((i) => (i.ownerId || "admin") === key && i.status === "approved" && !i.paused)
    .sort((a, b) => String(publishedAtOf(b) || "").localeCompare(String(publishedAtOf(a) || "")))
    .map((i) => publicItem(i, now));
  const isMe = !!(viewer && user && viewer.id === user.id);
  return {
    slug: profile.slug, name: profile.displayName,
    photo: profile.photo, logo: profile.logo, banner: profile.banner,
    bio: profile.bio, links: profile.links,
    isAdminProfile: key === "admin",
    hidden: !!profile.hidden,
    followers: followersCountOf(key),
    following: !!(viewer && isFollowing(viewer.id, key)),
    isMe, canEdit: isMe || !!(admin && key === "admin"),
    projectsCount: projects.length,
    totalViews: projects.reduce((a, i) => a + (i.stats ? i.stats.views : 0), 0),
    totalClicks: projects.reduce((a, i) => a + (i.stats ? i.stats.clicks : 0), 0),
    memberSince: user ? user.createdAt : null,
    projects,
  };
}
// Validação dos campos editáveis do perfil (mesma regra para dev e ADM).
// Imagens por URL https, como já é no app (sem upload novo). Redes sociais
// aceitam link completo do domínio certo ou @usuário, que vira link.
const SOCIAL_DOMAINS = {
  instagram: ["instagram.com"],
  youtube: ["youtube.com", "youtu.be"],
  tiktok: ["tiktok.com"],
  x: ["x.com", "twitter.com"],
};
const SOCIAL_LABELS = { instagram: "Instagram", youtube: "YouTube", tiktok: "TikTok", x: "X (Twitter)", site: "Site" };
function httpsUrlOrEmpty(v) {
  const s = clean(v, 500);
  if (!s) return "";
  try {
    const u = new URL(s);
    return u.protocol === "https:" && u.hostname.includes(".") ? s : null;
  } catch (e) { return null; }
}
function socialLink(kind, raw) {
  const v = clean(raw, 300);
  if (!v) return "";
  if (kind === "site") return httpsUrlOrEmpty(v);
  const handle = v.replace(/^@/, "");
  if (/^[A-Za-z0-9._-]{1,60}$/.test(handle) && !v.includes("/") && !v.includes(".")) {
    if (kind === "instagram") return `https://instagram.com/${handle}`;
    if (kind === "tiktok") return `https://www.tiktok.com/@${handle}`;
    if (kind === "x") return `https://x.com/${handle}`;
    if (kind === "youtube") return `https://www.youtube.com/@${handle}`;
  }
  const url = httpsUrlOrEmpty(v);
  if (!url) return null;
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  return SOCIAL_DOMAINS[kind].includes(host) ? url : null;
}
function profileFieldsFrom(b, fallbackName) {
  const displayName = clean(b.displayName, 60) || fallbackName;
  if (displayName.length < 2) return { error: "Escreva o nome de exibição do perfil (pelo menos 2 letras)." };
  const fields = { displayName, bio: clean(b.bio, 600), links: {} };
  for (const img of ["photo", "logo", "banner"]) {
    const v = httpsUrlOrEmpty(b[img]);
    if (v === null) {
      const label = img === "photo" ? "foto" : img === "logo" ? "logotipo" : "banner";
      return { error: `O link da ${label} precisa ser um endereço https:// válido, ou deixe vazio.` };
    }
    fields[img] = v;
  }
  const incoming = (b && b.links) || {};
  for (const kind of Object.keys(SOCIAL_LABELS)) {
    const v = socialLink(kind, incoming[kind]);
    if (v === null)
      return { error: kind === "site"
        ? "O link do site precisa ser um endereço https:// válido, ou deixe vazio."
        : `O link do ${SOCIAL_LABELS[kind]} precisa ser do ${SOCIAL_LABELS[kind]} (https://) ou só o @usuário. Deixe vazio se não tiver.` };
    fields.links[kind] = v;
  }
  return { fields };
}


// ---------- Etapa 12: Comunidade e Interação entre Usuários ----------
// Feed de publicações vinculado ao perfil público do autor, no mesmo banco
// e com a mesma conta. Comentários daqui são das publicações — não se
// misturam com os comentários de avaliação da etapa 6. Projeto vinculado
// só aparece se estiver aprovado/não pausado agora: projeto pendente,
// recusado, em correção, pausado ou excluído nunca é divulgado, e se sair
// do ar depois, a publicação perde o card/link do projeto. Usuário comum
// (sem projeto) pode publicar texto/imagem e compartilhar projeto aprovado
// de qualquer desenvolvedor; vincular como "meu projeto" só o próprio.
const COMMUNITY_REPORT_REASONS = ["Ofensivo ou xingamento", "Spam ou propaganda", "Informação falsa", "Conteúdo impróprio", "Outro motivo"];
function communityAuthor(authorId) {
  if (authorId === "admin") {
    const p = adminProfile();
    return { key: "admin", name: p.displayName, slug: ADMIN_SLUG, photo: p.photo, logo: p.logo, hidden: false, blocked: false };
  }
  const user = data.users.find((u) => u.id === authorId);
  if (!user) return null;
  const p = profileOf(user);
  return { key: user.id, name: p.displayName, slug: p.slug, photo: p.photo, logo: p.logo,
    hidden: !!p.hidden, blocked: !!user.blocked };
}
function communityProjectCard(post, now) {
  if (!post.projectId) return null;
  const item = publicProject(post.projectId, now);
  return item || null; // fora do ar: sem card, sem link, sem nome divulgado
}
function visibleCommunityComments(post) {
  return (post.comments || []).filter((c) => c.status !== "hidden");
}
function communityCommentPayload(post, c, viewerKey, admin) {
  const author = communityAuthor(c.authorId) || { name: "Usuário do MUNDO APP", slug: "", photo: "", logo: "" };
  const mine = !!viewerKey && c.authorId === viewerKey;
  return {
    id: c.id, parentId: c.parentId || "", text: c.text,
    author: { name: author.name, slug: author.slug, photo: author.photo, logo: author.logo },
    createdAt: c.createdAt, updatedAt: c.updatedAt || c.createdAt, edited: !!c.edited,
    status: c.status || "visible", mine,
    reportedByMe: !!viewerKey && (c.reports || []).some((x) => x.userId === viewerKey),
    replies: [],
  };
}
function communityCommentsTree(post, viewerKey, admin) {
  const all = (post.comments || []).slice()
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const byId = new Map();
  const roots = [];
  for (const c of all) {
    const hidden = c.status === "hidden";
    const canSee = !hidden || admin || (!!viewerKey && c.authorId === viewerKey);
    if (!canSee) continue;
    const payload = communityCommentPayload(post, c, viewerKey, admin);
    byId.set(c.id, payload);
    if (c.parentId && byId.has(c.parentId)) byId.get(c.parentId).replies.push(payload);
    else if (!c.parentId) roots.push(payload);
    // Resposta cujo pai está oculto para este visitante não aparece órfã.
  }
  return roots;
}
function publicCommunityPost(post, viewerKey, now, admin, withComments) {
  const author = communityAuthor(post.authorId) || { name: "Usuário do MUNDO APP", slug: "", photo: "", logo: "" };
  const project = communityProjectCard(post, now);
  const out = {
    id: post.id, text: post.text || "", image: post.image || "",
    author: { name: author.name, slug: author.slug, photo: author.photo, logo: author.logo },
    project, projectKind: project ? (post.projectKind || "share") : "",
    projectUnavailable: !!post.projectId && !project,
    likes: (post.likes || []).length,
    likedByMe: !!viewerKey && (post.likes || []).includes(viewerKey),
    commentsCount: visibleCommunityComments(post).length,
    createdAt: post.createdAt, updatedAt: post.updatedAt || post.createdAt, edited: !!post.edited,
    status: post.status || "visible",
    mine: !!viewerKey && post.authorId === viewerKey,
    reportedByMe: !!viewerKey && (post.reports || []).some((x) => x.userId === viewerKey),
  };
  if (withComments) out.comments = communityCommentsTree(post, viewerKey, admin);
  return out;
}
function communityPostVisible(post, viewerKey, admin) {
  if (!post) return false;
  if (admin || (!!viewerKey && post.authorId === viewerKey)) return true;
  if (post.status === "hidden") return false;
  const author = communityAuthor(post.authorId);
  return !!author && !author.blocked && !author.hidden;
}
function communityTextError(text, max, maxLinks) {
  if (text.length > max) return `O texto pode ter no máximo ${max} caracteres.`;
  const links = text.match(/https?:\/\/[^\s]+/gi) || [];
  if (links.some((l) => /^http:\/\//i.test(l)))
    return "Links no texto precisam começar com https:// (endereço seguro).";
  if (links.length > maxLinks)
    return `Você pode colocar no máximo ${maxLinks} link(s) no texto, para evitar spam.`;
  return null;
}
function communityFields(b, authorKey, editingId) {
  const text = clean(b.text, 1000);
  if (typeof b.text === "string" && b.text.trim().length > 1000)
    return { error: "A publicação pode ter no máximo 1000 caracteres." };
  const textErr = communityTextError(text, 1000, 2);
  if (textErr) return { error: textErr };
  const image = httpsUrlOrEmpty(b.image);
  if (image === null) return { error: "O link da imagem precisa ser um endereço https:// válido, ou deixe vazio." };
  let projectId = clean(b.projectId, 120);
  let projectKind = b.projectKind === "own" ? "own" : b.projectKind === "share" ? "share" : "";
  if (projectId) {
    const item = allItems().find((i) => i.id === projectId);
    if (!item || item.status !== "approved" || item.paused)
      return { error: "Só dá para vincular ou compartilhar projeto aprovado e publicado na vitrine. Projeto aguardando aprovação não pode ser divulgado." };
    if (!projectKind) projectKind = (item.ownerId || "admin") === authorKey ? "own" : "share";
    if (projectKind === "own" && (item.ownerId || "admin") !== authorKey)
      return { error: "Você só pode vincular como seu um projeto seu. Para divulgar projeto de outro desenvolvedor, use Compartilhar." };
  } else projectKind = "";
  if (!text && !image && !projectId)
    return { error: "Escreva alguma coisa, adicione uma imagem ou compartilhe um projeto aprovado." };
  // Texto idêntico repetido em 24h é spam, mesmo trocando a imagem.
  if (text) {
    const norm = text.toLowerCase().replace(/\s+/g, " ");
    const repeated = (data.communityPosts || []).some((x) => x.authorId === authorKey &&
      x.id !== editingId && String(x.text || "").toLowerCase().replace(/\s+/g, " ") === norm &&
      Date.now() - new Date(x.createdAt).getTime() < 24 * 60 * 60 * 1000);
    if (repeated) return { error: "Você já publicou esse mesmo texto nas últimas 24 horas. Escreva uma novidade diferente." };
  }
  return { fields: { text, image, projectId, projectKind } };
}
function notifyCommunity(userId, type, title, message, post, dedupeKey) {
  if (!userId || userId === "admin") return null;
  return createNotification(userId, { kind: "comunidade", type, title, message,
    target: { kind: "community", id: post.id }, dedupeKey });
}
function notifyCommunityFollowers(post, author) {
  const followerIds = [...new Set((data.follows || [])
    .filter((f) => f.devKey === post.authorId).map((f) => f.followerId))];
  let sent = 0;
  for (const userId of followerIds) {
    if (userId === post.authorId) continue;
    if (notifyCommunity(userId, "comunidade_seguindo",
      `${author.name} publicou na Comunidade 💬`,
      String(post.text || "Nova publicação na Comunidade do MUNDO APP.").slice(0, 180),
      post, `compost:${post.id}`)) sent++;
  }
  return sent;
}
function communityModerationDetail(now) {
  const itemNameOf = (id) => { const i = allItems().find((x) => x.id === id); return i ? i.name : ""; };
  const posts = (data.communityPosts || []).map((post) => {
    const author = communityAuthor(post.authorId);
    const authorUser = data.users.find((u) => u.id === post.authorId);
    return {
      ...publicCommunityPost(post, "admin", now, true, false),
      authorEmail: authorUser ? authorUser.email : "",
      authorBlocked: !!(author && author.blocked),
      projectName: post.projectId ? itemNameOf(post.projectId) : "",
      reports: (post.reports || []).map((x) => ({ userName: x.userName || "", reason: x.reason, createdAt: x.createdAt })),
      moderation: post.moderation || null,
      comments: (post.comments || []).map((c) => {
        const ca = communityAuthor(c.authorId);
        const cu = data.users.find((u) => u.id === c.authorId);
        return {
          id: c.id, postId: post.id, parentId: c.parentId || "", text: c.text,
          authorName: ca ? ca.name : "Usuário", authorEmail: cu ? cu.email : "",
          status: c.status || "visible", edited: !!c.edited,
          createdAt: c.createdAt, updatedAt: c.updatedAt || c.createdAt,
          reports: (c.reports || []).map((x) => ({ userName: x.userName || "", reason: x.reason, createdAt: x.createdAt })),
          moderation: c.moderation || null,
        };
      }),
    };
  }).sort((a, b) =>
    ((b.reports.length + b.comments.reduce((x, c) => x + c.reports.length, 0)) -
     (a.reports.length + a.comments.reduce((x, c) => x + c.reports.length, 0))) ||
    String(b.createdAt).localeCompare(String(a.createdAt)));
  return posts;
}

// ---------- Etapa 7: estatísticas e inteligência de desempenho (ADM) ----------
// Os totais continuam sendo os contadores existentes (itemStats). A quebra
// por dia/mês (statDaily/statMonthly) é só o detalhamento datado do mesmo
// evento contado — nunca um segundo contador somado ao total. Como os
// contadores antigos não guardavam data, a série de visualizações/cliques
// começa quando esta etapa entra no ar; passado não é inventado. Usuários,
// projetos e avaliações com conta usam as datas reais já gravadas.
const STAT_DAILY_KEEP_DAYS = 400; // depois disso o dia vira agregado mensal
const STAT_MONTHLY_KEEP = 60; // gráficos guardam até 5 anos de meses
function spDateKey(date) {
  // Data no fuso do Daniel (America/Sao_Paulo), formato AAAA-MM-DD.
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo",
    year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const get = (t) => parts.find((x) => x.type === t).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
function addDaysKey(key, days) {
  const d = new Date(key + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
function statBucket(store, key) {
  if (!store[key] || typeof store[key] !== "object") store[key] = { views: 0, clicks: 0, items: {} };
  if (!store[key].items || typeof store[key].items !== "object") store[key].items = {};
  return store[key];
}
function recordStatEvent(item, kind, now) {
  const day = spDateKey(now);
  const bucket = statBucket(data.statDaily, day);
  bucket[kind] = (bucket[kind] || 0) + 1;
  const entry = bucket.items[item.id] || (bucket.items[item.id] = { views: 0, clicks: 0, type: item.type });
  entry[kind] = (entry[kind] || 0) + 1;
  entry.type = item.type;
  pruneStatEvents(now);
}
function pruneStatEvents(now) {
  const limit = addDaysKey(spDateKey(now), -STAT_DAILY_KEEP_DAYS);
  for (const day of Object.keys(data.statDaily || {})) {
    if (day >= limit) continue;
    const src = data.statDaily[day];
    const dst = statBucket(data.statMonthly, day.slice(0, 7));
    dst.views = (dst.views || 0) + (src.views || 0);
    dst.clicks = (dst.clicks || 0) + (src.clicks || 0);
    for (const [id, e] of Object.entries(src.items || {})) {
      const t = dst.items[id] || (dst.items[id] = { views: 0, clicks: 0, type: e.type });
      t.views = (t.views || 0) + (e.views || 0);
      t.clicks = (t.clicks || 0) + (e.clicks || 0);
      if (e.type) t.type = e.type;
    }
    delete data.statDaily[day];
  }
  const months = Object.keys(data.statMonthly || {}).sort();
  while (months.length > STAT_MONTHLY_KEEP) delete data.statMonthly[months.shift()];
}
function dropItemStatEvents(id) {
  for (const store of [data.statDaily, data.statMonthly])
    for (const bucket of Object.values(store || {}))
      if (bucket && bucket.items) delete bucket.items[id];
}
function buildStatistics(periodRaw, granularityRaw, now) {
  pruneStatEvents(now);
  const period = ["7", "30", "90", "all"].includes(periodRaw) ? periodRaw : "30";
  const granularity = ["day", "week", "month"].includes(granularityRaw) ? granularityRaw : "day";
  const today = spDateKey(now);
  const startDay = period === "all" ? null : addDaysKey(today, -(Number(period) - 1));
  const inPeriodDay = (day) => !startDay || day >= startDay;
  const items = allItems();
  const byId = new Map(items.map((i) => [i.id, i]));
  const published = items.filter((i) => i.status === "approved" && !i.paused);
  const ownerIds = new Set(items.map((i) => i.ownerId).filter((x) => x && x !== "admin"));
  const legacyRatings = Object.values(data.ratings || {})
    .reduce((a, byDevice) => a + Object.keys(byDevice || {}).length, 0);
  const visibleReviews = (data.reviews || []).filter((r) => r.status !== "hidden");
  const totals = {
    usuarios: data.users.length,
    desenvolvedores: data.users.filter((u) => ownerIds.has(u.id)).length,
    projetosPublicados: published.length,
    pendentes: items.filter((i) => i.status === "pending").length,
    emCorrecao: items.filter((i) => i.status === "changes_requested").length,
    recusados: items.filter((i) => i.status === "rejected").length,
    pausados: items.filter((i) => i.status === "approved" && i.paused).length,
    visualizacoes: items.reduce((a, i) => a + statsOf(i.id).views, 0),
    cliques: items.reduce((a, i) => a + statsOf(i.id).clicks, 0),
    avaliacoes: legacyRatings + visibleReviews.length,
    favoritos: (data.favorites || []).length,
  };
  // Quebra datada dentro do período (visualizações/cliques).
  const perItem = {};
  let periodViews = 0, periodClicks = 0;
  const addBucket = (bucket) => {
    periodViews += bucket.views || 0;
    periodClicks += bucket.clicks || 0;
    for (const [id, e] of Object.entries(bucket.items || {})) {
      const t = perItem[id] || (perItem[id] = { views: 0, clicks: 0 });
      t.views += e.views || 0; t.clicks += e.clicks || 0;
    }
  };
  for (const [day, bucket] of Object.entries(data.statDaily || {}))
    if (inPeriodDay(day)) addBucket(bucket);
  if (period === "all")
    for (const bucket of Object.values(data.statMonthly || {})) addBucket(bucket);
  const dateInPeriod = (iso) => {
    if (!iso) return false;
    if (!startDay) return true;
    const d = new Date(iso);
    return !Number.isNaN(d.getTime()) && spDateKey(d) >= startDay;
  };
  const periodTotals = {
    novosUsuarios: data.users.filter((u) => dateInPeriod(u.createdAt)).length,
    novosProjetos: items.filter((i) => dateInPeriod(i.createdAt)).length,
    visualizacoes: period === "all" ? totals.visualizacoes : periodViews,
    cliques: period === "all" ? totals.cliques : periodClicks,
    avaliacoes: visibleReviews.filter((r) => dateInPeriod(r.createdAt)).length
      + (period === "all" ? legacyRatings : 0),
    favoritos: (data.favorites || []).filter((f) => dateInPeriod(f.savedAt)).length,
  };
  // Rankings reais (só quem tem número > 0; nota sem avaliação não entra).
  const rankBase = (id, value, extra) => {
    const it = byId.get(id);
    return it ? { id, name: it.name, cover: it.cover, type: it.type, status: it.status,
      paused: !!it.paused, value, ...(extra || {}) } : null;
  };
  const counterOf = (id, kind) => period === "all"
    ? statsOf(id)[kind] : ((perItem[id] || {})[kind] || 0);
  const ranking = (kind) => items
    .map((i) => rankBase(i.id, counterOf(i.id, kind)))
    .filter((x) => x && x.value > 0)
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name))
    .slice(0, 10);
  const ratingAgg = {};
  const addRating = (id, stars) => {
    const t = ratingAgg[id] || (ratingAgg[id] = { sum: 0, count: 0 });
    t.sum += stars; t.count++;
  };
  for (const r of visibleReviews) if (dateInPeriod(r.createdAt)) addRating(r.itemId, r.stars);
  if (period === "all")
    for (const [id, byDevice] of Object.entries(data.ratings || {}))
      for (const stars of Object.values(byDevice || {})) addRating(id, Number(stars));
  const rankingAvaliacoes = Object.entries(ratingAgg)
    .map(([id, t]) => rankBase(id, Math.round((t.sum / t.count) * 10) / 10, { count: t.count }))
    .filter(Boolean)
    .sort((a, b) => b.value - a.value || b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 10);
  const favAgg = {};
  for (const f of data.favorites || [])
    if (dateInPeriod(f.savedAt)) favAgg[f.itemId] = (favAgg[f.itemId] || 0) + 1;
  const rankingFavoritos = Object.entries(favAgg)
    .map(([id, v]) => rankBase(id, v)).filter(Boolean)
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name)).slice(0, 10);
  // Série de crescimento por dia/semana/mês.
  const bucketKeyOfDay = (day) => {
    if (granularity === "month") return day.slice(0, 7);
    if (granularity === "week") {
      const d = new Date(day + "T12:00:00Z");
      const dow = (d.getUTCDay() + 6) % 7; // segunda = 0
      return addDaysKey(day, -dow);
    }
    return day;
  };
  let seriesStart = startDay;
  if (!seriesStart) {
    const dates = [
      ...data.users.map((u) => u.createdAt), ...items.map((i) => i.createdAt),
      ...visibleReviews.map((r) => r.createdAt),
      ...(data.favorites || []).map((f) => f.savedAt),
      ...Object.keys(data.statDaily || {}).map((d) => d + "T12:00:00Z"),
      ...Object.keys(data.statMonthly || {}).map((m) => m + "-01T12:00:00Z"),
    ].filter(Boolean).map((d) => new Date(d)).filter((d) => !Number.isNaN(d.getTime()));
    seriesStart = dates.length ? spDateKey(new Date(Math.min(...dates.map((d) => d.getTime())))) : today;
    // Teto de barras para o gráfico continuar legível no celular.
    const capDays = granularity === "day" ? 400 : granularity === "week" ? 728 : 1825;
    const capStart = addDaysKey(today, -capDays);
    if (seriesStart < capStart) seriesStart = capStart;
  }
  const buckets = new Map();
  const ensureBucket = (key) => {
    if (!buckets.has(key)) buckets.set(key, { key, usuarios: 0, projetos: 0, visualizacoes: 0, cliques: 0, avaliacoes: 0, favoritos: 0 });
    return buckets.get(key);
  };
  if (granularity === "month") {
    let cur = seriesStart.slice(0, 7);
    const last = today.slice(0, 7);
    while (cur <= last) {
      ensureBucket(cur);
      const [y, m] = cur.split("-").map(Number);
      cur = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
    }
  } else {
    const step = granularity === "week" ? 7 : 1;
    for (let day = bucketKeyOfDay(seriesStart); day <= today; day = addDaysKey(day, step))
      ensureBucket(day);
  }
  const bump = (iso, field, amount) => {
    if (!iso) return;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return;
    const day = spDateKey(d);
    if (day < seriesStart || day > today) return;
    const bucket = buckets.get(bucketKeyOfDay(day));
    if (bucket) bucket[field] += amount || 1;
  };
  for (const u of data.users) bump(u.createdAt, "usuarios");
  for (const i of items) bump(i.createdAt, "projetos");
  for (const r of visibleReviews) bump(r.createdAt, "avaliacoes");
  for (const f of data.favorites || []) bump(f.savedAt, "favoritos");
  for (const [day, bucket] of Object.entries(data.statDaily || {})) {
    if (day < seriesStart || day > today) continue;
    const target = buckets.get(bucketKeyOfDay(day));
    if (target) { target.visualizacoes += bucket.views || 0; target.cliques += bucket.clicks || 0; }
  }
  if (granularity === "month")
    for (const [month, bucket] of Object.entries(data.statMonthly || {})) {
      const target = buckets.get(month);
      if (target) { target.visualizacoes += bucket.views || 0; target.cliques += bucket.clicks || 0; }
    }
  // Comparação jogos x aplicativos (projetos publicados na vitrine).
  const compare = ["jogo", "app"].map((type) => {
    const list = published.filter((i) => i.type === type);
    const views = list.reduce((a, i) => a + statsOf(i.id).views, 0);
    const clicks = list.reduce((a, i) => a + statsOf(i.id).clicks, 0);
    let sum = 0, count = 0;
    for (const i of list) {
      const r = ratingOf(i.id);
      if (r.count) { sum += r.avg * r.count; count += r.count; }
    }
    return { type, projetos: list.length, visualizacoes: views, cliques: clicks,
      favoritos: list.reduce((a, i) => a + favoritesCountOf(i.id), 0),
      conversao: views ? Math.round((clicks / views) * 1000) / 10 : null,
      notaMedia: count ? Math.round((sum / count) * 10) / 10 : null, avaliacoes: count };
  });
  const dailyDays = Object.keys(data.statDaily || {}).sort();
  const monthlyKeys = Object.keys(data.statMonthly || {}).sort();
  const seriesSince = monthlyKeys.length ? monthlyKeys[0] + "-01"
    : dailyDays.length ? dailyDays[0] : null;
  return {
    period, granularity, generatedAt: now.toISOString(), today,
    totals, periodTotals,
    rankings: { visualizacoes: ranking("views"), cliques: ranking("clicks"), avaliacoes: rankingAvaliacoes, favoritos: rankingFavoritos },
    series: [...buckets.values()],
    compare, seriesSince,
    legacyRatings,
  };
}
function addHistory(item, type, label, by, reason) {
  if (!Array.isArray(item.history)) item.history = [];
  const entry = { type, label, by: by || "", at: new Date().toISOString() };
  if (reason) entry.reason = reason;
  item.history.push(entry);
  if (item.history.length > 100) item.history = item.history.slice(-100);
}
function notifyOwner(item, type, title, message) {
  if (!item.ownerId || item.ownerId === "admin") return null;
  return createNotification(item.ownerId, { kind: "projeto", type, title, message, item,
    target: { kind: "panel" } });
}

// ---------- Autenticação (ADM e desenvolvedores, sessões separadas) ----------
function hashPass(pass, salt) {
  return crypto.scryptSync(pass, salt, 64).toString("hex");
}
function safeEqual(a, b) {
  const ba = Buffer.from(String(a || "")), bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}
function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", data.secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}
function readToken(raw) {
  if (!raw) return null;
  const [body, sig] = decodeURIComponent(raw).split(".");
  if (!body || !sig) return null;
  const expect = crypto.createHmac("sha256", data.secret).update(body).digest("base64url");
  if (!safeEqual(sig, expect)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    return payload.exp > Date.now() ? payload : null;
  } catch (e) { return null; }
}
function cookieValue(req, name) {
  const m = (req.headers.cookie || "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? m[1] : null;
}
function sessionToken() {
  return signToken({ scope: "admin", sv: data.admin.sessionVersion || 0, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 });
}
function isAdmin(req) {
  const payload = readToken(cookieValue(req, "portal_adm"));
  return !!payload && payload.scope === "admin" && (payload.sv || 0) === (data.admin.sessionVersion || 0);
}
function setAdminCookie(req, res) {
  res.setHeader("Set-Cookie",
    `portal_adm=${encodeURIComponent(sessionToken())}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""}`);
}
// Contas de desenvolvedor: papel fixo criado no servidor, nunca vindo do cliente.
const normEmail = (v) => String(v == null ? "" : v).trim().toLowerCase().slice(0, 120);
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || "");
function publicUser(u) {
  return u ? { id: u.id, name: u.name, email: u.email, role: "developer", createdAt: u.createdAt,
    profileSlug: slugOf(u), profileName: profileOf(u).displayName,
    favoriteCategories: Array.isArray(u.favoriteCategories) ? u.favoriteCategories : [],
    favoriteIds: favoriteIdsOf(u.id),
    notificationPreferences: notifPrefsOf(u),
    unreadNotifications: unreadCountOf(u.id) } : null;
}
function devSessionToken(user) {
  return signToken({ scope: "developer", uid: user.id, sv: user.sessionVersion || 0, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 });
}
function currentDeveloper(req) {
  const payload = readToken(cookieValue(req, "mundo_dev"));
  if (!payload || payload.scope !== "developer") return null;
  const user = data.users.find((u) => u.id === payload.uid);
  if (!user || user.blocked || (user.sessionVersion || 0) !== (payload.sv || 0)) return null;
  return user;
}
function newRecoveryCode(user) {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const pick = () => Array.from(crypto.randomBytes(4)).map((b) => alphabet[b % alphabet.length]).join("");
  const code = `MA-${pick()}-${pick()}-${pick()}`;
  user.recoverySalt = crypto.randomBytes(16).toString("hex");
  user.recoveryHash = hashPass(code, user.recoverySalt);
  return code;
}
function setDevCookie(req, res, user) {
  res.setHeader("Set-Cookie",
    `mundo_dev=${encodeURIComponent(devSessionToken(user))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}${req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""}`);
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
    id: adm ? "/adm" : "/",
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

function catalogVersion(now) {
  const items = allItems().filter((i) => i.status === "approved" && !i.paused)
    .map((i) => publicItem(i, now));
  return crypto.createHash("sha1").update(JSON.stringify({
    items, settings: data.settings })).digest("hex").slice(0, 16);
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
    if (p === "/api/catalog/version" && req.method === "GET") {
      // Etapa 8: versão leve do catálogo para a vitrine perceber projeto novo
      // aprovado sem baixar o catálogo inteiro a cada poucos segundos.
      return sendJson(res, 200, { version: catalogVersion(now) });
    }
    if (p === "/api/catalog" && req.method === "GET") {
      const items = allItems()
        .filter((i) => i.status === "approved" && !i.paused)
        .map((i) => publicItem(i, now));
      const ocupadas = items.filter((i) => i.featuredActive).length;
      return sendJson(res, 200, {
        version: catalogVersion(now),
        items,
        categories: CATEGORIES,
        settings: {
          price7: data.settings.price7, price30: data.settings.price30,
          pixKey: data.settings.pixKey, vagas: data.settings.vagas,
        },
        radar: { vagas: data.settings.vagas, ocupadas, livres: Math.max(0, data.settings.vagas - ocupadas) },
      });
    }


    // Página individual pública (etapa 5): só projeto aprovado e não pausado.
    if (p.startsWith("/api/project/") && req.method === "GET" && !p.endsWith("/reviews")) {
      const id = decodeURIComponent(p.slice("/api/project/".length));
      const item = publicProject(id, now);
      if (!item) return sendJson(res, 404, { error: "Projeto não disponível." });
      return sendJson(res, 200, { item });
    }

    // Avaliações e comentários (etapa 6): leitura pública só de projeto
    // aprovado/não pausado; comentários ocultados não aparecem para ninguém
    // além do autor (aviso) e do ADM (moderação).
    if (p.startsWith("/api/project/") && p.endsWith("/reviews") && req.method === "GET") {
      const id = decodeURIComponent(p.slice("/api/project/".length, -"/reviews".length));
      const item = allItems().find((i) => i.id === id && i.status === "approved" && !i.paused);
      if (!item) return sendJson(res, 404, { error: "Projeto não disponível." });
      const user = currentDeveloper(req);
      const all = visibleReviews(id).slice()
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const offset = Math.max(0, Math.round(Number(url.searchParams.get("offset")) || 0));
      const limit = Math.min(50, Math.max(1, Math.round(Number(url.searchParams.get("limit")) || 10)));
      const mine = user ? (data.reviews || []).find((r) => r.itemId === id && r.userId === user.id) : null;
      const admin = isAdmin(req);
      const isOwner = !!(user && item.ownerId === user.id);
      return sendJson(res, 200, {
        rating: ratingOf(id),
        commentsTotal: all.filter((r) => r.comment).length,
        reviews: all.slice(offset, offset + limit).map((r) => publicReview(r, user)),
        total: all.length, offset, limit,
        hasMore: offset + limit < all.length,
        myReview: mine ? { ...publicReview(mine, user), status: mine.status || "visible" } : null,
        canReview: !!(user && !isOwner && !admin),
        reviewBlock: !user ? "login" : admin ? "admin" : isOwner ? "owner" : "",
      });
    }

    // ----- Contas de desenvolvedor -----
    const authLimited = (req, email) => {
      const key = "dev:" + (req.socket.remoteAddress || "?") + ":" + email;
      const tries = (loginTries.get(key) || []).filter((t) => Date.now() - t < 10 * 60 * 1000);
      loginTries.set(key, tries);
      return { key, tries, blocked: tries.length >= 10 };
    };
    if (p === "/api/auth/me" && req.method === "GET") {
      return sendJson(res, 200, { user: publicUser(currentDeveloper(req)) });
    }
    if (p === "/api/auth/favorite-categories" && req.method === "POST") {
      // Etapa 8: categorias favoritas salvas na conta existente (o aparelho
      // guarda também no localStorage para visitante sem login).
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para salvar suas categorias favoritas na conta." });
      const b = await readBody(req);
      const cats = Array.isArray(b.categories)
        ? [...new Set(b.categories.filter((c) => CATEGORIES.includes(c)))].slice(0, 8) : [];
      user.favoriteCategories = cats;
      await save();
      return sendJson(res, 200, { ok: true, favoriteCategories: cats });
    }
    // Etapa 10: Central de Notificações. Cada usuário só lê/marca/exclui as
    // próprias; preferências ficam salvas na conta existente.
    if (p === "/api/notifications" && req.method === "GET") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para ver suas notificações." });
      const mine = data.notifications.filter((n) => n.userId === user.id)
        .slice().reverse().slice(0, 100).map(publicNotification);
      return sendJson(res, 200, { notifications: mine,
        unread: unreadCountOf(user.id), preferences: notifPrefsOf(user) });
    }
    if ((p === "/api/notifications/read" || p === "/api/dev/notifications/read") && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para ver suas notificações." });
      const b = await readBody(req);
      let changed = 0;
      for (const n of data.notifications) {
        if (n.userId !== user.id || n.read) continue;
        if (b.all === true || n.id === b.id) { n.read = true; changed++; }
      }
      if (changed) await save();
      return sendJson(res, 200, { ok: true, changed, unread: unreadCountOf(user.id) });
    }
    if (p === "/api/notifications/delete" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para ver suas notificações." });
      const b = await readBody(req);
      const idx = data.notifications.findIndex((n) => n.id === b.id && n.userId === user.id);
      if (idx < 0) return sendJson(res, 404, { error: "Notificação não encontrada." });
      data.notifications.splice(idx, 1);
      await save();
      return sendJson(res, 200, { ok: true, unread: unreadCountOf(user.id) });
    }
    if (p === "/api/notifications/preferences" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para ajustar suas notificações." });
      const b = await readBody(req);
      const incoming = (b && b.preferences) || {};
      const prefs = notifPrefsOf(user);
      for (const kind of NOTIF_KINDS)
        if (typeof incoming[kind] === "boolean") prefs[kind] = incoming[kind];
      user.notificationPreferences = prefs;
      await save();
      return sendJson(res, 200, { ok: true, preferences: prefs });
    }
    // Etapa 9: Biblioteca Pessoal do usuário autenticado. Cada um só vê e
    // altera a própria; favoritar exige projeto aprovado e não pausado.
    if (p === "/api/library" && req.method === "GET") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para ver sua biblioteca." });
      const entries = libraryEntries(user, now);
      return sendJson(res, 200, { entries, favoriteIds: entries.map((e) => e.itemId),
        counts: { total: entries.length,
          jogos: entries.filter((e) => e.item.type !== "app").length,
          apps: entries.filter((e) => e.item.type === "app").length } });
    }
    if (p === "/api/favorite" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Crie sua conta gratuita ou faça login para salvar favoritos." });
      const b = await readBody(req);
      const id = clean(b.id, 120);
      const want = b.saved === true;
      const existing = (data.favorites || []).find((f) => f.userId === user.id && f.itemId === id);
      if (want) {
        const item = allItems().find((i) => i.id === id && i.status === "approved" && !i.paused);
        if (!item) return sendJson(res, 404, { error: "Este projeto não está disponível na vitrine para favoritar." });
        if (!existing) {
          data.favorites.push({
            id: "fav-" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex"),
            userId: user.id, itemId: id, savedAt: now.toISOString(),
            snapshot: { name: item.name, cover: item.cover, type: item.type,
              creator: item.creator, category: item.category },
          });
          await save();
        }
      } else if (existing) {
        data.favorites = data.favorites.filter((f) => f !== existing);
        await save();
      }
      return sendJson(res, 200, { ok: true, saved: want, favorites: favoritesCountOf(id),
        favoriteIds: favoriteIdsOf(user.id) });
    }
    // Etapa 11: Perfil Público dos Desenvolvedores. Leitura pública sem
    // dados privados; seguir exige conta; cada dev só edita o próprio.
    if (p.startsWith("/api/dev-profile/") && req.method === "GET") {
      const slug = decodeURIComponent(p.slice("/api/dev-profile/".length));
      const found = findDeveloperBySlug(slug);
      const viewer = currentDeveloper(req);
      const admin = isAdmin(req);
      const isMe = !!(found && viewer && found.user && viewer.id === found.user.id);
      if (!found || (found.user && found.user.blocked && !admin) ||
          (found.profile.hidden && !isMe && !admin))
        return sendJson(res, 404, { error: "Perfil não encontrado." });
      return sendJson(res, 200, { profile: publicProfilePayload(found, viewer, now, admin) });
    }
    if (p === "/api/follow" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Crie sua conta gratuita ou faça login para seguir desenvolvedores." });
      const b = await readBody(req);
      const found = findDeveloperBySlug(clean(b.slug, 60));
      if (!found || (found.user && found.user.blocked) || found.profile.hidden)
        return sendJson(res, 404, { error: "Perfil não encontrado." });
      if (found.key === user.id)
        return sendJson(res, 400, { error: "Você não pode seguir o seu próprio perfil." });
      const want = b.following === true;
      const existing = (data.follows || []).find((f) => f.followerId === user.id && f.devKey === found.key);
      if (want && !existing) {
        data.follows.push({
          id: "fol-" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex"),
          followerId: user.id, devKey: found.key, createdAt: now.toISOString(),
        });
        await save();
      } else if (!want && existing) {
        data.follows = data.follows.filter((f) => f !== existing);
        await save();
      }
      return sendJson(res, 200, { ok: true, following: want, followers: followersCountOf(found.key) });
    }
    if (p === "/api/dev/profile" && req.method === "GET") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para ver seu perfil público." });
      return sendJson(res, 200, { profile: { ...profileOf(user), followers: followersCountOf(user.id) } });
    }
    if (p === "/api/dev/profile" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para editar seu perfil público." });
      const b = await readBody(req);
      // Só o próprio perfil: tentar salvar com o slug de outro é recusado.
      if (b.slug && clean(b.slug, 60).toLowerCase() !== slugOf(user))
        return sendJson(res, 403, { error: "Você só pode editar o seu próprio perfil." });
      const { fields, error } = profileFieldsFrom(b, user.name);
      if (error) return sendJson(res, 400, { error });
      user.profile = { ...(user.profile || {}), ...fields,
        slug: slugOf(user), updatedAt: now.toISOString() };
      await save();
      return sendJson(res, 200, { ok: true,
        profile: { ...profileOf(user), followers: followersCountOf(user.id) } });
    }

    // Etapa 12: Comunidade. Visitante lê; interagir exige conta (o Daniel
    // pode publicar/comentar como perfil dele com a sessão ADM, asAdmin).
    const communityActor = (b) => {
      const user = currentDeveloper(req);
      const admin = isAdmin(req);
      if (b && b.asAdmin === true) return admin ? { key: "admin", user: null, admin: true } : null;
      if (user) return { key: user.id, user, admin };
      if (admin) return { key: "admin", user: null, admin: true };
      return null;
    };
    if (p === "/api/community" && req.method === "GET") {
      const user = currentDeveloper(req);
      const admin = isAdmin(req);
      const viewerKey = user ? user.id : admin ? "admin" : "";
      const sort = url.searchParams.get("sort") === "popular" ? "popular" : "recent";
      const offset = Math.max(0, Math.round(Number(url.searchParams.get("offset")) || 0));
      const limit = Math.min(30, Math.max(1, Math.round(Number(url.searchParams.get("limit")) || 10)));
      let posts = (data.communityPosts || [])
        .filter((post) => communityPostVisible(post, viewerKey, admin));
      if (sort === "popular") {
        const score = (post) => {
          const ageHours = Math.max(0, (now - new Date(post.createdAt)) / 3600000);
          return (post.likes || []).length * 2 + visibleCommunityComments(post).length +
            Math.max(0, 48 - ageHours) / 48;
        };
        posts = posts.slice().sort((a, b) => score(b) - score(a) ||
          String(b.createdAt).localeCompare(String(a.createdAt)));
      } else {
        posts = posts.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      }
      const author = viewerKey ? communityAuthor(viewerKey) : null;
      const myProjects = viewerKey ? allItems()
        .filter((i) => (i.ownerId || "admin") === viewerKey && i.status === "approved" && !i.paused)
        .map((i) => ({ id: i.id, name: i.name, type: i.type })) : [];
      return sendJson(res, 200, {
        posts: posts.slice(offset, offset + limit)
          .map((post) => publicCommunityPost(post, viewerKey, now, admin, false)),
        total: posts.length, offset, limit, sort,
        hasMore: offset + limit < posts.length,
        canPost: !!viewerKey, isAdminAuthor: viewerKey === "admin",
        author: author ? { name: author.name, slug: author.slug } : null,
        myProjects,
      });
    }
    if (p.startsWith("/api/community/") && req.method === "GET") {
      const id = decodeURIComponent(p.slice("/api/community/".length));
      const user = currentDeveloper(req);
      const admin = isAdmin(req);
      const viewerKey = user ? user.id : admin ? "admin" : "";
      const post = (data.communityPosts || []).find((x) => x.id === id);
      if (!post || !communityPostVisible(post, viewerKey, admin))
        return sendJson(res, 404, { error: "Publicação não encontrada." });
      return sendJson(res, 200, { post: publicCommunityPost(post, viewerKey, now, admin, true) });
    }
    if (p === "/api/community" && req.method === "POST") {
      const b = await readBody(req);
      const actor = communityActor(b);
      if (!actor) return sendJson(res, 401, { error: "Crie sua conta gratuita ou faça login para publicar na Comunidade." });
      const lastHour = (data.communityPosts || []).filter((x) => x.authorId === actor.key &&
        Date.now() - new Date(x.createdAt).getTime() < 60 * 60 * 1000).length;
      if (lastHour >= 5)
        return sendJson(res, 429, { error: "Você publicou muitas vezes seguidas. Aguarde um pouco para publicar de novo." });
      const { fields, error } = communityFields(b, actor.key, "");
      if (error) return sendJson(res, 400, { error });
      const post = {
        id: "post-" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex"),
        authorId: actor.key, ...fields, status: "visible", edited: false,
        likes: [], comments: [], reports: [], moderation: null,
        createdAt: now.toISOString(), updatedAt: now.toISOString(),
      };
      data.communityPosts.push(post);
      const author = communityAuthor(actor.key);
      if (author) notifyCommunityFollowers(post, author);
      await save();
      return sendJson(res, 200, { ok: true,
        post: publicCommunityPost(post, actor.key, now, actor.admin, true) });
    }
    if (p === "/api/community/update" && req.method === "POST") {
      const b = await readBody(req);
      const actor = communityActor(b);
      if (!actor) return sendJson(res, 401, { error: "Faça login para editar sua publicação." });
      const post = (data.communityPosts || []).find((x) => x.id === b.id);
      if (!post) return sendJson(res, 404, { error: "Publicação não encontrada." });
      if (post.authorId !== actor.key)
        return sendJson(res, 403, { error: "Você só pode editar as suas próprias publicações." });
      const { fields, error } = communityFields(b, actor.key, post.id);
      if (error) return sendJson(res, 400, { error });
      const changed = fields.text !== (post.text || "") || fields.image !== (post.image || "") ||
        fields.projectId !== (post.projectId || "");
      if (post.status === "hidden" && !changed)
        return sendJson(res, 400, { error: "Sua publicação foi ocultada pela moderação. Edite o conteúdo para republicar." });
      Object.assign(post, fields);
      if (changed) { post.edited = true; post.updatedAt = now.toISOString(); }
      if (post.status === "hidden" && changed) { post.status = "visible"; post.reports = []; }
      await save();
      return sendJson(res, 200, { ok: true,
        post: publicCommunityPost(post, actor.key, now, actor.admin, true) });
    }
    if (p === "/api/community/delete" && req.method === "POST") {
      const b = await readBody(req);
      const actor = communityActor(b);
      if (!actor) return sendJson(res, 401, { error: "Faça login para excluir sua publicação." });
      const idx = (data.communityPosts || []).findIndex((x) => x.id === b.id);
      if (idx < 0) return sendJson(res, 404, { error: "Publicação não encontrada." });
      if (data.communityPosts[idx].authorId !== actor.key)
        return sendJson(res, 403, { error: "Você só pode excluir as suas próprias publicações." });
      const [removed] = data.communityPosts.splice(idx, 1);
      data.notifications = data.notifications.filter((n) =>
        !(n.target && n.target.kind === "community" && n.target.id === removed.id));
      await save();
      return sendJson(res, 200, { ok: true });
    }
    if (p === "/api/community/like" && req.method === "POST") {
      const b = await readBody(req);
      const actor = communityActor(b);
      if (!actor) return sendJson(res, 401, { error: "Crie sua conta gratuita ou faça login para curtir." });
      const post = (data.communityPosts || []).find((x) => x.id === b.id);
      if (!post || !communityPostVisible(post, actor.key, actor.admin))
        return sendJson(res, 404, { error: "Publicação não encontrada." });
      if (!Array.isArray(post.likes)) post.likes = [];
      const want = b.liked === true;
      const has = post.likes.includes(actor.key);
      if (want && !has) {
        post.likes.push(actor.key);
        if (post.authorId !== actor.key) {
          const liker = communityAuthor(actor.key);
          notifyCommunity(post.authorId, "comunidade_curtida", "Sua publicação foi curtida 👍",
            `${liker ? liker.name : "Alguém"} curtiu sua publicação na Comunidade.`,
            post, `comlike:${post.id}:${actor.key}`);
        }
      } else if (!want && has) {
        post.likes = post.likes.filter((x) => x !== actor.key);
      }
      await save();
      return sendJson(res, 200, { ok: true, liked: want, likes: post.likes.length });
    }
    if (p === "/api/community/comment" && req.method === "POST") {
      const b = await readBody(req);
      const actor = communityActor(b);
      if (!actor) return sendJson(res, 401, { error: "Crie sua conta gratuita ou faça login para comentar." });
      const post = (data.communityPosts || []).find((x) => x.id === b.postId);
      if (!post || !communityPostVisible(post, actor.key, actor.admin))
        return sendJson(res, 404, { error: "Publicação não encontrada." });
      if (typeof b.text === "string" && b.text.trim().length > 600)
        return sendJson(res, 400, { error: "O comentário pode ter no máximo 600 caracteres." });
      const text = clean(b.text, 600);
      if (!text) return sendJson(res, 400, { error: "Escreva seu comentário." });
      const textErr = communityTextError(text, 600, 1);
      if (textErr) return sendJson(res, 400, { error: textErr });
      const lastHour = (data.communityPosts || []).reduce((a, x) => a +
        (x.comments || []).filter((c) => c.authorId === actor.key &&
          Date.now() - new Date(c.createdAt).getTime() < 60 * 60 * 1000).length, 0);
      if (lastHour >= 30)
        return sendJson(res, 429, { error: "Você comentou muitas vezes seguidas. Aguarde um pouco." });
      let parent = null;
      if (b.parentId) {
        parent = (post.comments || []).find((c) => c.id === b.parentId && c.status !== "hidden");
        if (!parent) return sendJson(res, 404, { error: "Comentário não encontrado para responder." });
        if (parent.parentId) parent = (post.comments || []).find((c) => c.id === parent.parentId) || parent;
      }
      const comment = {
        id: "cmt-" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex"),
        authorId: actor.key, parentId: parent ? parent.id : "", text,
        status: "visible", edited: false, reports: [], moderation: null,
        createdAt: now.toISOString(), updatedAt: now.toISOString(),
      };
      post.comments.push(comment);
      const commenter = communityAuthor(actor.key);
      const who = commenter ? commenter.name : "Alguém";
      if (parent && parent.authorId !== actor.key)
        notifyCommunity(parent.authorId, "comunidade_resposta", "Responderam seu comentário 💬",
          `${who} respondeu: "${text.slice(0, 160)}"`, post, `comreply:${comment.id}`);
      if (post.authorId !== actor.key && (!parent || parent.authorId !== post.authorId))
        notifyCommunity(post.authorId, "comunidade_comentario", "Novo comentário na sua publicação 💬",
          `${who} comentou: "${text.slice(0, 160)}"`, post, `comcomment:${comment.id}`);
      await save();
      return sendJson(res, 200, { ok: true,
        post: publicCommunityPost(post, actor.key, now, actor.admin, true) });
    }
    if ((p === "/api/community/comment/update" || p === "/api/community/comment/delete") && req.method === "POST") {
      const b = await readBody(req);
      const actor = communityActor(b);
      if (!actor) return sendJson(res, 401, { error: "Faça login para gerenciar seu comentário." });
      const post = (data.communityPosts || []).find((x) => x.id === b.postId);
      const comment = post && (post.comments || []).find((c) => c.id === b.commentId);
      if (!post || !comment) return sendJson(res, 404, { error: "Comentário não encontrado." });
      if (comment.authorId !== actor.key)
        return sendJson(res, 403, { error: "Você só pode editar ou excluir os seus próprios comentários." });
      if (p.endsWith("delete")) {
        post.comments = post.comments.filter((c) => c.id !== comment.id && c.parentId !== comment.id);
        await save();
        return sendJson(res, 200, { ok: true,
          post: publicCommunityPost(post, actor.key, now, actor.admin, true) });
      }
      if (typeof b.text === "string" && b.text.trim().length > 600)
        return sendJson(res, 400, { error: "O comentário pode ter no máximo 600 caracteres." });
      const text = clean(b.text, 600);
      if (!text) return sendJson(res, 400, { error: "Escreva seu comentário." });
      const textErr = communityTextError(text, 600, 1);
      if (textErr) return sendJson(res, 400, { error: textErr });
      const changed = text !== comment.text;
      if (comment.status === "hidden" && !changed)
        return sendJson(res, 400, { error: "Seu comentário foi ocultado pela moderação. Edite o texto para republicar." });
      comment.text = text;
      if (changed) { comment.edited = true; comment.updatedAt = now.toISOString(); }
      if (comment.status === "hidden" && changed) { comment.status = "visible"; comment.reports = []; }
      await save();
      return sendJson(res, 200, { ok: true,
        post: publicCommunityPost(post, actor.key, now, actor.admin, true) });
    }
    if (p === "/api/community/report" && req.method === "POST") {
      const b = await readBody(req);
      const actor = communityActor(b);
      if (!actor) return sendJson(res, 401, { error: "Crie sua conta gratuita ou faça login para denunciar." });
      const post = (data.communityPosts || []).find((x) => x.id === b.postId);
      if (!post || !communityPostVisible(post, actor.key, actor.admin))
        return sendJson(res, 404, { error: "Publicação não encontrada." });
      const reason = COMMUNITY_REPORT_REASONS.includes(b.reason) ? b.reason : clean(b.reason, 200);
      if (!reason) return sendJson(res, 400, { error: "Escolha o motivo da denúncia." });
      const reporter = communityAuthor(actor.key);
      const entry = { userId: actor.key, userName: reporter ? reporter.name : "", reason, createdAt: now.toISOString() };
      if (b.commentId) {
        const comment = (post.comments || []).find((c) => c.id === b.commentId && c.status !== "hidden");
        if (!comment) return sendJson(res, 404, { error: "Comentário não encontrado." });
        if (comment.authorId === actor.key)
          return sendJson(res, 400, { error: "Você não pode denunciar o seu próprio comentário. Edite ou exclua." });
        if (!Array.isArray(comment.reports)) comment.reports = [];
        if (comment.reports.some((x) => x.userId === actor.key))
          return sendJson(res, 400, { error: "Você já denunciou este comentário. O Daniel vai analisar." });
        comment.reports.push(entry);
      } else {
        if (post.authorId === actor.key)
          return sendJson(res, 400, { error: "Você não pode denunciar a sua própria publicação. Edite ou exclua." });
        if (!Array.isArray(post.reports)) post.reports = [];
        if (post.reports.some((x) => x.userId === actor.key))
          return sendJson(res, 400, { error: "Você já denunciou esta publicação. O Daniel vai analisar." });
        post.reports.push(entry);
      }
      await save();
      return sendJson(res, 200, { ok: true });
    }

    if (p === "/api/auth/register" && req.method === "POST") {
      const b = await readBody(req);
      const name = clean(b.name, 60), email = normEmail(b.email), pass = String(b.password || "");
      if (name.length < 2) return sendJson(res, 400, { error: "Escreva seu nome." });
      if (!isEmail(email)) return sendJson(res, 400, { error: "Escreva um e-mail válido." });
      if (pass.length < 6) return sendJson(res, 400, { error: "Crie uma senha com pelo menos 6 caracteres." });
      if (data.users.some((u) => u.email === email))
        return sendJson(res, 400, { error: "Já existe uma conta com esse e-mail. Faça login ou recupere a senha." });
      const user = {
        id: "usr-" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex"),
        name, email, role: "developer", blocked: false, sessionVersion: 0,
        salt: crypto.randomBytes(16).toString("hex"), passHash: null,
        recoverySalt: null, recoveryHash: null, createdAt: now.toISOString(),
        profile: { slug: uniqueSlugForNewUser(name) }, // etapa 11: endereço público estável
      };
      user.passHash = hashPass(pass, user.salt);
      const recoveryCode = newRecoveryCode(user);
      data.users.push(user); await save();
      setDevCookie(req, res, user);
      return sendJson(res, 200, { ok: true, user: publicUser(user), recoveryCode });
    }
    if (p === "/api/auth/login" && req.method === "POST") {
      const b = await readBody(req);
      const email = normEmail(b.email), pass = String(b.password || "");
      const lim = authLimited(req, email);
      if (lim.blocked) return sendJson(res, 429, { error: "Muitas tentativas. Aguarde alguns minutos." });
      const user = data.users.find((u) => u.email === email);
      const ok = user && safeEqual(hashPass(pass, user.salt), user.passHash);
      if (!ok) {
        lim.tries.push(Date.now()); loginTries.set(lim.key, lim.tries);
        return sendJson(res, 401, { error: "E-mail ou senha incorretos." });
      }
      if (user.blocked) return sendJson(res, 403, { error: "Sua conta foi bloqueada pelo administrador do MUNDO APP." });
      setDevCookie(req, res, user);
      return sendJson(res, 200, { ok: true, user: publicUser(user) });
    }
    if (p === "/api/auth/logout" && req.method === "POST") {
      res.setHeader("Set-Cookie", "mundo_dev=; Path=/; HttpOnly; Max-Age=0");
      return sendJson(res, 200, { ok: true });
    }
    if (p === "/api/auth/recover" && req.method === "POST") {
      const b = await readBody(req);
      const email = normEmail(b.email), code = clean(b.recoveryCode, 40).toUpperCase(), pass = String(b.password || "");
      const lim = authLimited(req, email);
      if (lim.blocked) return sendJson(res, 429, { error: "Muitas tentativas. Aguarde alguns minutos." });
      if (pass.length < 6) return sendJson(res, 400, { error: "Crie uma nova senha com pelo menos 6 caracteres." });
      const user = data.users.find((u) => u.email === email);
      const ok = user && user.recoveryHash && safeEqual(hashPass(code, user.recoverySalt), user.recoveryHash);
      if (!ok) {
        lim.tries.push(Date.now()); loginTries.set(lim.key, lim.tries);
        return sendJson(res, 401, { error: "E-mail ou código de recuperação incorretos." });
      }
      if (user.blocked) return sendJson(res, 403, { error: "Sua conta foi bloqueada pelo administrador do MUNDO APP." });
      user.salt = crypto.randomBytes(16).toString("hex");
      user.passHash = hashPass(pass, user.salt);
      user.sessionVersion = (user.sessionVersion || 0) + 1;
      const recoveryCode = newRecoveryCode(user);
      await save();
      setDevCookie(req, res, user);
      return sendJson(res, 200, { ok: true, user: publicUser(user), recoveryCode });
    }

    // Campos editáveis de um projeto (nunca status/destaque/Pix/testado).
    const projectFields = (b, user) => ({
      type: b.type === "app" ? "app" : "jogo",
      name: clean(b.name, 80), creator: user.name,
      category: CATEGORIES.includes(b.category) ? b.category : "Outros",
      desc: clean(b.desc, 1200), cover: clean(b.cover, 500),
      gallery: Array.isArray(b.gallery) ? b.gallery.map((g) => clean(g, 500)).filter(isUrl).slice(0, 6) : [],
      priceType: b.priceType === "pago" ? "pago" : "gratis",
      price: clean(b.price, 30), link: clean(b.link, 500),
      linkType: ["web", "apk", "externo"].includes(b.linkType) ? b.linkType : "web",
      orientation: clean(b.orientation, 40), requirements: clean(b.requirements, 200),
      plan: ["base", "d7", "d30"].includes(b.plan) ? b.plan : "base",
      version: clean(b.version, 20).replace(/[^0-9A-Za-z.\-+]/g, "") || "1.0.0",
      video: clean(b.video, 500),
      contact: clean(b.contact, 200) || user.email, pixProof: clean(b.pixProof, 500),
    });
    const projectError = (f) => {
      if (!f.name || !isUrl(f.link) || !isUrl(f.cover))
        return "Preencha nome, link do jogo/app e link da capa (endereços completos, começando com https://).";
      if (f.priceType === "pago" && !f.price) return "Informe o preço ou marque como Grátis.";
      if (f.video && !videoEmbed(f.video)) return VIDEO_ERROR;
      return null;
    };

    if (p === "/api/dev/projects" && req.method === "GET") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para ver seus projetos." });
      const projects = allItems().filter((i) => i.ownerId === user.id)
        .map((i) => ({ ...i, version: i.version || "1.0.0", history: (i.history || []).slice().reverse(),
          stats: statsOf(i.id), featuredActive: featuredActive(i, now), rating: ratingOf(i.id) }));
      const dashboard = {
        total: projects.length,
        pendentes: projects.filter((i) => i.status === "pending").length,
        emCorrecao: projects.filter((i) => i.status === "changes_requested").length,
        aprovados: projects.filter((i) => i.status === "approved" && !i.paused).length,
        recusados: projects.filter((i) => i.status === "rejected").length,
        pausados: projects.filter((i) => i.paused && i.status === "approved").length,
        visualizacoes: projects.reduce((a, i) => a + i.stats.views, 0),
        cliques: projects.reduce((a, i) => a + i.stats.clicks, 0),
      };
      // Mesmos registros da central do sino (etapa 10), sem cópia.
      const notifications = data.notifications.filter((n) => n.userId === user.id)
        .slice().reverse().slice(0, 50).map(publicNotification);
      return sendJson(res, 200, { user: publicUser(user), projects, dashboard, notifications,
        profile: { ...profileOf(user), followers: followersCountOf(user.id) },
        unread: unreadCountOf(user.id) });
    }
    if ((p === "/api/dev/project/update" || p === "/api/dev/project/delete") && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para gerenciar seus projetos." });
      const b = await readBody(req);
      const idx = data.items.findIndex((i) => i.id === b.id);
      const current = allItems().find((i) => i.id === b.id);
      if (!current) return sendJson(res, 404, { error: "Projeto não encontrado." });
      if (current.ownerId !== user.id || idx < 0)
        return sendJson(res, 403, { error: "Você só pode gerenciar os seus próprios projetos." });
      if (p.endsWith("delete")) {
        data.items.splice(idx, 1);
        delete data.itemStats[current.id]; delete data.ratings[current.id]; dropItemStatEvents(current.id);
        data.reviews = (data.reviews || []).filter((r) => r.itemId !== current.id);
        data.notifications = data.notifications.filter((n) => n.itemId !== current.id);
        await save();
        return sendJson(res, 200, { ok: true });
      }
      const fields = projectFields(b, user);
      const err = projectError(fields);
      if (err) return sendJson(res, 400, { error: err });
      if (!fields.gallery.length) fields.gallery = [fields.cover];
      const wasApproved = current.status === "approved";
      const resubmitting = current.status === "changes_requested" || current.status === "rejected";
      const it = { ...current, ...fields, ownerId: user.id, updatedAt: now.toISOString() };
      // Etapa 10: guarda qual versão estava publicada, para a aprovação da
      // edição saber se é versão nova (avisa favoritos) ou só ajuste menor.
      if (!it.publishedVersion && wasApproved) it.publishedVersion = current.version || "1.0.0";
      if (fields.plan !== current.plan) it.pixConfirmed = false;
      if (wasApproved || resubmitting) {
        // Edição de aprovado volta para aprovação (protege a vitrine);
        // correção de recusado/em correção é reenviada para nova análise.
        it.status = "pending"; it.paused = false;
        it.featured = false; it.sponsored = false; it.featuredUntil = null;
      }
      addHistory(it, resubmitting ? "reenviado" : "editado", wasApproved
        ? "Você editou o projeto; ele voltou para Pendente aguardando aprovação."
        : resubmitting
          ? "Você corrigiu e reenviou o projeto para nova análise do Daniel."
          : "Você editou o projeto.", "desenvolvedor");
      if (fields.version !== (current.version || "1.0.0"))
        addHistory(it, "versao", `Versão atualizada para ${fields.version}.`, "desenvolvedor");
      data.items[idx] = it; await save();
      return sendJson(res, 200, { ok: true, backToPending: wasApproved, resubmitted: resubmitting, project: { ...it, stats: statsOf(it.id), featuredActive: featuredActive(it, now), rating: ratingOf(it.id) } });
    }

    if (p === "/api/submit" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Crie sua conta gratuita ou faça login para enviar seu jogo ou aplicativo." });
      const b = await readBody(req);
      const fields = projectFields(b, user);
      const err = projectError(fields);
      if (err) return sendJson(res, 400, { error: err });
      if (!fields.gallery.length) fields.gallery = [fields.cover];
      const item = {
        id: "item-" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex"),
        ...fields, ownerId: user.id,
        status: "pending", paused: false, featured: false, featuredUntil: null,
        sponsored: false, pixConfirmed: false, tested: false,
        decision: null, history: [], createdAt: now.toISOString(), updatedAt: now.toISOString(),
      };
      addHistory(item, "enviado", `Projeto enviado para aprovação (versão ${item.version}).`, "desenvolvedor");
      data.items.push(item); await save();
      return sendJson(res, 200, { ok: true, id: item.id });
    }

    if (p === "/api/track" && req.method === "POST") {
      const b = await readBody(req);
      const kind = b.kind === "click" ? "clicks" : b.kind === "view" ? "views" : null;
      const device = clean(b.device, 80);
      const item = allItems().find((i) => i.id === b.id && i.status === "approved" && !i.paused);
      if (!item || !kind || !device) return sendJson(res, 400, { error: "Evento inválido." });
      // Não conta o próprio dono nem o administrador olhando a ficha.
      const dev = currentDeveloper(req);
      if (isAdmin(req) || (dev && dev.id === item.ownerId))
        return sendJson(res, 200, { ok: true, counted: false, stats: statsOf(item.id) });
      const st = data.itemStats[item.id] || (data.itemStats[item.id] = { views: 0, clicks: 0, seen: {} });
      if (!st.seen || typeof st.seen !== "object") st.seen = {};
      // Proteção simples: o mesmo aparelho conta 1 visualização e 1 clique
      // por projeto por dia. Chaves antigas são limpas para não crescer sem fim.
      const day = spDateKey(now);
      for (const k of Object.keys(st.seen)) if (!k.endsWith("|" + day)) delete st.seen[k];
      const key = `${device}|${kind}|${day}`;
      if (st.seen[key]) return sendJson(res, 200, { ok: true, counted: false, stats: statsOf(item.id) });
      st.seen[key] = 1;
      st[kind] = (st[kind] || 0) + 1;
      recordStatEvent(item, kind, now); // quebra datada do mesmo evento (etapa 7)
      await save();
      return sendJson(res, 200, { ok: true, counted: true, stats: statsOf(item.id) });
    }

    // Avaliar/comentar (etapa 6): exige conta; 1 avaliação por usuário por
    // projeto (avaliar de novo edita a mesma). O dono do projeto e o ADM não
    // avaliam, para a nota ser verdadeira. /api/rate é o caminho antigo das
    // estrelas e agora cai na mesma regra (sem comentário novo, mantém o seu).
    if ((p === "/api/review" || p === "/api/rate") && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Crie sua conta gratuita ou faça login para avaliar." });
      if (isAdmin(req)) return sendJson(res, 403, { error: "O administrador não avalia projetos, para a nota ser verdadeira." });
      const b = await readBody(req);
      const stars = Math.round(Number(b.stars));
      const item = allItems().find((i) => i.id === b.id && i.status === "approved" && !i.paused);
      if (!item) return sendJson(res, 404, { error: "Projeto não disponível para avaliação." });
      if (item.ownerId === user.id)
        return sendJson(res, 403, { error: "Você não pode avaliar o seu próprio projeto, para a nota ser verdadeira." });
      if (stars < 1 || stars > 5) return sendJson(res, 400, { error: "Escolha de 1 a 5 estrelas." });
      if (typeof b.comment === "string" && b.comment.length > 600)
        return sendJson(res, 400, { error: "O comentário pode ter no máximo 600 caracteres." });
      const hasComment = typeof b.comment === "string";
      const comment = hasComment ? clean(b.comment, 600) : null;
      if (!Array.isArray(data.reviews)) data.reviews = [];
      const existing = data.reviews.find((r) => r.itemId === item.id && r.userId === user.id);
      // Anti-spam simples: no máximo 10 avaliações novas por hora por conta.
      if (!existing) {
        const lastHour = data.reviews.filter((r) => r.userId === user.id &&
          Date.now() - new Date(r.createdAt).getTime() < 60 * 60 * 1000).length;
        if (lastHour >= 10) return sendJson(res, 429, { error: "Você avaliou muitos projetos seguidos. Aguarde um pouco." });
      }
      // Mesmo aparelho de uma avaliação antiga sem conta: ela é substituída
      // pela avaliação com conta, para não contar duas vezes.
      const device = clean(b.device, 80);
      if (device && data.ratings[item.id] && data.ratings[item.id][device] != null) {
        delete data.ratings[item.id][device];
        if (!Object.keys(data.ratings[item.id]).length) delete data.ratings[item.id];
      }
      let review;
      if (existing) {
        const newComment = hasComment ? comment : existing.comment;
        if (existing.status === "hidden" && newComment === (existing.comment || ""))
          return sendJson(res, 400, { error: "Seu comentário foi ocultado pela moderação. Edite o texto para republicar." });
        const changed = existing.stars !== stars || newComment !== (existing.comment || "");
        existing.stars = stars;
        existing.comment = newComment;
        existing.userName = user.name;
        if (changed) { existing.edited = true; existing.updatedAt = now.toISOString(); }
        if (existing.status === "hidden" && changed) {
          // Texto corrigido volta a aparecer; denúncias antigas são limpas
          // (o histórico da moderação fica registrado no campo moderation).
          existing.status = "visible";
          existing.reports = [];
        }
        review = existing;
      } else {
        review = {
          id: "rev-" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex"),
          itemId: item.id, userId: user.id, userName: user.name,
          stars, comment: comment || "", status: "visible", edited: false,
          reports: [], moderation: null,
          createdAt: now.toISOString(), updatedAt: now.toISOString(),
        };
        data.reviews.push(review);
      }
      await save();
      return sendJson(res, 200, { ok: true, rating: ratingOf(item.id),
        myReview: { ...publicReview(review, user), status: review.status || "visible" } });
    }

    if (p === "/api/review/delete" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para excluir sua avaliação." });
      const b = await readBody(req);
      const idx = (data.reviews || []).findIndex((r) => r.id === b.reviewId);
      if (idx < 0) return sendJson(res, 404, { error: "Avaliação não encontrada." });
      if (data.reviews[idx].userId !== user.id)
        return sendJson(res, 403, { error: "Você só pode excluir a sua própria avaliação." });
      const itemId = data.reviews[idx].itemId;
      data.reviews.splice(idx, 1);
      await save();
      return sendJson(res, 200, { ok: true, rating: ratingOf(itemId) });
    }

    if (p === "/api/review/report" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Crie sua conta gratuita ou faça login para denunciar um comentário." });
      const b = await readBody(req);
      const review = (data.reviews || []).find((r) => r.id === b.reviewId && r.status !== "hidden");
      if (!review) return sendJson(res, 404, { error: "Comentário não encontrado." });
      if (review.userId === user.id)
        return sendJson(res, 400, { error: "Você não pode denunciar o seu próprio comentário. Edite ou exclua sua avaliação." });
      const reasons = ["Ofensivo ou xingamento", "Spam ou propaganda", "Informação falsa", "Conteúdo impróprio", "Outro motivo"];
      const reason = reasons.includes(b.reason) ? b.reason : clean(b.reason, 200);
      if (!reason) return sendJson(res, 400, { error: "Escolha o motivo da denúncia." });
      if (!Array.isArray(review.reports)) review.reports = [];
      if (review.reports.some((x) => x.userId === user.id))
        return sendJson(res, 400, { error: "Você já denunciou este comentário. O Daniel vai analisar." });
      review.reports.push({ userId: user.id, userName: user.name, reason, createdAt: now.toISOString() });
      await save();
      return sendJson(res, 200, { ok: true });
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
      await save();
      return sendJson(res, 200, { ok: true });
    }

    // ----- ADM -----
    if (p === "/api/admin/status" && req.method === "GET") {
      return sendJson(res, 200, { hasPassword: !!data.admin.passHash, logged: isAdmin(req) });
    }
    if ((p === "/api/admin/setup" || p === "/api/admin/login") && req.method === "POST") {
      const b = await readBody(req);
      const ip = "adm:" + (req.socket.remoteAddress || "?");
      const tries = (loginTries.get(ip) || []).filter((t) => Date.now() - t < 10 * 60 * 1000);
      if (tries.length >= 10) return sendJson(res, 429, { error: "Muitas tentativas. Aguarde alguns minutos." });
      const emailOk = clean(b.email, 120).toLowerCase() === ADMIN_EMAIL;
      const pass = String(b.password || "");
      if (p.endsWith("setup")) {
        if (data.admin.passHash) return sendJson(res, 400, { error: "A senha já foi criada. Use o login." });
        if (!emailOk) return sendJson(res, 400, { error: "E-mail de administrador incorreto." });
        if (pass.length < 6) return sendJson(res, 400, { error: "Crie uma senha com pelo menos 6 caracteres." });
        data.admin.salt = crypto.randomBytes(16).toString("hex");
        data.admin.passHash = hashPass(pass, data.admin.salt); await save();
      } else {
        const ok = emailOk && data.admin.passHash &&
          crypto.timingSafeEqual(Buffer.from(hashPass(pass, data.admin.salt)), Buffer.from(data.admin.passHash));
        if (!ok) {
          tries.push(Date.now()); loginTries.set(ip, tries);
          return sendJson(res, 401, { error: "E-mail ou senha incorretos." });
        }
      }
      setAdminCookie(req, res);
      return sendJson(res, 200, { ok: true });
    }
    if (p === "/api/admin/logout" && req.method === "POST") {
      res.setHeader("Set-Cookie", "portal_adm=; Path=/; HttpOnly; Max-Age=0");
      return sendJson(res, 200, { ok: true });
    }

    if (p.startsWith("/api/admin/")) {
      if (!isAdmin(req)) return sendJson(res, 401, { error: "Faça login no painel." });

      if (p === "/api/admin/statistics" && req.method === "GET") {
        return sendJson(res, 200, buildStatistics(
          url.searchParams.get("period"), url.searchParams.get("granularity"), now));
      }

      if (p === "/api/admin/state" && req.method === "GET") {
        const items = allItems().map((i) => {
          const owner = data.users.find((u) => u.id === i.ownerId);
          return { ...i, version: i.version || "1.0.0", history: (i.history || []).slice().reverse(), stats: statsOf(i.id), featuredActive: featuredActive(i, now), rating: ratingOf(i.id), favorites: favoritesCountOf(i.id),
            ownerName: owner ? owner.name : (i.ownerId === "admin" ? "Daniel (administrador)" : ""),
            ownerEmail: owner ? owner.email : "" };
        });
        const developers = data.users.map((u) => {
          const prof = profileOf(u);
          return {
            id: u.id, name: u.name, email: u.email, createdAt: u.createdAt, blocked: !!u.blocked,
            projectCount: allItems().filter((i) => i.ownerId === u.id).length,
            profileSlug: prof.slug, profileName: prof.displayName,
            profileHidden: !!prof.hidden, followers: followersCountOf(u.id),
          };
        });
        const ocupadas = items.filter((i) => i.featuredActive).length;
        const ratingsDetail = {};
        let ratingsTotal = 0;
        for (const [itemId, byDevice] of Object.entries(data.ratings || {})) {
          const entries = Object.entries(byDevice).map(([device, stars]) => ({
            device, deviceLabel: "Aparelho " + device.slice(-4), stars,
          }));
          ratingsTotal += entries.length;
          ratingsDetail[itemId] = entries;
        }
        // Etapa 6: moderação de comentários no ADM existente. Lista todas as
        // avaliações com conta (denunciadas primeiro), sem expor senha/hash.
        const itemNameOf = (id) => { const i = items.find((x) => x.id === id); return i ? i.name : id; };
        const reviewsDetail = (data.reviews || []).map((r) => {
          const author = data.users.find((u) => u.id === r.userId);
          return {
            id: r.id, itemId: r.itemId, itemName: itemNameOf(r.itemId),
            authorName: r.userName || (author ? author.name : "Usuário"),
            authorEmail: author ? author.email : "",
            stars: r.stars, comment: r.comment || "", status: r.status || "visible",
            edited: !!r.edited, createdAt: r.createdAt, updatedAt: r.updatedAt || r.createdAt,
            reports: (r.reports || []).map((x) => ({ userName: x.userName || "", reason: x.reason, createdAt: x.createdAt })),
            moderation: r.moderation || null,
          };
        }).sort((a, b) =>
          (b.reports.length - a.reports.length) ||
          String(b.createdAt).localeCompare(String(a.createdAt)));
        const visibleReviewsTotal = (data.reviews || []).filter((r) => r.status !== "hidden").length;
        const openReports = (data.reviews || []).reduce((a, r) => a + (r.reports || []).length, 0);
        const stats = {
          total: items.length,
          pendentes: items.filter((i) => i.status === "pending").length,
          emCorrecao: items.filter((i) => i.status === "changes_requested").length,
          aprovados: items.filter((i) => i.status === "approved" && !i.paused).length,
          pausados: items.filter((i) => i.paused && i.status === "approved").length,
          rejeitados: items.filter((i) => i.status === "rejected").length,
          destaques: ocupadas,
          jogos: items.filter((i) => i.type === "jogo").length,
          apps: items.filter((i) => i.type === "app").length,
          desenvolvedores: data.users.length,
          desenvolvedoresBloqueados: data.users.filter((u) => u.blocked).length,
          avaliacoes: ratingsTotal + visibleReviewsTotal,
          comentarios: (data.reviews || []).filter((r) => r.comment && r.status !== "hidden").length,
          comentariosOcultos: (data.reviews || []).filter((r) => r.status === "hidden").length,
          denunciasComentarios: openReports,
          reportesAbertos: data.reports.filter((r) => r.status === "aberto").length,
          reportesTotal: data.reports.length,
          favoritos: (data.favorites || []).length,
          comunidadePublicacoes: (data.communityPosts || []).length,
          comunidadeDenuncias: (data.communityPosts || []).reduce((a, x) =>
            a + (x.reports || []).length +
            (x.comments || []).reduce((y, c) => y + (c.reports || []).length, 0), 0),
          comunidadeOcultas: (data.communityPosts || []).filter((x) => x.status === "hidden").length,
        };
        return sendJson(res, 200, {
          items, reports: data.reports, settings: data.settings, developers, stats, ratingsDetail, reviewsDetail,
          communityDetail: communityModerationDetail(now),
          categories: CATEGORIES,
          adminProfile: { ...adminProfile(), followers: followersCountOf("admin") },
          announcements: (data.announcements || []).slice().reverse(),
          announcementAudience: {
            todos: announcementAudience("todos").length,
            desenvolvedores: announcementAudience("desenvolvedores").length,
            totalUsuarios: data.users.filter((u) => !u.blocked).length,
          },
          radar: { vagas: data.settings.vagas, ocupadas, livres: Math.max(0, data.settings.vagas - ocupadas) },
        });
      }

      if (p === "/api/admin/item" && req.method === "POST") {
        const b = await readBody(req);
        const current = allItems().find((i) => i.id === b.id);
        if (!current) return sendJson(res, 404, { error: "Item não encontrado." });
        const it = { ...current };
        const action = b.action;
        let launchEvent = false, favUpdateEvent = false;
        // Análise de projetos: recusar e solicitar alterações exigem motivo
        // escrito (o desenvolvedor lê o motivo e corrige). Aprovar aceita
        // observação opcional no mesmo campo.
        const reason = clean(b.reason, 1000);
        if ((action === "reject" || action === "requestChanges") && reason.length < 3)
          return sendJson(res, 400, { error: action === "reject"
            ? "Escreva o motivo da recusa. O desenvolvedor precisa saber o que corrigir."
            : "Escreva o que precisa ser alterado. O desenvolvedor precisa saber o que corrigir." });
        if (action === "approve") {
          const querDestaquePago = it.plan !== "base";
          if (querDestaquePago && !it.pixConfirmed && b.pixConfirmed !== true)
            return sendJson(res, 400, { error: "Confirme o Pix recebido antes de aprovar com destaque pago." });
          if (b.pixConfirmed === true) it.pixConfirmed = true;
          // Etapa 10: primeira publicação é lançamento; republicação com
          // versão nova avisa quem favoritou. Repetir a aprovação sem
          // mudança real não gera aviso de novo (dedupe reforça).
          const firstPublish = !current.everPublished &&
            !(current.history || []).some((h) => h && h.type === "aprovado");
          if (firstPublish) launchEvent = true;
          else if ((it.version || "1.0.0") !== (current.publishedVersion || current.version || "1.0.0"))
            favUpdateEvent = true;
          it.everPublished = true;
          it.publishedVersion = it.version || "1.0.0";
          it.status = "approved"; it.paused = false;
          it.decision = { type: "approved", reason, at: now.toISOString(), by: "administrador" };
          if (querDestaquePago) {
            const dias = it.plan === "d30" ? 30 : 7;
            it.sponsored = true; it.featured = false;
            it.featuredUntil = new Date(Date.now() + dias * 86400000).toISOString();
          }
        } else if (action === "reject") {
          it.status = "rejected"; it.paused = false;
          it.featured = false; it.sponsored = false; it.featuredUntil = null;
          it.decision = { type: "rejected", reason, at: now.toISOString(), by: "administrador" };
        } else if (action === "requestChanges") {
          it.status = "changes_requested"; it.paused = false;
          it.featured = false; it.sponsored = false; it.featuredUntil = null;
          it.decision = { type: "changes_requested", reason, at: now.toISOString(), by: "administrador" };
        }
        else if (action === "pause") it.paused = true;
        else if (action === "unpause") {
          it.paused = false;
          if (it.status === "approved") {
            if ((it.version || "1.0.0") !== (current.publishedVersion || current.version || "1.0.0"))
              favUpdateEvent = true;
            it.everPublished = true;
            it.publishedVersion = it.version || "1.0.0";
          }
        }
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
        } else if (action === "edit") {
          const f = {
            type: b.type === "app" ? "app" : "jogo",
            name: clean(b.name, 80), creator: clean(b.creator, 60) || it.creator,
            category: CATEGORIES.includes(b.category) ? b.category : "Outros",
            desc: clean(b.desc, 1200), cover: clean(b.cover, 500),
            gallery: Array.isArray(b.gallery) ? b.gallery.map((g) => clean(g, 500)).filter(isUrl).slice(0, 6) : [],
            priceType: b.priceType === "pago" ? "pago" : "gratis",
            price: clean(b.price, 30), link: clean(b.link, 500),
            linkType: ["web", "apk", "externo"].includes(b.linkType) ? b.linkType : "web",
            orientation: clean(b.orientation, 40), requirements: clean(b.requirements, 200),
            plan: ["base", "d7", "d30"].includes(b.plan) ? b.plan : "base",
            version: clean(b.version, 20).replace(/[^0-9A-Za-z.\-+]/g, "") || it.version || "1.0.0",
            video: clean(b.video, 500),
            contact: clean(b.contact, 200), pixProof: clean(b.pixProof, 500),
          };
          if (!f.name || !isUrl(f.link) || !isUrl(f.cover))
            return sendJson(res, 400, { error: "Preencha nome, link do jogo/app e link da capa (endereços completos, começando com https://)." });
          if (f.priceType === "pago" && !f.price) return sendJson(res, 400, { error: "Informe o preço ou marque como Grátis." });
          if (f.video && !videoEmbed(f.video)) return sendJson(res, 400, { error: VIDEO_ERROR });
          if (!f.gallery.length) f.gallery = [f.cover];
          // Etapa 10: edição do ADM em projeto no ar com versão nova é
          // atualização publicada para quem favoritou. Edição menor, sem
          // mudar a versão, não avisa ninguém.
          if (current.status === "approved" && !current.paused &&
              f.version !== (current.version || "1.0.0")) {
            favUpdateEvent = true;
            it.publishedVersion = f.version;
            it.everPublished = true;
          } else if (!it.publishedVersion && current.status === "approved") {
            it.publishedVersion = current.version || "1.0.0";
          }
          Object.assign(it, f, { updatedAt: now.toISOString() });
        } else if (action === "clearRatings") {
          delete data.ratings[it.id];
          data.reviews = (data.reviews || []).filter((r) => r.itemId !== it.id);
          await save(); return sendJson(res, 200, { ok: true });
        } else if (action === "deleteRating") {
          if (data.ratings[it.id]) {
            delete data.ratings[it.id][clean(b.device, 80)];
            if (!Object.keys(data.ratings[it.id]).length) delete data.ratings[it.id];
          }
          await save(); return sendJson(res, 200, { ok: true });
        } else if (action === "delete") {
          notifyOwner(it, "excluido", "Projeto removido", `O Daniel removeu "${it.name}" do MUNDO APP.`);
          data.items = data.items.filter((i) => i.id !== it.id);
          delete data.itemStats[it.id]; delete data.ratings[it.id]; dropItemStatEvents(it.id);
          data.reviews = (data.reviews || []).filter((r) => r.itemId !== it.id);
          if (SEED.some((s) => s.id === it.id))
            data.items.push({ ...it, status: "rejected", paused: true, featured: false, sponsored: false });
          await save(); return sendJson(res, 200, { ok: true });
        } else return sendJson(res, 400, { error: "Ação desconhecida." });

        const EVENTOS = {
          approve: ["aprovado", "Projeto aprovado pelo Daniel e publicado na vitrine." + (reason ? ` Observação: ${reason}` : ""), "Projeto aprovado! 🎉", `Seu projeto "${it.name}" foi aprovado e já está na vitrine do MUNDO APP.` + (reason ? ` Observação do Daniel: ${reason}` : "")],
          reject: ["recusado", `Projeto recusado pelo Daniel. Motivo: ${reason}`, "Projeto recusado", `Seu projeto "${it.name}" foi recusado. Motivo do Daniel: ${reason} Corrija no seu painel e reenvie para nova análise.`],
          requestChanges: ["correcao", `Daniel solicitou alterações. O que corrigir: ${reason}`, "Alterações solicitadas ✏️", `O Daniel analisou "${it.name}" e pediu alterações antes de aprovar: ${reason} Corrija no seu painel e reenvie para nova análise.`],
          pause: ["pausado", "Projeto pausado pelo Daniel (link em verificação).", "Projeto pausado", `Seu projeto "${it.name}" foi pausado pelo Daniel para verificação do link.`],
          unpause: ["reativado", "Projeto reativado pelo Daniel.", "Projeto reativado! 🎉", `Seu projeto "${it.name}" voltou para a vitrine do MUNDO APP.`],
          feature7: ["destaque", "Destaque de 7 dias ativado pelo Daniel.", "Destaque ativado! ⭐", `Seu projeto "${it.name}" entrou em destaque por 7 dias.`],
          feature30: ["destaque", "Destaque de 30 dias ativado pelo Daniel.", "Destaque ativado! ⭐", `Seu projeto "${it.name}" entrou em destaque por 30 dias.`],
          featureEditorial: ["destaque", "Destaque editorial ativado pelo Daniel.", "Destaque ativado! ⭐", `Seu projeto "${it.name}" entrou nos destaques do MUNDO APP.`],
          unfeature: ["destaque", "Destaque removido pelo Daniel.", null, null],
          edit: ["editado", "Projeto editado pelo Daniel (administrador).", null, null],
          confirmPix: ["pix", "Pix confirmado pelo Daniel.", "Pix confirmado ✓", `O Daniel confirmou o Pix do destaque de "${it.name}".`],
        };
        const ev = EVENTOS[action];
        if (ev) {
          const decisionReason = ["approve", "reject", "requestChanges"].includes(action) ? reason : "";
          addHistory(it, ev[0], ev[1], "administrador", decisionReason || undefined);
          if (ev[2]) notifyOwner(it, ev[0], ev[2], ev[3]);
        }
        if (launchEvent) notifyLaunch(it);
        if (favUpdateEvent) notifyFavoriteUpdate(it);
        const idx = data.items.findIndex((i) => i.id === it.id);
        if (idx >= 0) data.items[idx] = it; else data.items.push(it);
        await save();
        return sendJson(res, 200, { ok: true, item: { ...it, featuredActive: featuredActive(it, now), rating: ratingOf(it.id) } });
      }

      // Etapa 11: perfil público do Daniel (editável aqui) e moderação de
      // perfil abusivo (ocultar/reexibir). Só a sessão ADM chega aqui.
      if (p === "/api/admin/profile" && req.method === "POST") {
        const b = await readBody(req);
        const slug = clean(b.slug, 60).toLowerCase() || ADMIN_SLUG;
        if (slug === ADMIN_SLUG) {
          const { fields, error } = profileFieldsFrom(b, "Daniel");
          if (error) return sendJson(res, 400, { error });
          data.adminProfile = { ...fields, slug: ADMIN_SLUG, updatedAt: now.toISOString() };
          await save();
          return sendJson(res, 200, { ok: true,
            profile: { ...adminProfile(), followers: followersCountOf("admin") } });
        }
        const found = findDeveloperBySlug(slug);
        if (!found || !found.user) return sendJson(res, 404, { error: "Perfil não encontrado." });
        if (typeof b.hidden === "boolean") {
          found.user.profile = { ...(found.user.profile || {}),
            slug: slugOf(found.user), hidden: b.hidden, updatedAt: now.toISOString() };
          await save();
          return sendJson(res, 200, { ok: true, slug, hidden: b.hidden });
        }
        return sendJson(res, 400, { error: "Ação desconhecida." });
      }

      if (p === "/api/admin/developer" && req.method === "POST") {
        const b = await readBody(req);
        const user = data.users.find((u) => u.id === b.id);
        if (!user) return sendJson(res, 404, { error: "Desenvolvedor não encontrado." });
        if (b.action === "recovery") {
          const recoveryCode = newRecoveryCode(user); await save();
          return sendJson(res, 200, { ok: true, recoveryCode, name: user.name, email: user.email });
        }
        if (b.action === "delete") {
          // Excluir a conta: por padrão os projetos ficam e passam para o Daniel
          // (dono "admin"), para nada sumir da vitrine sem ele decidir.
          // Com mode "deleteProjects", os projetos do desenvolvedor são excluídos junto.
          const mine = data.items.filter((i) => i.ownerId === user.id);
          if (b.mode === "deleteProjects") {
            data.items = data.items.filter((i) => i.ownerId !== user.id);
            for (const it of mine) { delete data.ratings[it.id]; data.reviews = (data.reviews || []).filter((r) => r.itemId !== it.id); }
          } else {
            for (const it of mine) it.ownerId = "admin";
          }
          data.notifications = data.notifications.filter((n) => n.userId !== user.id);
          data.favorites = (data.favorites || []).filter((f) => f.userId !== user.id);
          data.follows = (data.follows || []).filter((f) => f.followerId !== user.id && f.devKey !== user.id);
          // Conta excluída: publicações/comentários/curtidas/denúncias dela saem junto.
          data.communityPosts = (data.communityPosts || []).filter((x) => x.authorId !== user.id);
          for (const post of data.communityPosts) {
            post.likes = (post.likes || []).filter((x) => x !== user.id);
            post.reports = (post.reports || []).filter((x) => x.userId !== user.id);
            post.comments = (post.comments || []).filter((c) => c.authorId !== user.id);
            for (const c of post.comments) c.reports = (c.reports || []).filter((x) => x.userId !== user.id);
          }
          // Conta excluída: avaliações dela e denúncias feitas por ela saem junto.
          data.reviews = (data.reviews || []).filter((r) => r.userId !== user.id);
          for (const r of data.reviews) r.reports = (r.reports || []).filter((x) => x.userId !== user.id);
          if (b.mode === "deleteProjects") for (const it of mine) { delete data.itemStats[it.id]; dropItemStatEvents(it.id); }
          data.users = data.users.filter((u) => u.id !== user.id);
          await save();
          return sendJson(res, 200, { ok: true, projects: mine.length, mode: b.mode === "deleteProjects" ? "deleteProjects" : "keepProjects" });
        }
        if (b.action === "block" || b.action === "unblock") {
          user.blocked = b.action === "block";
          user.sessionVersion = (user.sessionVersion || 0) + 1;
          await save();
          return sendJson(res, 200, { ok: true, blocked: user.blocked });
        }
        return sendJson(res, 400, { error: "Ação desconhecida." });
      }

      if (p === "/api/admin/settings" && req.method === "POST") {
        const b = await readBody(req);
        data.settings.price7 = clean(b.price7, 30);
        data.settings.price30 = clean(b.price30, 30);
        data.settings.pixKey = clean(b.pixKey, 200);
        const vagas = Math.round(Number(b.vagas));
        if (vagas >= 1 && vagas <= 50) data.settings.vagas = vagas;
        await save();
        return sendJson(res, 200, { ok: true, settings: data.settings });
      }

      // Moderação de comentários (etapa 6): só a sessão ADM chega aqui.
      if (p === "/api/admin/review" && req.method === "POST") {
        const b = await readBody(req);
        const idx = (data.reviews || []).findIndex((r) => r.id === b.reviewId);
        if (idx < 0) return sendJson(res, 404, { error: "Comentário não encontrado." });
        const review = data.reviews[idx];
        const item = allItems().find((i) => i.id === review.itemId) || { id: review.itemId, name: review.itemId };
        if (b.action === "hide") {
          review.status = "hidden";
          review.moderation = { action: "hidden", at: now.toISOString(), by: "administrador" };
          notifyUser(review.userId, item, "comentario_oculto", "Comentário ocultado pela moderação",
            `Sua avaliação de "${item.name}" foi ocultada pelo Daniel e saiu da página e da média. Edite o texto da sua avaliação para republicar, ou exclua a avaliação.`);
        } else if (b.action === "show") {
          review.status = "visible";
          review.reports = [];
          review.moderation = { action: "shown", at: now.toISOString(), by: "administrador" };
          notifyUser(review.userId, item, "comentario_reexibido", "Comentário liberado",
            `Sua avaliação de "${item.name}" foi liberada pela moderação e voltou para a página.`);
        } else if (b.action === "dismissReports") {
          review.reports = [];
          review.moderation = { action: "reports_dismissed", at: now.toISOString(), by: "administrador" };
        } else if (b.action === "remove") {
          data.reviews.splice(idx, 1);
          notifyUser(review.userId, item, "comentario_removido", "Avaliação removida pela moderação",
            `Sua avaliação de "${item.name}" foi removida pelo Daniel. Você pode avaliar de novo com um comentário respeitoso.`);
          await save();
          return sendJson(res, 200, { ok: true, rating: ratingOf(review.itemId) });
        } else return sendJson(res, 400, { error: "Ação desconhecida." });
        await save();
        return sendJson(res, 200, { ok: true, rating: ratingOf(review.itemId) });
      }


      // Moderação da Comunidade (etapa 12): só a sessão ADM chega aqui.
      // Ocultar tira do feed e do link público; autor é avisado na central.
      if (p === "/api/admin/community" && req.method === "POST") {
        const b = await readBody(req);
        const post = (data.communityPosts || []).find((x) => x.id === b.postId);
        if (!post) return sendJson(res, 404, { error: "Publicação não encontrada." });
        const notifyAuthor = (authorId, type, title, message) => {
          if (!authorId || authorId === "admin") return;
          createNotification(authorId, { kind: "projeto", type, title, message,
            target: { kind: "community", id: post.id } });
        };
        if (b.commentId) {
          const idx = (post.comments || []).findIndex((c) => c.id === b.commentId);
          if (idx < 0) return sendJson(res, 404, { error: "Comentário não encontrado." });
          const comment = post.comments[idx];
          if (b.action === "hide") {
            comment.status = "hidden";
            comment.moderation = { action: "hidden", at: now.toISOString(), by: "administrador" };
            notifyAuthor(comment.authorId, "comunidade_comentario_oculto", "Comentário ocultado pela moderação",
              "Seu comentário na Comunidade foi ocultado pelo Daniel. Edite o texto para republicar, ou exclua o comentário.");
          } else if (b.action === "show") {
            comment.status = "visible"; comment.reports = [];
            comment.moderation = { action: "shown", at: now.toISOString(), by: "administrador" };
            notifyAuthor(comment.authorId, "comunidade_comentario_reexibido", "Comentário liberado",
              "Seu comentário na Comunidade foi liberado pela moderação e voltou para a publicação.");
          } else if (b.action === "dismissReports") {
            comment.reports = [];
            comment.moderation = { action: "reports_dismissed", at: now.toISOString(), by: "administrador" };
          } else if (b.action === "remove") {
            post.comments = post.comments.filter((c) => c.id !== comment.id && c.parentId !== comment.id);
            notifyAuthor(comment.authorId, "comunidade_comentario_removido", "Comentário removido pela moderação",
              "Seu comentário na Comunidade foi removido pelo Daniel. Você pode comentar de novo com respeito.");
          } else return sendJson(res, 400, { error: "Ação desconhecida." });
          await save();
          return sendJson(res, 200, { ok: true });
        }
        if (b.action === "hide") {
          post.status = "hidden";
          post.moderation = { action: "hidden", at: now.toISOString(), by: "administrador" };
          notifyAuthor(post.authorId, "comunidade_publicacao_oculta", "Publicação ocultada pela moderação",
            "Sua publicação na Comunidade foi ocultada pelo Daniel e saiu do feed. Edite o conteúdo para republicar, ou exclua a publicação.");
        } else if (b.action === "show") {
          post.status = "visible"; post.reports = [];
          post.moderation = { action: "shown", at: now.toISOString(), by: "administrador" };
          notifyAuthor(post.authorId, "comunidade_publicacao_reexibida", "Publicação liberada",
            "Sua publicação na Comunidade foi liberada pela moderação e voltou para o feed.");
        } else if (b.action === "dismissReports") {
          post.reports = [];
          post.moderation = { action: "reports_dismissed", at: now.toISOString(), by: "administrador" };
        } else if (b.action === "remove") {
          data.communityPosts = data.communityPosts.filter((x) => x.id !== post.id);
          data.notifications = data.notifications.filter((n) =>
            !(n.target && n.target.kind === "community" && n.target.id === post.id));
          notifyAuthor(post.authorId, "comunidade_publicacao_removida", "Publicação removida pela moderação",
            "Sua publicação na Comunidade foi removida pelo Daniel. Você pode publicar de novo seguindo as regras de respeito.");
        } else return sendJson(res, 400, { error: "Ação desconhecida." });
        await save();
        return sendJson(res, 200, { ok: true });
      }

      // Comunicados administrativos (etapa 10): só a sessão ADM chega aqui.
      if (p === "/api/admin/announcement" && req.method === "POST") {
        const b = await readBody(req);
        const title = clean(b.title, 120), message = clean(b.message, 1000);
        const audience = b.audience === "desenvolvedores" ? "desenvolvedores" : "todos";
        let link = clean(b.link, 300);
        if (!title || !message)
          return sendJson(res, 400, { error: "Escreva o título e o texto do comunicado." });
        if (link) {
          // Link opcional só interno: caminho do próprio MUNDO APP.
          const internal = /^\/[^\s]*$/.test(link) && !link.startsWith("//");
          const ownHost = PUBLIC_HOSTS.some((h) => link.startsWith(`https://${h}/`) || link === `https://${h}`);
          if (!internal && !ownHost)
            return sendJson(res, 400, { error: "O link do comunicado precisa ser interno, começando com / (ex.: /projeto/nome-do-jogo)." });
          if (ownHost) { try { link = new URL(link).pathname; } catch (e) { link = "/"; } }
        }
        const recipients = announcementAudience(audience);
        const ann = {
          id: "ann-" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex"),
          title, message, link, audience,
          recipients: recipients.length, createdAt: now.toISOString(),
        };
        if (!Array.isArray(data.announcements)) data.announcements = [];
        data.announcements.push(ann);
        if (data.announcements.length > 100) data.announcements = data.announcements.slice(-100);
        let sent = 0;
        for (const user of recipients) {
          if (createNotification(user.id, { kind: "comunicados", type: "comunicado",
            title, message, target: link ? { kind: "url", url: link } : { kind: "panel" },
            dedupeKey: `ann:${ann.id}` })) sent++;
        }
        await save();
        return sendJson(res, 200, { ok: true, sent, announcement: ann });
      }

      if (p === "/api/admin/report" && req.method === "POST") {
        const b = await readBody(req);
        const rep = data.reports.find((r) => r.id === b.id);
        if (!rep) return sendJson(res, 404, { error: "Reporte não encontrado." });
        rep.status = b.status === "resolvido" ? "resolvido" : "aberto";
        await save();
        return sendJson(res, 200, { ok: true });
      }

      if (p === "/api/admin/password" && req.method === "POST") {
        const b = await readBody(req);
        const pass = String(b.password || "");
        if (pass.length < 6) return sendJson(res, 400, { error: "A nova senha precisa de pelo menos 6 caracteres." });
        data.admin.salt = crypto.randomBytes(16).toString("hex");
        data.admin.passHash = hashPass(pass, data.admin.salt);
        data.admin.sessionVersion = (data.admin.sessionVersion || 0) + 1;
        await save();
        setAdminCookie(req, res);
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
        data = normalizeData(incoming);
        data.secret = secret;
        await save();
        return sendJson(res, 200, { ok: true });
      }
      return sendJson(res, 404, { error: "Rota não encontrada." });
    }

    // ----- Páginas (MUNDO APP, página do projeto, perfil e ADM) -----
    const projectRoute = p.match(/^\/projeto\/([^/]+)\/?$/);
    const devRoute = p.match(/^\/dev\/([^/]+)\/?$/);
    const communityRoute = p === "/comunidade" || p === "/comunidade/";
    const communityPostRoute = p.match(/^\/comunidade\/([^/]+)\/?$/);
    if (p === "/" || p === "/adm" || p === "/index.html" || projectRoute || devRoute || communityRoute || communityPostRoute) {
      let html = indexHtml();
      const origin = publicOrigin(req);
      html = html.replaceAll("__ORIGIN__", origin);
      // Prévia de compartilhamento da página individual: título, descrição e
      // capa do próprio projeto. Só para aprovado/não pausado; nos demais
      // casos fica a capa geral do MUNDO APP e o app mostra "não disponível".
      const wantedId = projectRoute ? decodeURIComponent(projectRoute[1]) : url.searchParams.get("item");
      const proj = wantedId && p !== "/adm" ? publicProject(wantedId, now) : null;
      // Etapa 11: prévia do perfil público (nome, apresentação e
      // banner/foto/logo). Perfil oculto/bloqueado/inexistente mantém a
      // capa geral e o app mostra "perfil não encontrado".
      let devMeta = null;
      if (devRoute) {
        const found = findDeveloperBySlug(decodeURIComponent(devRoute[1]));
        if (found && !(found.user && found.user.blocked) && !found.profile.hidden) {
          const prof = found.profile;
          devMeta = {
            title: prof.displayName + " — MUNDO APP",
            desc: String(prof.bio || ("Jogos e aplicativos de " + prof.displayName + " no MUNDO APP. Descubra. Jogue. Explore."))
              .replace(/\s+/g, " ").trim().slice(0, 200),
            pageUrl: origin + "/dev/" + encodeURIComponent(prof.slug),
            image: [prof.banner, prof.photo, prof.logo].find((v) => isUrl(v)) || (origin + "/capa.png"),
          };
        }
      }
      // Etapa 12: prévia da publicação da Comunidade (só visível; oculta ou
      // inexistente mantém a capa geral e o app mostra "não encontrada").
      let communityMeta = null;
      if (communityPostRoute) {
        const post = (data.communityPosts || []).find((x) => x.id === decodeURIComponent(communityPostRoute[1]));
        if (post && communityPostVisible(post, "", false)) {
          const author = communityAuthor(post.authorId);
          const card = communityProjectCard(post, now);
          communityMeta = {
            title: (author ? author.name : "Comunidade") + " na Comunidade — MUNDO APP",
            desc: String(post.text || (card ? "Compartilhou " + card.name + " no MUNDO APP." : "Publicação da Comunidade do MUNDO APP."))
              .replace(/\s+/g, " ").trim().slice(0, 200),
            pageUrl: origin + "/comunidade/" + encodeURIComponent(post.id),
            image: isUrl(post.image) ? post.image : (card && isUrl(card.cover) ? card.cover : (origin + "/capa.png")),
          };
        }
      } else if (communityRoute) {
        communityMeta = {
          title: "Comunidade — MUNDO APP",
          desc: "Novidades dos desenvolvedores e da comunidade do MUNDO APP. Descubra. Jogue. Explore.",
          pageUrl: origin + "/comunidade",
          image: origin + "/capa.png",
        };
      }
      const meta = communityMeta || (proj ? {
        title: proj.name + " — MUNDO APP",
        desc: String(proj.desc || DESC).replace(/\s+/g, " ").trim().slice(0, 200) || DESC,
        pageUrl: origin + "/projeto/" + encodeURIComponent(proj.id),
        image: isUrl(proj.cover) ? proj.cover : (origin + "/capa.png"),
      } : devMeta);
      if (meta) {
        const escAttr = (v) => String(v == null ? "" : v).replace(/[&<>"]/g,
          (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"' : "&quot;" }[c]));
        const title = meta.title, desc = meta.desc, pageUrl = meta.pageUrl, image = meta.image;
        html = html
          .replace(/<title>[^<]*<\/title>/, `<title>${escAttr(title)}</title>`)
          .replace(/(<meta name="description" content=")[^"]*(")/, `$1${escAttr(desc)}$2`)
          .replace(/(<meta property="og:type" content=")[^"]*(")/, "$1website$2")
          .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${escAttr(title)}$2`)
          .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${escAttr(desc)}$2`)
          .replace(/(<meta property="og:url" content=")[^"]*(")/, `$1${escAttr(pageUrl)}$2`)
          .replace(/(<meta property="og:image" content=")[^"]*(")/, `$1${escAttr(image)}$2`)
          .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${escAttr(title)}$2`)
          .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${escAttr(desc)}$2`)
          .replace(/(<meta name="twitter:image" content=")[^"]*(")/, `$1${escAttr(image)}$2`)
          .replace("</head>", `<link rel="canonical" href="${escAttr(pageUrl)}">\n</head>`);
      }
      return send(res, 200, html, "text/html; charset=utf-8");
    }
    return send(res, 404, "Página não encontrada.");
  } catch (e) {
    console.error(e);
    return sendJson(res, 500, { error: "Erro no servidor. Tente de novo." });
  }
});

const port = process.env.PORT || 3000;
if (require.main === module) {
  initStorage()
    .then((mode) => server.listen(port, () => console.log(`${TITLE} ouvindo na porta ${port} (armazenamento: ${mode})`)))
    .catch((e) => {
      // Com DATABASE_URL configurada, nunca servir com armazenamento temporário
      // por engano: isso apagaria a senha/contas no próximo reinício.
      console.error("Falha ao abrir o banco permanente:", e.code || "", e.message);
      process.exit(1);
    });
}
module.exports = { prepareDatabaseUrl, videoEmbed, lastUpdateOf, spDateKey, buildStatistics };
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, async () => {
    server.close();
    try { await saveQueue; if (dbPool) await dbPool.end(); } catch (e) { /* encerrando */ }
    process.exit(0);
  });
}
