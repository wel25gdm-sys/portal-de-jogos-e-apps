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
const zlib = require("zlib");
const coverBase64 = require("./cover");
const icons = require("./icons");
const admIcons = require("./adm-icons");
const logoBase64 = require("./logo");
const seedCovers = require("./seed-covers");
const raposaMedia = require("./raposa-media");
const coroaMedia = require("./coroa-media");
const barberMedia = require("./barber-media");
const manuMedia = require("./manu-media");
const siteproMedia = require("./sitepro-media");
let webpush = null;
try { webpush = require("web-push"); } catch (e) { webpush = null; }

const TITLE = "MUNDO APP";
const DESC = "🎮📱 Descubra jogos grátis e apps úteis direto no celular! Vitrine rápida, lançamentos e destaques em um só lugar. ✨🚀";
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
const admIcon192 = Buffer.from(admIcons.admIcon192, "base64");
const admIcon512 = Buffer.from(admIcons.admIcon512, "base64");
// Capas seed servidas pelo próprio MUNDO APP (cópias otimizadas das artes
// verdadeiras): a vitrine não espera o servidor de cada jogo acordar.
const seedCoverBuffers = {
  "/capas/raposa-aventureira.jpg": Buffer.from(seedCovers.raposaAventureira, "base64"),
  "/capas/coroa-de-ouro.jpg": Buffer.from(seedCovers.coroaDeOuro, "base64"),
  "/capas/barbermaster-pro.jpg": Buffer.from(barberMedia.cover, "base64"),
  "/capas/barbermaster-pro-icon.jpg": Buffer.from(barberMedia.icon, "base64"),
  "/capas/manu-bomb-palavra-quente.jpg": Buffer.from(manuMedia.cover, "base64"),
  "/capas/manu-bomb-palavra-quente-icon.jpg": Buffer.from(manuMedia.icon, "base64"),
  "/capas/sitepro-ai.jpg": Buffer.from(siteproMedia.cover, "base64"),
  "/capas/sitepro-ai-icon.jpg": Buffer.from(siteproMedia.icon, "base64"),
};
const LOCAL_SEED_COVER = {
  "https://jogo-raposinha.onrender.com/og-cover.jpg": "/capas/raposa-aventureira.jpg?v=1",
  "https://coroa-de-ouro.onrender.com/assets/capa-oficial-v25.jpg": "/capas/coroa-de-ouro.jpg?v=1",
};
const localSeedCover = (v) => LOCAL_SEED_COVER[String(v || "")] || v;
// Imagem e vídeo que Daniel mandou em 25/12/2026 para a ficha da Raposa.
// Assets próprios otimizados; a capa/miniatura aprovada não muda.
const RAPOSA_GALLERY_IMAGE = "/midia/raposa-aventureira-voce-conhece-20261225.jpg?v=1";
const RAPOSA_VIDEO = "/vid/raposa-aventureira-apresentacao-20261225.mp4";
const raposaGalleryBuffer = Buffer.from(raposaMedia.image, "base64");
const raposaVideoBuffer = Buffer.from(raposaMedia.video, "base64");
// Imagem e vídeo que Daniel mandou em 25/12/2026 para a ficha do Coroa.
const COROA_GALLERY_IMAGE = "/midia/coroa-de-ouro-rei-jogue-agora-20261225.jpg?v=1";
const COROA_VIDEO = "/vid/coroa-de-ouro-apresentacao-20261225.mp4";
const coroaGalleryBuffer = Buffer.from(coroaMedia.image, "base64");
const coroaVideoBuffer = Buffer.from(coroaMedia.video, "base64");
// BarberMaster Pro: app do Daniel no Lovable cadastrado em 26/12/2026 com
// as imagens que ele mandou (1ª na capa composta, 2ª na galeria da ficha).
const BARBER_GALLERY_IMAGE = "/midia/barbermaster-pro-moderna-lucrativa-20261226.jpg?v=1";
const BARBER_VIDEO = "/vid/barbermaster-pro-apresentacao-20261226.mp4";
const barberGalleryBuffer = Buffer.from(barberMedia.gallery, "base64");
const barberVideoBuffer = Buffer.from(barberMedia.video, "base64");
// Manu Bomb — Palavra Quente: jogo do Daniel para a filha no Lovable,
// cadastrado em 26/12/2026 com a arte quadrada que ele mandou.
const MANU_GALLERY_IMAGE = "/midia/manu-bomb-palavra-quente-arte-20261226.jpg?v=1";
const manuGalleryBuffer = Buffer.from(manuMedia.gallery, "base64");
// SitePro AI: app do Daniel cadastrado em 26/12/2026 com as artes que ele
// mandou (1a na capa composta, outras duas na galeria da ficha).
const SITEPRO_GALLERY_1 = "/midia/sitepro-ai-transforme-ideias-20261226.jpg?v=1";
const SITEPRO_GALLERY_2 = "/midia/sitepro-ai-crie-seu-site-20261226.jpg?v=1";
const siteproGallery1Buffer = Buffer.from(siteproMedia.gallery1, "base64");
const siteproGallery2Buffer = Buffer.from(siteproMedia.gallery2, "base64");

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
    cover: "/capas/raposa-aventureira.jpg?v=1",
    icon: "", // ícone quadrado opcional (1:1); vazio = miniatura usa a capa inteira
    gallery: ["/capas/raposa-aventureira.jpg?v=1", RAPOSA_GALLERY_IMAGE],
    videoUpload: RAPOSA_VIDEO,
    raposaMedia20261225: true,
    priceType: "gratis",
    price: "",
    link: "https://jogo-raposinha.onrender.com/",
    linkType: "web",
    downloadable: false, // jogo nunca é baixável (26/12): só Jogar agora + Compartilhar
    downloadLink: "",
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
    cover: "/capas/coroa-de-ouro.jpg?v=1",
    icon: "",
    gallery: ["/capas/coroa-de-ouro.jpg?v=1", COROA_GALLERY_IMAGE],
    videoUpload: COROA_VIDEO,
    coroaMedia20261225: true,
    priceType: "gratis",
    price: "",
    link: "https://coroa-de-ouro.onrender.com/",
    linkType: "web",
    downloadable: false, // jogo nunca é baixável (26/12): só Jogar agora + Compartilhar
    downloadLink: "",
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
  {
    id: "barbermaster-pro",
    type: "app",
    name: "BarberMaster Pro",
    creator: "Daniel",
    ownerId: "admin",
    category: "Utilidades",
    desc: "Sistema completo para barbearias: agenda online, fila digital, gerenciamento de clientes, controle financeiro e fidelidade, direto no celular.",
    cover: "/capas/barbermaster-pro.jpg?v=2",
    icon: "/capas/barbermaster-pro-icon.jpg?v=1",
    gallery: ["/capas/barbermaster-pro.jpg?v=2", BARBER_GALLERY_IMAGE],
    videoUpload: BARBER_VIDEO,
    priceType: "gratis",
    price: "",
    link: "https://barbermasterpro.lovable.app",
    linkType: "web",
    downloadable: true,
    downloadLink: "https://barbermasterpro.lovable.app", // Sim por padrão (26/12): link do próprio projeto
    orientation: "Em pé",
    requirements: "Celular com navegador e internet",
    plan: "base",
    version: "1.0.0",
    publishedVersion: "1.0.0",
    everPublished: true,
    status: "approved",
    paused: false,
    featured: false,
    featuredUntil: null,
    sponsored: false,
    pixConfirmed: false,
    tested: false,
    createdAt: "2026-12-26T12:27:00.000Z",
  },
  {
    id: "manu-bomb-palavra-quente",
    type: "jogo",
    name: "Manu Bomb — Palavra Quente",
    creator: "Daniel",
    ownerId: "admin",
    category: "Infantil",
    desc: "Jogo de palavras rápido para jogar em grupo: pense rápido, responda certo e fale a palavra antes que o tempo da bomba acabe! Com missões do dia e skins para personalizar a bomba, direto no celular.",
    cover: "/capas/manu-bomb-palavra-quente.jpg?v=1",
    icon: "/capas/manu-bomb-palavra-quente-icon.jpg?v=1",
    gallery: ["/capas/manu-bomb-palavra-quente.jpg?v=1", MANU_GALLERY_IMAGE],
    priceType: "gratis",
    price: "",
    link: "https://manu-bomb-palavra-quente.lovable.app",
    linkType: "web",
    downloadable: false, // jogo nunca é baixável (26/12): só Jogar agora + Compartilhar
    downloadLink: "",
    orientation: "Em pé",
    requirements: "Celular com navegador e internet",
    plan: "base",
    version: "1.0.0",
    publishedVersion: "1.0.0",
    everPublished: true,
    status: "approved",
    paused: false,
    featured: false,
    featuredUntil: null,
    sponsored: false,
    pixConfirmed: false,
    tested: false,
    createdAt: "2026-12-26T13:49:00.000Z",
  },
  {
    id: "sitepro-ai",
    type: "app",
    name: "SitePro AI",
    creator: "Daniel",
    ownerId: "admin",
    category: "Utilidades",
    desc: "Crie sites profissionais com IA sem precisar programar: personalize do seu jeito, com loja virtual, agendamentos e divulgação, direto no celular. Crie. Edite. Divulgue!",
    cover: "/capas/sitepro-ai.jpg?v=1",
    icon: "/capas/sitepro-ai-icon.jpg?v=1",
    gallery: ["/capas/sitepro-ai.jpg?v=1", SITEPRO_GALLERY_1, SITEPRO_GALLERY_2],
    priceType: "gratis",
    price: "",
    link: "https://sitepro-ai.lovable.app",
    linkType: "web",
    downloadable: true,
    downloadLink: "https://sitepro-ai.lovable.app", // Sim por padrão (26/12): link do próprio projeto
    orientation: "Em pé",
    requirements: "Celular com navegador e internet",
    plan: "base",
    version: "1.0.0",
    publishedVersion: "1.0.0",
    everPublished: true,
    status: "approved",
    paused: false,
    featured: false,
    featuredUntil: null,
    sponsored: false,
    pixConfirmed: false,
    tested: false,
    createdAt: "2026-12-26T14:37:00.000Z",
  },
];

// Catálogo completo de categorias (pedido do Daniel em 25/12/2026), com
// emoji para Explorar/filtros/formulário. A ordem é a exibida na loja.
const CATEGORY_CATALOG = [
  { name: "Ação", emoji: "🎮" }, { name: "Aventura", emoji: "🗺️" },
  { name: "Quebra-cabeças", emoji: "🧩" }, { name: "Corrida", emoji: "🏎️" },
  { name: "Esportes", emoji: "⚽" }, { name: "RPG", emoji: "🗡️" },
  { name: "Estratégia", emoji: "🧠" }, { name: "Simulador", emoji: "🏗️" },
  { name: "Cartas", emoji: "🃏" }, { name: "Tabuleiro", emoji: "🎲" },
  { name: "Infantil", emoji: "🧸" }, { name: "Utilidades", emoji: "🛠️" },
  { name: "Educação", emoji: "📚" }, { name: "Finanças", emoji: "💰" },
  { name: "Saúde", emoji: "❤️" }, { name: "Outros", emoji: "📦" },
];
const CATEGORIES = CATEGORY_CATALOG.map((c) => c.name);
// Categorias antigas/grafias anteriores caem no catálogo novo sem perder
// projeto; desconhecida vira Outros (nunca some da loja).
const CATEGORY_ALIASES = {
  "Tabuleiros": "Tabuleiro", "Tabuleiro e cartas": "Tabuleiro",
  "Quebra-cabeça": "Quebra-cabeças", "Puzzle": "Quebra-cabeças",
  "Utilidade": "Utilidades", "Ferramentas": "Utilidades",
  "Esporte": "Esportes", "Corrida e velocidade": "Corrida",
  "Simulação": "Simulador", "Educativo": "Educação",
  "Financeiro": "Finanças", "Bem-estar": "Saúde", "Infantis": "Infantil",
};
function normalizeCategory(category) {
  const c = String(category || "").trim();
  if (CATEGORIES.includes(c)) return c;
  return CATEGORY_ALIASES[c] || "Outros";
}

// ---------- Dados persistidos (arquivo JSON) ----------
function defaultData() {
  return {
    items: [], // envios e edições (itens com id do seed substituem o seed)
    users: [], // contas de desenvolvedores (senha e código só como hash)
    ratings: {}, // legado etapa 1-5: itemId -> { deviceId: estrelas } (sem conta)
    reviews: [], // avaliações sem login de jogador (aparelho) + antigas com conta preservadas
    itemStats: {}, // itemId -> { views, clicks, seen } (contagem real, etapa 2)
    statDaily: {}, // etapa 7: "AAAA-MM-DD" -> { views, clicks, items } (quebra diária do MESMO contador)
    statMonthly: {}, // etapa 7: "AAAA-MM" -> idem, dias antigos agregados (retenção)
    notifications: [], // central de notificações (etapa 10; inclui os avisos antigos do painel)
    announcements: [], // etapa 10: comunicados administrativos enviados pelo Daniel
    appReviews: [], // avaliações DO MUNDO APP (menu ⋮), pendentes até o ADM aprovar
    pushSubscriptions: [], // assinaturas Web Push por aparelho (visitante ou criador)
    pushVapid: null, // chaves VAPID geradas uma vez e guardadas só no banco
    pushEvents: [], // deduplicação de disparos push já enviados
    uploads: {}, // imagens enviadas da galeria (capa/ícone/galeria/comprovante), no banco permanente
    adminProfile: null, // etapa 11: perfil público do Daniel (editável no ADM)
    downloadableDefault20261226: false, // migração única: publicados antigos viram Sim
    reports: [],
    settings: { price7: "", price30: "", pixKey: "", pixInstruction: "", whatsapp: "", vagas: 6 },
    admin: { passHash: null, salt: null, sessionVersion: 0 },
    secret: crypto.randomBytes(32).toString("hex"),
  };
}

// Vínculo dos dois jogos do Daniel à conta de criador dele (25/12/2026).
// A conta é identificada só pelo e-mail exato já conhecido do ADM; nenhuma
// senha é criada/definida aqui — a senha é a que o Daniel criou/criar dentro
// do app (hash no servidor). Se a conta ainda não existe, nada acontece até
// ela ser criada/logar com esse e-mail, quando o vínculo é aplicado.
// Não dá ADM à conta, não expõe o e-mail publicamente e não duplica
// projeto/perfil: só troca o dono dos seeds de "admin" para a conta,
// preservando status, destaque, métricas, avaliações e /dev/daniel.
const DANIEL_SEED_IDS = SEED.map((i) => i.id);
function isDanielCreator(user) {
  return !!(user && String(user.email || "").trim().toLowerCase() === ADMIN_EMAIL);
}
function claimDanielProjectsIn(state, user) {
  if (!user || String(user.email || "").trim().toLowerCase() !== ADMIN_EMAIL) return false;
  let changed = false;
  for (const seed of SEED) {
    const idx = state.items.findIndex((i) => i && i.id === seed.id);
    const currentOwner = idx >= 0 ? (state.items[idx].ownerId || "admin") : "admin";
    if (currentOwner === user.id) continue;
    // Só vincula o que ainda é do ADM/seed; projeto já de outro criador
    // nunca é tomado.
    if (currentOwner !== "admin") continue;
    if (idx >= 0) state.items[idx] = { ...state.items[idx], ownerId: user.id };
    else state.items.push({ ...seed, ownerId: user.id, history: [] });
    changed = true;
  }
  return changed;
}
function claimDanielProjects(user) { return claimDanielProjectsIn(data, user); }
let danielClaimNeedsSave = false; // migração feita na carga, gravar na subida
function danielCreator() { return data.users.find((u) => isDanielCreator(u)) || null; }
// Migração idempotente da mídia da Raposa enviada por Daniel (25/12/2026):
// acrescenta imagem/vídeo ao registro já existente sem apagar galeria ou
// vídeo anterior e sem tocar status/destaque/dono/métricas/avaliações.
// A marca impede repor a mídia se um dia ela for removida no painel.
function migrateRaposaMediaIn(state) {
  const item = (state.items || []).find((i) => i && i.id === "raposa-aventureira");
  if (!item || item.raposaMedia20261225) return false;
  const gallery = Array.isArray(item.gallery) ? [...new Set(item.gallery.filter(Boolean))] : [];
  if (!gallery.includes(RAPOSA_GALLERY_IMAGE)) gallery.push(RAPOSA_GALLERY_IMAGE);
  item.gallery = gallery;
  if (!item.videoUpload) item.videoUpload = RAPOSA_VIDEO;
  item.raposaMedia20261225 = true;
  return true;
}
// Mesma migração idempotente para a mídia do Coroa enviada por Daniel.
function migrateCoroaMediaIn(state) {
  const item = (state.items || []).find((i) => i && i.id === "coroa-de-ouro");
  if (!item || item.coroaMedia20261225) return false;
  const gallery = Array.isArray(item.gallery) ? [...new Set(item.gallery.filter(Boolean))] : [];
  if (!gallery.includes(COROA_GALLERY_IMAGE)) gallery.push(COROA_GALLERY_IMAGE);
  item.gallery = gallery;
  if (!item.videoUpload) item.videoUpload = COROA_VIDEO;
  item.coroaMedia20261225 = true;
  return true;
}
// Capa nova do BarberMaster Pro (26/12/2026): a composta anterior deixava
// sobras laterais enormes com a arte vertical pequena no centro. Troca
// capa/ícone/galeria no registro existente uma única vez (a marca impede
// desfazer uma troca futura feita no painel), sem tocar dono/status/métricas.
function migrateBarberCoverIn(state) {
  const item = (state.items || []).find((i) => i && i.id === "barbermaster-pro");
  if (!item || item.barberCover20261226v2) return false;
  item.cover = "/capas/barbermaster-pro.jpg?v=2";
  item.icon = "/capas/barbermaster-pro-icon.jpg?v=1";
  const gallery = (Array.isArray(item.gallery) ? item.gallery : [])
    .filter((g) => g && !/^\/capas\/barbermaster-pro\.jpg/.test(g));
  item.gallery = [item.cover, ...new Set(gallery)];
  item.barberCover20261226v2 = true;
  return true;
}
// Migração única (26/12/2026, pedido do Daniel): projetos já
// publicados/aprovados até aqui ficam baixáveis/instaláveis por padrão
// (Sim), usando o link do próprio projeto quando não há link de
// download separado válido. Roda uma vez só — a marca no estado impede
// desfazer um Não escolhido depois em envio/edição futura.
const HTTPS_LINK_RE = /^https:\/\/[^\s]+\.[^\s]+/i;
function migrateDownloadableDefaultIn(state) {
  if (state.downloadableDefault20261226) return false;
  for (const it of state.items || []) {
    if (!it || typeof it !== "object" || it.status !== "approved") continue;
    // Jogo nunca é baixável (26/12): só app entra Sim por padrão.
    if (it.type !== "app") { it.downloadable = false; it.downloadLink = ""; continue; }
    it.downloadable = true;
    if (!HTTPS_LINK_RE.test(it.downloadLink || ""))
      it.downloadLink = HTTPS_LINK_RE.test(it.link || "") ? it.link : "";
  }
  state.downloadableDefault20261226 = true;
  return true;
}
function normalizeData(raw) {
  const base = defaultData();
  const out = Object.assign(base, raw && typeof raw === "object" ? raw : {});
  out.settings = Object.assign(defaultData().settings, (raw && raw.settings) || {});
  out.admin = Object.assign(defaultData().admin, (raw && raw.admin) || {});
  if (!Array.isArray(out.users)) out.users = [];
  if (!Array.isArray(out.items)) out.items = [];
  for (const it of out.items) if (it && typeof it === "object") it.category = normalizeCategory(it.category);
  if (!Array.isArray(out.reports)) out.reports = [];
  if (!out.ratings || typeof out.ratings !== "object" || Array.isArray(out.ratings)) out.ratings = {};
  if (!Array.isArray(out.reviews)) out.reviews = [];
  if (!out.itemStats || typeof out.itemStats !== "object" || Array.isArray(out.itemStats)) out.itemStats = {};
  if (!out.statDaily || typeof out.statDaily !== "object" || Array.isArray(out.statDaily)) out.statDaily = {};
  if (!out.statMonthly || typeof out.statMonthly !== "object" || Array.isArray(out.statMonthly)) out.statMonthly = {};
  if (!Array.isArray(out.notifications)) out.notifications = [];
  out.notifications = out.notifications.filter((n) => n && typeof n === "object" && n.userId);
  if (!Array.isArray(out.appReviews)) out.appReviews = [];
  out.appReviews = out.appReviews.filter((r) => r && typeof r === "object" && r.id);
  if (!Array.isArray(out.pushSubscriptions)) out.pushSubscriptions = [];
  out.pushSubscriptions = out.pushSubscriptions.filter((x) => x && typeof x === "object" && x.endpoint && x.keys);
  if (!out.pushVapid || typeof out.pushVapid !== "object" ||
      !out.pushVapid.publicKey || !out.pushVapid.privateKey) out.pushVapid = null;
  if (!Array.isArray(out.pushEvents)) out.pushEvents = [];
  out.pushEvents = out.pushEvents.filter((x) => x && x.key).slice(-1000);
  if (!out.uploads || typeof out.uploads !== "object" || Array.isArray(out.uploads)) out.uploads = {};
  for (const [id, up] of Object.entries(out.uploads)) {
    if (!up || typeof up !== "object" || typeof up.data !== "string" ||
        !["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm", "video/quicktime"].includes(up.mime)) delete out.uploads[id];
  }
  if (!Array.isArray(out.announcements)) out.announcements = [];
  out.announcements = out.announcements.filter((a) => a && typeof a === "object" && a.id);
  if (!out.adminProfile || typeof out.adminProfile !== "object" || Array.isArray(out.adminProfile))
    out.adminProfile = null;
  // Limpeza (25/12/2026): a Comunidade/feed social foi removida a pedido
  // do Daniel para manter o foco de loja. Apaga só os registros exclusivos
  // dela (publicações/curtidas/comentários sociais/denúncias sociais,
  // notificações sociais e a preferência dela), inclusive vindos de backup
  // antigo. Contas de criador, projetos, avaliações e perfis ficam.
  delete out.communityPosts;
  // Limpeza (25/12/2026, decisão do Daniel): zero conta de jogador, zero
  // biblioteca pessoal e zero login para visitante. Apaga só registros
  // exclusivos de jogador (favoritos, seguidores, categorias favoritas e
  // notificações/preferências de jogador), inclusive de backup antigo.
  // Contas viram só de criador; avisos dos próprios projetos e comunicados
  // aos criadores ficam. Avaliações antigas são preservadas.
  delete out.favorites;
  delete out.follows;
  const PLAYER_NOTIF_KINDS = ["comunidade", "lancamentos", "favoritos", "categorias", "seguindo"];
  out.notifications = out.notifications.filter((n) =>
    !PLAYER_NOTIF_KINDS.includes(n.kind) &&
    !String(n.type || "").startsWith("comunidade_") &&
    n.type !== "lancamento" && n.type !== "favorito_atualizado" &&
    !(n.target && n.target.kind === "community") &&
    !(n.target && n.target.kind === "url" && /^\/comunidade(\/|$)/.test(String(n.target.url || ""))));
  for (const u of out.users) {
    if (!u || typeof u !== "object") continue;
    delete u.favoriteCategories;
    if (u.notificationPreferences && typeof u.notificationPreferences === "object") {
      for (const k of PLAYER_NOTIF_KINDS) delete u.notificationPreferences[k];
    }
  }
  for (const a of out.announcements) {
    if (a && /^\/comunidade(\/|$)/.test(String(a.link || ""))) a.link = "/";
  }
  if (!out.secret) out.secret = base.secret;
  // Conta do Daniel já existente: vincula os dois jogos a ela na carga
  // (deploy/backup restaurado), sem esperar novo login.
  const danielUser = out.users.find((u) => u && typeof u === "object" &&
    String(u.email || "").trim().toLowerCase() === ADMIN_EMAIL);
  if (danielUser && claimDanielProjectsIn(out, danielUser)) danielClaimNeedsSave = true;
  if (migrateRaposaMediaIn(out)) danielClaimNeedsSave = true;
  if (migrateCoroaMediaIn(out)) danielClaimNeedsSave = true;
  if (migrateBarberCoverIn(out)) danielClaimNeedsSave = true;
  if (migrateDownloadableDefaultIn(out)) danielClaimNeedsSave = true;
  // Jogo nunca é baixável (26/12): limpa Sim/link gravados em jogos
  // (banco ou backup antigo) sem tocar apps, métricas ou avaliações.
  for (const it of out.items) {
    if (it && typeof it === "object" && it.type !== "app" && (it.downloadable || it.downloadLink)) {
      it.downloadable = false; it.downloadLink = ""; danielClaimNeedsSave = true;
    }
  }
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
    merged.cover = localSeedCover(merged.cover);
    if (Array.isArray(merged.gallery)) merged.gallery = merged.gallery.map(localSeedCover);
    merged.category = normalizeCategory(merged.category);
    if (!merged.ownerId) merged.ownerId = "admin";
    if (!merged.version) merged.version = "1.0.0";
    if (typeof merged.video !== "string") merged.video = "";
    if (typeof merged.icon !== "string") merged.icon = "";
    if (typeof merged.pixProofImage !== "string") merged.pixProofImage = "";
    if (!Array.isArray(merged.history)) merged.history = [];
    if (merged.type !== "app") { merged.downloadable = false; merged.downloadLink = ""; }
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
// Avaliação de projeto: nova/editada entra "pending" e só aparece/conta
// após aprovação da administração. Antigas sem status/"visible" já são
// aprovadas e continuam publicadas.
function reviewApproved(r) {
  return !["pending", "rejected", "hidden"].includes(r.status);
}
function visibleReviews(id) {
  return (data.reviews || []).filter((r) => r.itemId === id && reviewApproved(r));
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
// Avaliação sem login de jogador: a identidade é o aparelho (deviceId do
// navegador, guardado só como hash). Avaliações antigas com conta continuam
// valendo e o dono logado como criador reconhece a própria.
function deviceHashOf(device) {
  const d = String(device || "").trim().slice(0, 80);
  return d.length >= 8
    ? crypto.createHash("sha256").update("mundo-review:" + d).digest("hex") : "";
}
function reviewIsMine(r, user, deviceHash) {
  return !!((user && r.userId === user.id) ||
    (deviceHash && r.deviceHash === deviceHash));
}
function publicReview(r, user, deviceHash) {
  const reply = r.reply && r.reply.text && r.reply.status !== "hidden" ? {
    text: r.reply.text,
    authorName: r.reply.authorName || "Criador",
    createdAt: r.reply.createdAt,
    updatedAt: r.reply.updatedAt || r.reply.createdAt,
    edited: !!r.reply.edited,
    reportedByMe: (r.reply.reports || []).some((x) =>
      (user && x.userId === user.id) || (deviceHash && x.deviceHash === deviceHash)),
  } : null;
  return {
    id: r.id, itemId: r.itemId, name: r.userName || "Visitante do MUNDO APP",
    stars: r.stars, comment: r.comment || "",
    createdAt: r.createdAt, updatedAt: r.updatedAt || r.createdAt,
    edited: !!r.edited,
    mine: reviewIsMine(r, user, deviceHash),
    reportedByMe: (r.reports || []).some((x) =>
      (user && x.userId === user.id) || (deviceHash && x.deviceHash === deviceHash)),
    reply,
  };
}
// Avaliações DO MUNDO APP (menu ⋮): separadas das avaliações de projeto.
// Entram Pendentes e só aparecem para o público após aprovação manual do
// ADM. Uma por aparelho (editável pelo mesmo aparelho; editar volta para
// Pendente para nova aprovação).
function appReviewIsMine(r, user, deviceHash) {
  return !!((user && r.userId === user.id) ||
    (deviceHash && r.deviceHash === deviceHash));
}
function publicAppReview(r) {
  return { id: r.id, name: r.name || "Visitante do MUNDO APP", stars: r.stars,
    comment: r.comment || "", createdAt: r.createdAt,
    updatedAt: r.updatedAt || r.createdAt, edited: !!r.edited };
}
function appRatingSummary() {
  const approved = (data.appReviews || []).filter((r) => r.status === "approved");
  if (!approved.length) return { avg: null, count: 0 };
  const avg = approved.reduce((a, r) => a + r.stars, 0) / approved.length;
  return { avg: Math.round(avg * 10) / 10, count: approved.length };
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
const NOTIF_KINDS = ["comunicados", "projeto"]; // só criador: comunicados e avisos dos próprios projetos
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
  // Aprovação é retorno essencial do criador (banner na Área do criador):
  // gera mesmo se a preferência de avisos estiver desligada. Push continua
  // só para PWA instalado com permissão, sem duplicar.
  if (!opts.force && !notifPrefsOf(user)[kind]) return null; // preferência desligada não gera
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
// Sem conta de jogador não há aviso de lançamento/favorito/categoria/
// seguindo: o sino vive só na Área do criador (projetos + comunicados).
function announcementAudience() {
  // Comunicados vão só para contas de criador (todas as contas são de criador).
  return data.users.filter((u) => !u.blocked && notifPrefsOf(u).comunicados);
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
  // Lista branca (blindagem 25/12/2026): visitante só recebe campos
  // públicos, um a um. Contato, comprovante Pix, dono, histórico, decisão,
  // hash/código de acompanhamento e qualquer campo interno novo nunca
  // vazam por esquecimento de remover da lista negra.
  const embed = videoEmbed(it.video);
  const publishedAt = publishedAtOf(it);
  const dev = devInfoOf(it);
  return {
    id: it.id, type: it.type, name: it.name, creator: it.creator,
    category: it.category, desc: it.desc, cover: it.cover, icon: it.icon || "",
    gallery: Array.isArray(it.gallery) ? it.gallery : [],
    priceType: it.priceType, price: it.price, link: it.link,
    linkType: it.linkType, orientation: it.orientation,
    downloadable: !!(it.type === "app" && it.downloadable && HTTPS_LINK_RE.test(it.downloadLink || "")),
    downloadLink: it.type === "app" && it.downloadable && HTTPS_LINK_RE.test(it.downloadLink || "") ? it.downloadLink : "",
    requirements: it.requirements, plan: it.plan,
    status: it.status, paused: !!it.paused,
    featured: !!it.featured, sponsored: !!it.sponsored,
    featuredUntil: it.featuredUntil || null,
    featuredActivatedAt: it.featuredActivatedAt || null, tested: !!it.tested,
    createdAt: it.createdAt, updatedAt: it.updatedAt || null,
    version: it.version || "1.0.0", video: embed ? it.video : "",
    videoUpload: /^\/vid\/[a-z0-9-]{8,60}\.(mp4|webm|mov)$/.test(it.videoUpload || "") ? it.videoUpload : "",
    devSlug: dev.slug, devName: dev.name,
    videoEmbed: embed || "", lastUpdate: lastUpdateOf(it), publishedAt,
    isNew: !!publishedAt && (now - new Date(publishedAt)) >= 0 && (now - new Date(publishedAt)) <= 30 * 86400000,
    stats: statsOf(it.id), recent: recentStatsOf(it.id, now),
    featuredActive: featuredActive(it, now), rating: ratingOf(it.id) };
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
// ---------- Etapa 11: Perfil Público dos Desenvolvedores ----------
// Cada conta tem uma página pública /dev/<slug> (o Daniel, dono da loja,
// tem /dev/daniel, editável no ADM). O perfil mora na conta existente
// (user.profile) e no mesmo banco. Conta sem projeto aprovado também tem perfil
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
  // A conta de criador do Daniel usa o perfil oficial /dev/daniel.
  if (isDanielCreator(user)) return ADMIN_SLUG;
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
  // Daniel: o que ele já preencheu no ADM (Meu perfil público) continua
  // valendo como base; o que preencher na conta de criador tem prioridade.
  const base = isDanielCreator(user) ? (data.adminProfile || {}) : {};
  const pick = (k) => p[k] || base[k] || "";
  return {
    slug: slugOf(user),
    displayName: p.displayName || base.displayName || user.name,
    photo: pick("photo"), logo: pick("logo"), banner: pick("banner"),
    bio: pick("bio"),
    links: Object.assign({ instagram: "", youtube: "", tiktok: "", x: "", site: "" },
      base.links && typeof base.links === "object" ? base.links : {},
      p.links && typeof p.links === "object" ? p.links : {}),
    hidden: !!p.hidden, updatedAt: p.updatedAt || base.updatedAt || null,
  };
}
function adminProfile() {
  const p = data.adminProfile || {};
  const daniel = danielCreator();
  if (daniel) return { ...profileOf(daniel), slug: ADMIN_SLUG, hidden: false };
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
// Resolve /dev/<slug>: devolve { key, user|null, profile } ou null.
function findDeveloperBySlug(slug) {
  const wanted = String(slug || "").trim().toLowerCase();
  if (!wanted) return null;
  if (wanted === ADMIN_SLUG) {
    const daniel = danielCreator();
    if (daniel && !daniel.blocked)
      return { key: daniel.id, user: daniel, profile: profileOf(daniel) };
    return { key: "admin", user: null, profile: adminProfile() };
  }
  // Slug antigo da conta do Daniel continua abrindo o mesmo perfil.
  const user = data.users.find((u) => slugOf(u) === wanted || storedSlug(u) === wanted);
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
    isAdminProfile: key === "admin" || isDanielCreator(user),
    hidden: !!profile.hidden,
    isMe, canEdit: isMe || !!(admin && (key === "admin" || isDanielCreator(user))),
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
function profileFieldsFrom(b, fallbackName, ctx) {
  const displayName = clean(b.displayName, 60) || fallbackName;
  if (displayName.length < 2) return { error: "Escreva o nome de exibição do perfil (pelo menos 2 letras)." };
  const fields = { displayName, bio: clean(b.bio, 600), links: {} };
  const current = (ctx && ctx.current) || {};
  for (const img of ["photo", "logo", "banner"]) {
    const raw = clean(b[img], 500);
    // Imagem enviada da galeria (/img/...): só vale se for upload de perfil
    // do próprio criador (ou do ADM no perfil dele) ou a que já estava salva.
    const upId = uploadIdOf(raw);
    if (upId) {
      const up = (data.uploads || {})[upId];
      const ok = up && up.kind === "profile" &&
        ((ctx && ctx.admin) || (ctx && ctx.user && up.ownerId === ctx.user.id) ||
         current[img] === raw);
      if (!ok) return { error: "Essa imagem não pertence ao seu perfil. Envie a foto ou a capa de novo pela galeria." };
      fields[img] = raw;
      continue;
    }
    const v = httpsUrlOrEmpty(raw);
    if (v === null) {
      const label = img === "photo" ? "foto" : img === "logo" ? "logotipo" : "capa";
      return { error: `Envie a ${label} pela galeria do celular, ou deixe vazio.` };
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

// ---------- Etapa 7: estatísticas e inteligência de desempenho (ADM) ----------
// Os totais continuam sendo os contadores existentes (itemStats). A quebra
// por dia/mês (statDaily/statMonthly) é só o detalhamento datado do mesmo
// evento contado — nunca um segundo contador somado ao total. Como os
// contadores antigos não guardavam data, a série de visualizações/cliques
// começa quando esta etapa entra no ar; passado não é inventado. Usuários,
// projetos e avaliações usam as datas reais já gravadas.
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
  const visibleReviews = (data.reviews || []).filter(reviewApproved);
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
  };
  // Rankings reais (só quem tem número > 0; nota sem avaliação não entra).
  const rankBase = (id, value, extra) => {
    const it = byId.get(id);
    return it ? { id, name: it.name, cover: it.cover, icon: it.icon || "", type: it.type, status: it.status,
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
    if (!buckets.has(key)) buckets.set(key, { key, usuarios: 0, projetos: 0, visualizacoes: 0, cliques: 0, avaliacoes: 0 });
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
    rankings: { visualizacoes: ranking("views"), cliques: ranking("clicks"), avaliacoes: rankingAvaliacoes },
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
function notifyOwner(item, type, title, message, opts) {
  if (!item.ownerId || item.ownerId === "admin") return null;
  return createNotification(item.ownerId, { kind: "projeto", type, title, message, item,
    target: { kind: "panel" }, ...(opts || {}) });
}

// ---------- Web Push (PWA instalado + permissão do celular) ----------
// Dois públicos 100% separados, sem aprovação manual para disparar:
//  - visitante instalado (audience "visitor"): só novidades públicas do
//    catálogo (projeto novo aprovado, destaque público novo);
//  - criador logado instalado (audience "creator" + userId): só avisos
//    privados dos PRÓPRIOS projetos. Um nunca recebe o aviso do outro.
// As chaves VAPID nascem uma vez e ficam só no banco permanente (ou nas
// variáveis de ambiente, se existirem): nunca em código, backup ou chat.
function vapidKeys() {
  const envPub = process.env.VAPID_PUBLIC_KEY, envPriv = process.env.VAPID_PRIVATE_KEY;
  if (envPub && envPriv) return { publicKey: envPub, privateKey: envPriv };
  return data.pushVapid;
}
async function ensureVapid() {
  if (!webpush) return null;
  if (vapidKeys()) return vapidKeys();
  data.pushVapid = webpush.generateVAPIDKeys();
  await save();
  return data.pushVapid;
}
function pushConfigured() {
  const keys = vapidKeys();
  if (!webpush || !keys) return false;
  try {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:contato@mundo-app.onrender.com",
      keys.publicKey, keys.privateKey);
    return true;
  } catch (e) { return false; }
}
// Dispara sem travar a ação principal: quem chama não aguarda e falha de
// push nunca derruba aprovação/avaliação. Assinatura expirada (404/410)
// é removida. O mesmo evento nunca dispara duas vezes (pushEvents).
async function sendPush(opts) {
  try {
    if (!opts || !opts.eventKey) return { sent: 0 };
    if ((data.pushEvents || []).some((x) => x.key === opts.eventKey)) return { sent: 0, deduped: true };
    const targets = (data.pushSubscriptions || []).filter((sub) =>
      opts.audience === "creator"
        ? sub.audience === "creator" && sub.userId && sub.userId === opts.userId
        : sub.audience === "visitor" && !sub.userId);
    if (!targets.length) return { sent: 0 };
    if (!pushConfigured()) return { sent: 0 };
    const payload = JSON.stringify({
      title: opts.title || "MUNDO APP", body: opts.body || "",
      url: typeof opts.url === "string" && opts.url.startsWith("/") ? opts.url : "/",
      tag: opts.eventKey.slice(0, 120),
    });
    let sent = 0;
    const dead = new Set();
    await Promise.all(targets.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys }, payload,
          { TTL: 86400, urgency: "normal" });
        sent++;
      } catch (e) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) dead.add(sub.endpoint);
        else console.error("Push falhou:", (e && e.statusCode) || "", (e && e.message) || "");
      }
    }));
    if (dead.size) data.pushSubscriptions = data.pushSubscriptions.filter((x) => !dead.has(x.endpoint));
    if (sent > 0 || dead.size) {
      data.pushEvents.push({ key: opts.eventKey, at: new Date().toISOString() });
      if (data.pushEvents.length > 1000) data.pushEvents = data.pushEvents.slice(-1000);
      await save();
    }
    return { sent };
  } catch (e) {
    console.error("Push falhou:", (e && e.message) || e);
    return { sent: 0 };
  }
}
function queuePush(opts) { sendPush(opts).catch(() => {}); }
function pushPublicNewProject(item) {
  queuePush({ audience: "visitor", eventKey: "public:new:" + item.id,
    title: "Novidade no MUNDO APP 🎉",
    body: `"${item.name}" acabou de entrar na vitrine. Toque para conhecer!`,
    url: "/projeto/" + encodeURIComponent(item.id) });
}
function pushPublicFeatured(item) {
  const stamp = item.featuredUntil || item.featuredActivatedAt || "";
  queuePush({ audience: "visitor", eventKey: "public:featured:" + item.id + ":" + stamp,
    title: "Novo destaque no MUNDO APP ⭐",
    body: `"${item.name}" entrou para os destaques. Toque para ver!`,
    url: "/projeto/" + encodeURIComponent(item.id) });
}
function pushCreator(item, eventKey, title, body) {
  if (!item || !item.ownerId || item.ownerId === "admin") return;
  queuePush({ audience: "creator", userId: item.ownerId, eventKey,
    title, body, url: "/" });
}
// Destaque perto de vencer: avisa o dono 1 dia antes, uma única vez por
// validade (in-app + push). Roda de tempos em tempos e na abertura da
// vitrine (com trava de 1h), sem depender de aprovação do ADM.
let lastExpiryCheck = 0;
async function checkFeaturedExpiry(force) {
  const nowMs = Date.now();
  if (!force && nowMs - lastExpiryCheck < 60 * 60 * 1000) return;
  lastExpiryCheck = nowMs;
  let changed = false;
  for (const item of allItems()) {
    if (!item.sponsored || item.status !== "approved" || item.paused || !item.featuredUntil) continue;
    const until = new Date(item.featuredUntil).getTime();
    if (!(until > nowMs && until - nowMs <= 24 * 60 * 60 * 1000)) continue;
    if (item.featuredExpiryNotifiedFor === item.featuredUntil) continue;
    if (!item.ownerId || item.ownerId === "admin") continue;
    const stored = data.items.find((i) => i.id === item.id);
    if (stored) { stored.featuredExpiryNotifiedFor = item.featuredUntil; changed = true; }
    const when = new Date(item.featuredUntil).toLocaleDateString("pt-BR",
      { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });
    createNotification(item.ownerId, { kind: "projeto", type: "destaque_vencendo",
      title: "Seu destaque vence amanhã ⏰",
      message: `O destaque de "${item.name}" vence em ${when}. Para continuar no carrossel, peça um novo destaque na Área do criador.`,
      item, target: { kind: "panel" },
      dedupeKey: "destaque-vencendo:" + item.id + ":" + item.featuredUntil });
    pushCreator(item, "creator:featured-expiring:" + item.id + ":" + item.featuredUntil,
      "Seu destaque vence amanhã ⏰",
      `O destaque de "${item.name}" vence em ${when}. Toque para renovar na Área do criador.`);
  }
  if (changed) await save().catch(() => {});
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
const etagOf = (buf) => '"' + crypto.createHash("sha1").update(buf).digest("hex").slice(0, 20) + '"';
function send(res, code, body, type, opts) {
  opts = opts || {};
  let buf = Buffer.isBuffer(body) ? body : Buffer.from(body);
  const headers = { "Content-Type": type || "text/plain; charset=utf-8",
    "Cache-Control": opts.cache || "no-store" };
  const req = res.req;
  if (opts.etag !== false && code === 200 && req && (req.method === "GET" || req.method === "HEAD")) {
    headers.ETag = opts.etagValue || etagOf(buf);
    if (String(req.headers["if-none-match"] || "").includes(headers.ETag)) {
      res.writeHead(304, headers);
      return res.end();
    }
  }
  // Compressão gzip de texto/JSON/JS/HTML (app.js cai de ~208KB p/ ~50KB).
  const compressible = /text\/|javascript|json|svg|manifest/.test(headers["Content-Type"]);
  if (compressible && buf.length > 1024 && req &&
      /\bgzip\b/.test(String(req.headers["accept-encoding"] || ""))) {
    buf = opts.gzipped || zlib.gzipSync(buf, { level: 6 });
    headers["Content-Encoding"] = "gzip";
    headers.Vary = "Accept-Encoding";
  }
  headers["Content-Length"] = buf.length;
  res.writeHead(code, headers);
  res.end(req && req.method === "HEAD" ? undefined : buf);
}
function sendJson(res, code, obj, opts) { send(res, code, JSON.stringify(obj), "application/json; charset=utf-8", opts); }
function readBody(req, maxBytes) {
  const limit = maxBytes || 2_000_000;
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0, done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    req.on("data", (c) => {
      size += c.length;
      if (size > limit) { finish({ _tooLarge: true }); req.destroy(); return; }
      chunks.push(c);
    });
    req.on("end", () => {
      try { finish(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); }
      catch (e) { finish({}); }
    });
    req.on("error", () => finish({}));
  });
}
const clean = (v, max) => String(v == null ? "" : v).trim().slice(0, max || 500);
const isUrl = (v) => /^https?:\/\/[^\s]+\.[^\s]+/i.test(v || "");
const isCoverUrl = (v) => isUrl(v) || /^\/capas\/[a-z0-9-]+\.jpg(\?v=\d+)?$/.test(v || "") ||
  /^\/img\/[a-z0-9-]{8,60}\.(jpg|png|webp)$/.test(v || "");

// ---------- Upload de imagens da galeria do celular ----------
// A imagem é comprimida no aparelho e guardada no banco permanente (mesmo
// estado JSONB do backup). A rota /img/<id> só libera para o público quando
// a imagem pertence a projeto aprovado e ativo; pendente/pausado só o dono
// ou a administração veem. Comprovante Pix nunca é público.
const UPLOAD_MAX_BYTES = 900 * 1024;
// Arquivo original da imagem (antes da otimização no aparelho): até 5 MB,
// só JPG/PNG/WEBP. O servidor confere o tipo real do que foi guardado e
// o tamanho/formato originais declarados pelo cliente.
const IMAGE_ORIGINAL_MAX_BYTES = 5 * 1024 * 1024;
// Quota por conta: 60 MB (subiu de 30 MB para caber um vídeo de até
// 25 MB + capa/galeria/perfil; o banco permanente é o limite real).
const UPLOAD_OWNER_MAX_BYTES = 60 * 1024 * 1024;
function uploadIdOf(ref) {
  const m = String(ref || "").match(/^\/(?:img|vid|proof)\/([a-z0-9-]{8,60})\.(jpg|png|webp|mp4|webm|mov|pdf)$/);
  return m ? m[1] : "";
}
function imageKindOf(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (buf.length > 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return "";
}
function imageDimensions(buf, mime) {
  try {
    if (mime === "image/png" && buf.length >= 24)
      return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
    if (mime === "image/jpeg") {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        const marker = buf[i + 1];
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
          return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
        const len = buf.readUInt16BE(i + 2);
        if (len < 2) break;
        i += 2 + len;
      }
    }
    if (mime === "image/webp" && buf.length >= 30) {
      const fmt = buf.subarray(12, 16).toString("ascii");
      if (fmt === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
      if (fmt === "VP8L") {
        const bits = buf.readUInt32LE(21);
        return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >> 14) & 0x3fff) };
      }
      if (fmt === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
    }
  } catch (e) { /* dimensão ilegível: tamanho em bytes continua valendo */ }
  return null;
}
function parseUploadedImage(dataUrl) {
  const m = String(dataUrl || "").match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!m) return { error: "Escolha uma imagem JPG, PNG ou WebP da galeria do celular." };
  let buf;
  try { buf = Buffer.from(m[2].replace(/\s/g, ""), "base64"); } catch (e) { buf = Buffer.alloc(0); }
  if (!buf.length) return { error: "Não consegui ler essa imagem. Tente outra foto da galeria." };
  if (buf.length > UPLOAD_MAX_BYTES)
    return { error: "Essa imagem ficou grande demais mesmo depois de otimizar (limite de 900 KB). Escolha uma foto menor." };
  const mime = imageKindOf(buf);
  if (!mime || mime !== m[1])
    return { error: "Esse arquivo não é uma imagem JPG, PNG ou WebP válida. Escolha uma foto da galeria." };
  const dim = imageDimensions(buf, mime);
  if (dim && (dim.w > 2400 || dim.h > 2400))
    return { error: "Essa imagem é grande demais (máximo 2400px). O app otimiza na hora de enviar; tente de novo." };
  return { buf, mime, ext: mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg" };
}
function uploadOwnerBytes(ownerId) {
  return Object.values(data.uploads || {})
    .filter((u) => u.ownerId === ownerId)
    .reduce((a, u) => a + (u.bytes || 0), 0);
}
function imageRefAllowed(ref, user, admin, current) {
  if (ref === RAPOSA_GALLERY_IMAGE)
    return !!(admin || (current && current.id === "raposa-aventureira"));
  const id = uploadIdOf(ref);
  if (!id) return isCoverUrl(ref);
  const up = (data.uploads || {})[id];
  if (!up || up.kind !== "project") return false;
  if (admin) return true;
  if (user && up.ownerId === user.id) return true;
  // Imagem que já estava no projeto (ex.: enviada pela administração)
  // continua válida na edição do dono, sem abrir upload alheio novo.
  const currentRefs = current ? [current.cover, current.icon, ...(current.gallery || [])] : [];
  return currentRefs.includes(ref);
}
function proofRefAllowed(ref, user) {
  const id = uploadIdOf(ref);
  if (!id) return !ref;
  const up = (data.uploads || {})[id];
  return !!(up && up.kind === "proof" && user && up.ownerId === user.id);
}
// Comprovante em PDF: só imagem ou PDF de verdade (assinatura %PDF-),
 // até 5 MB, guardado privado (só dono/administração abrem em /proof/).
const PROOF_PDF_MAX_BYTES = 5 * 1024 * 1024;
function parseUploadedProofPdf(dataUrl) {
  const m = String(dataUrl || "").match(/^data:application\/pdf;base64,([A-Za-z0-9+/=\s]+)$/);
  if (!m) return { error: "Escolha o comprovante em imagem (JPG/PNG/WebP) ou PDF." };
  let buf;
  try { buf = Buffer.from(m[1].replace(/\s/g, ""), "base64"); } catch (e) { buf = Buffer.alloc(0); }
  if (!buf.length || buf.subarray(0, 5).toString("ascii") !== "%PDF-")
    return { error: "Esse arquivo não é um PDF válido. Envie o comprovante em imagem ou PDF." };
  if (buf.length > PROOF_PDF_MAX_BYTES)
    return { error: "Esse PDF passou de 5 MB. Envie um comprovante menor, em imagem ou PDF." };
  return { buf, mime: "application/pdf", ext: "pdf" };
}
// WhatsApp do ADM (só ele edita): aceita DDD + número, com ou sem 55,
// e guarda só dígitos com código do país para o botão wa.me do criador.
function normalizeWhatsapp(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  const local = digits.startsWith("55") && digits.length >= 12 ? digits.slice(2) : digits;
  if (!/^\d{10,11}$/.test(local)) return null;
  const ddd = Number(local.slice(0, 2));
  if (ddd < 11 || ddd > 99) return null;
  if (local.length === 11 && local[2] !== "9") return null;
  return "55" + local;
}
function uploadedImageIsPublic(id) {
  const ref = (data.uploads || {})[id];
  if (!ref) return false;
  if (ref.kind === "profile") {
    // Avatar/capa de perfil visível é público; perfil oculto/bloqueado, não.
    const inProfile = (p) => p && [p.photo, p.logo, p.banner].some((r) => uploadIdOf(r) === id);
    if (inProfile(data.adminProfile)) return true;
    return data.users.some((u) => !u.blocked && !(u.profile && u.profile.hidden) &&
      inProfile(profileOf(u)));
  }
  if (ref.kind !== "project") return false;
  return allItems().some((it) => it.status === "approved" && !it.paused &&
    [it.cover, it.icon, ...(it.gallery || [])].some((r) => uploadIdOf(r) === id));
}

// ---------- Vídeo curto enviado da galeria (MP4/WEBM/MOV) ----------
// Sem depender de YouTube: o criador escolhe o vídeo no celular e ele fica
// no banco permanente, servido em /vid/<id> com range (seek). Limites:
// até 60 segundos e 25 MB; pendente só o dono/administração.
const VIDEO_MAX_BYTES = 25 * 1024 * 1024;
const VIDEO_MAX_SECONDS = 60;
function videoUploadIdOf(ref) {
  const m = String(ref || "").match(/^\/vid\/([a-z0-9-]{8,60})\.(mp4|webm|mov)$/);
  return m ? m[1] : "";
}
function videoDurationSeconds(buf) {
  // Lê o mvhd (timescale/duration) sem biblioteca externa; se não achar,
  // a duração já foi conferida no aparelho e o tamanho continua valendo.
  const idx = buf.indexOf(Buffer.from("mvhd"));
  if (idx < 0 || idx + 32 > buf.length) return null;
  const version = buf[idx + 4];
  try {
    if (version === 1) {
      const timescale = buf.readUInt32BE(idx + 24);
      const duration = Number(buf.readBigUInt64BE(idx + 28));
      return timescale ? duration / timescale : null;
    }
    const timescale = buf.readUInt32BE(idx + 16);
    const duration = buf.readUInt32BE(idx + 20);
    return timescale ? duration / timescale : null;
  } catch (e) { return null; }
}
function parseUploadedVideo(dataUrl) {
  const m = String(dataUrl || "").match(/^data:(video\/(?:mp4|webm|quicktime));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!m) return { error: "Escolha um vídeo MP4, WEBM ou MOV da galeria do celular." };
  let buf;
  try { buf = Buffer.from(m[2].replace(/\s/g, ""), "base64"); } catch (e) { buf = Buffer.alloc(0); }
  if (!buf.length) return { error: "Não consegui ler esse vídeo. Tente outro da galeria." };
  if (buf.length > VIDEO_MAX_BYTES)
    return { error: "Esse vídeo passou do limite de 25 MB. Grave ou escolha um vídeo mais curto (até 60 segundos) ou em qualidade menor.", status: 413 };
  // Tipo real pela assinatura do arquivo, não só pela extensão/declarado:
  // WEBM começa com o cabeçalho EBML; MP4/MOV com a caixa ftyp.
  const isWebm = buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  if (isWebm) {
    if (m[1] !== "video/webm")
      return { error: "Esse arquivo não é um vídeo MP4, WEBM ou MOV válido. Escolha um vídeo da galeria." };
    // Duração do WEBM é conferida no aparelho; aqui vale o tamanho.
    return { buf, mime: "video/webm", ext: "webm", seconds: null };
  }
  if (buf.length < 16 || buf.subarray(4, 8).toString("ascii") !== "ftyp")
    return { error: "Esse arquivo não é um vídeo MP4, WEBM ou MOV válido. Escolha um vídeo da galeria." };
  const brand = buf.subarray(8, 12).toString("ascii");
  const isMov = brand.startsWith("qt");
  const isMp4 = ["isom", "iso2", "iso5", "iso6", "avc1", "mp41", "mp42", "M4V ", "M4VP", "dash", "MSNV", "3gp"].some((b) => brand.startsWith(b.trim()));
  if (!isMov && !isMp4)
    return { error: "Esse arquivo não é um vídeo MP4, WEBM ou MOV válido. Escolha um vídeo da galeria." };
  const seconds = videoDurationSeconds(buf);
  if (seconds && seconds > VIDEO_MAX_SECONDS + 2)
    return { error: "Esse vídeo passa de 60 segundos. Escolha um vídeo mais curto para a apresentação." };
  const mime = isMov ? "video/quicktime" : "video/mp4";
  return { buf, mime, ext: isMov ? "mov" : "mp4", seconds: seconds ? Math.round(seconds) : null };
}
function videoRefAllowed(ref, user, admin, current) {
  if (ref === RAPOSA_VIDEO)
    return !!(admin || (current && current.id === "raposa-aventureira" && current.videoUpload === ref));
  if (ref === BARBER_VIDEO)
    return !!(admin || (current && current.id === "barbermaster-pro" && current.videoUpload === ref));
  const id = videoUploadIdOf(ref);
  if (!id) return !ref;
  const up = (data.uploads || {})[id];
  if (!up || up.kind !== "video") return false;
  if (admin) return true;
  if (user && up.ownerId === user.id) return true;
  return !!(current && current.videoUpload === ref);
}
function uploadedVideoIsPublic(id) {
  const ref = (data.uploads || {})[id];
  if (!ref || ref.kind !== "video") return false;
  return allItems().some((it) => it.status === "approved" && !it.paused &&
    videoUploadIdOf(it.videoUpload) === id);
}

const STATIC = {};
for (const name of ["index.html", "app.js", "sw.js", "adm-sw.js"]) {
  const buf = fs.readFileSync(path.join(__dirname, name));
  STATIC[name] = { buf, text: buf.toString("utf8"),
    gzipped: zlib.gzipSync(buf, { level: 6 }), etag: etagOf(buf) };
}
const indexHtml = () => STATIC["index.html"].text;

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#0b5ed7"/><circle cx="50" cy="46" r="27" fill="#1293e8"/><path d="M30 38c6-8 16-11 24-7-3 6-10 7-14 12-4 4-11 2-10-5zM55 58c7-3 15 1 16 7-6 6-16 6-21 1 0-4 2-7 5-8z" fill="#7ed321"/><ellipse cx="50" cy="52" rx="42" ry="13" fill="none" stroke="#ffc400" stroke-width="6" transform="rotate(-14 50 52)"/></svg>`;

function manifest(adm) {
  // ADM é aplicativo separado na instalação (id/scope/ícone próprios em
  // /adm/), mas lê e grava no MESMO servidor e banco do MUNDO APP:
  // o que o criador faz aparece no ADM e vice-versa, em tempo real.
  if (adm) return JSON.stringify({
    id: "/adm/",
    name: "ADM MUNDO APP",
    short_name: "ADM Mundo",
    description: "Painel de administração do MUNDO APP: aprovações, Pedidos Pix, avaliações e estatísticas.",
    lang: "pt-BR",
    start_url: "/adm/",
    scope: "/adm/",
    display: "standalone",
    background_color: "#084aab",
    theme_color: "#084aab",
    icons: [
      { src: "/adm/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/adm/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/adm/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  });
  return JSON.stringify({
    id: "/",
    name: TITLE,
    short_name: "MUNDO APP",
    description: DESC,
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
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
    items, appRating: appRatingSummary(),
    settings: { price7: data.settings.price7,
      price30: data.settings.price30, vagas: data.settings.vagas } }))
    .digest("hex").slice(0, 16);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const p = url.pathname;
  const now = new Date();

  try {
    // ----- Arquivos e identidade -----
    const LONG_CACHE = "public, max-age=31536000, immutable";
    const DAY_CACHE = "public, max-age=86400, stale-while-revalidate=604800";
    if (p === "/capa.png")
      return send(res, 200, cover, "image/png", { cache: url.searchParams.has("v") ? LONG_CACHE : DAY_CACHE });
    if (seedCoverBuffers[p])
      return send(res, 200, seedCoverBuffers[p], "image/jpeg",
        { cache: url.searchParams.has("v") ? LONG_CACHE : DAY_CACHE });
    if (p === "/midia/raposa-aventureira-voce-conhece-20261225.jpg")
      return send(res, 200, raposaGalleryBuffer, "image/jpeg",
        { cache: url.searchParams.has("v") ? LONG_CACHE : DAY_CACHE });
    if (p === "/midia/coroa-de-ouro-rei-jogue-agora-20261225.jpg")
      return send(res, 200, coroaGalleryBuffer, "image/jpeg",
        { cache: url.searchParams.has("v") ? LONG_CACHE : DAY_CACHE });
    if (p === "/midia/barbermaster-pro-moderna-lucrativa-20261226.jpg")
      return send(res, 200, barberGalleryBuffer, "image/jpeg",
        { cache: url.searchParams.has("v") ? LONG_CACHE : DAY_CACHE });
    if (p === "/midia/manu-bomb-palavra-quente-arte-20261226.jpg")
      return send(res, 200, manuGalleryBuffer, "image/jpeg",
        { cache: url.searchParams.has("v") ? LONG_CACHE : DAY_CACHE });
    if (p === "/midia/sitepro-ai-transforme-ideias-20261226.jpg")
      return send(res, 200, siteproGallery1Buffer, "image/jpeg",
        { cache: url.searchParams.has("v") ? LONG_CACHE : DAY_CACHE });
    if (p === "/midia/sitepro-ai-crie-seu-site-20261226.jpg")
      return send(res, 200, siteproGallery2Buffer, "image/jpeg",
        { cache: url.searchParams.has("v") ? LONG_CACHE : DAY_CACHE });
    if (p === "/icon-192.png" || p === "/icon-512.png")
      return send(res, 200, p.includes("192") ? icon192 : icon512, "image/png", { cache: DAY_CACHE });
    if (p === "/logo-mundo-app.png")
      return send(res, 200, logoWide, "image/png",
        { cache: url.searchParams.has("v") ? LONG_CACHE : DAY_CACHE });
    if (p === "/favicon.svg" || p === "/favicon.ico")
      return send(res, 200, faviconSvg, "image/svg+xml", { cache: DAY_CACHE });
    if (p === "/manifest.webmanifest")
      return send(res, 200, manifest(false), "application/manifest+json", { cache: "no-cache" });
    if (p === "/manifest-adm.webmanifest" || p === "/adm/manifest.webmanifest")
      return send(res, 200, manifest(true), "application/manifest+json", { cache: "no-cache" });
    if (p === "/adm/icon-192.png" || p === "/adm/icon-512.png")
      return send(res, 200, p.includes("192") ? admIcon192 : admIcon512, "image/png", { cache: DAY_CACHE });
    if (p === "/adm/sw.js") {
      const st = STATIC["adm-sw.js"];
      res.setHeader("Service-Worker-Allowed", "/adm/");
      return send(res, 200, st.buf, "text/javascript; charset=utf-8",
        { cache: "no-cache", gzipped: st.gzipped, etagValue: st.etag });
    }
    // Endereço do painel sempre com barra final: é o escopo do app ADM.
    if (p === "/adm") {
      res.writeHead(302, { Location: "/adm/" + (url.search || ""), "Cache-Control": "no-store" });
      return res.end();
    }
    if (p === "/app.js") {
      const st = STATIC["app.js"];
      return send(res, 200, st.buf, "text/javascript; charset=utf-8",
        { cache: url.searchParams.has("v") ? LONG_CACHE : "public, max-age=300",
          gzipped: st.gzipped, etagValue: st.etag });
    }
    if (p === "/sw.js") {
      const st = STATIC["sw.js"];
      return send(res, 200, st.buf, "text/javascript; charset=utf-8",
        { cache: "no-cache", gzipped: st.gzipped, etagValue: st.etag });
    }
    if (p === "/health") return send(res, 200, "ok");

    // Imagem enviada da galeria: pública só se o projeto está aprovado e
    // ativo; antes disso, só o dono ou a administração (sem vazar pendente).
    const imgRoute = p.match(/^\/img\/([a-z0-9-]{8,60})\.(jpg|png|webp)$/);
    if (imgRoute && (req.method === "GET" || req.method === "HEAD")) {
      const up = (data.uploads || {})[imgRoute[1]];
      if (!up) return send(res, 404, "Imagem não encontrada.");
      const user = currentDeveloper(req);
      const isPublic = uploadedImageIsPublic(imgRoute[1]);
      const allowed = isPublic || isAdmin(req) || (user && up.ownerId === user.id);
      if (!allowed) return send(res, 404, "Imagem não encontrada.");
      res.setHeader("X-Content-Type-Options", "nosniff");
      return send(res, 200, Buffer.from(up.data, "base64"), up.mime,
        { cache: isPublic ? LONG_CACHE : "private, no-store" });
    }
    // Comprovante em PDF: privado sempre — só o dono ou a administração.
    const proofRoute = p.match(/^\/proof\/([a-z0-9-]{8,60})\.pdf$/);
    if (proofRoute && (req.method === "GET" || req.method === "HEAD")) {
      const up = (data.uploads || {})[proofRoute[1]];
      if (!up || up.kind !== "proof" || up.mime !== "application/pdf")
        return send(res, 404, "Comprovante não encontrado.");
      const user = currentDeveloper(req);
      if (!isAdmin(req) && !(user && up.ownerId === user.id))
        return send(res, 404, "Comprovante não encontrado.");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Disposition", `inline; filename="${String(up.name || "comprovante.pdf").replace(/[^a-zA-Z0-9._-]/g, "_")}"`);
      return send(res, 200, Buffer.from(up.data, "base64"), "application/pdf",
        { cache: "private, no-store" });
    }
    if (p === "/api/upload" && req.method === "POST") {
      const user = currentDeveloper(req);
      const admin = isAdmin(req);
      if (!user && !admin)
        return sendJson(res, 401, { error: "Entre na sua conta de criador para enviar imagens." });
      const b = await readBody(req, 7_500_000);
      if (b._tooLarge)
        return sendJson(res, 413, { error: "Esse arquivo é grande demais. Envie uma imagem menor ou PDF de até 5 MB." });
      const kind = b.kind === "proof" ? "proof" : b.kind === "profile" ? "profile" : "project";
      if (kind === "proof" && !user)
        return sendJson(res, 401, { error: "Entre na sua conta de criador para enviar o comprovante." });
      const ownerId = user ? user.id : "admin";
      const key = "upload:" + ownerId;
      const tries = (loginTries.get(key) || []).filter((t) => Date.now() - t < 60 * 60 * 1000);
      if (tries.length >= 60)
        return sendJson(res, 429, { error: "Muitas imagens enviadas seguidas. Aguarde um pouco e tente de novo." });
      const isPdfProof = kind === "proof" && String(b.dataUrl || "").startsWith("data:application/pdf");
      if (!isPdfProof) {
        // Limite do arquivo original (antes de otimizar): JPG/PNG/WEBP
        // até 5 MB. O tipo real do guardado é conferido em parseUploadedImage.
        const origBytes = Number(b.originalBytes) || 0;
        const origType = String(b.originalType || "");
        const origName = clean(b.originalName, 120);
        if (origBytes > IMAGE_ORIGINAL_MAX_BYTES)
          return sendJson(res, 413, { error: `A imagem ${origName ? `"${origName}" ` : ""}passou do limite de 5 MB. Escolha uma foto menor.` });
        if ((origType && !/^image\/(jpeg|png|webp)$/i.test(origType)) ||
            (origName && !/\.(jpe?g|png|webp)$/i.test(origName)))
          return sendJson(res, 400, { error: "Esse arquivo não é uma imagem JPG, PNG ou WEBP. Escolha uma foto nesses formatos." });
      }
      const parsed = isPdfProof ? parseUploadedProofPdf(b.dataUrl) : parseUploadedImage(b.dataUrl);
      if (parsed.error) return sendJson(res, 400, { error: parsed.error });
      if (uploadOwnerBytes(ownerId) + parsed.buf.length > UPLOAD_OWNER_MAX_BYTES)
        return sendJson(res, 413, { error: "Você atingiu o limite de arquivos guardados nesta conta (60 MB). Remova imagens de projetos antigos ou fale com a administração." });
      const id = (isPdfProof ? "proof-" : "img-") + Date.now().toString(36) + crypto.randomBytes(6).toString("hex");
      data.uploads[id] = {
        id, ownerId, kind, mime: parsed.mime, bytes: parsed.buf.length,
        name: isPdfProof ? clean(b.name, 120) || "comprovante.pdf" : "",
        data: parsed.buf.toString("base64"), createdAt: now.toISOString(),
      };
      tries.push(Date.now()); loginTries.set(key, tries);
      await save();
      return sendJson(res, 200, { ok: true,
        url: isPdfProof ? `/proof/${id}.pdf` : `/img/${id}.${parsed.ext}`, bytes: parsed.buf.length });
    }

    // Vídeo da galeria: público só com projeto aprovado e ativo; antes
    // disso só o dono ou a administração. Range para o seek não travar.
    if ((p === RAPOSA_VIDEO || p === COROA_VIDEO || p === BARBER_VIDEO) && (req.method === "GET" || req.method === "HEAD")) {
      const buf = p === COROA_VIDEO ? coroaVideoBuffer : p === BARBER_VIDEO ? barberVideoBuffer : raposaVideoBuffer;
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Content-Type", "video/mp4");
      res.setHeader("Cache-Control", LONG_CACHE);
      const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ""));
      if (range && (range[1] || range[2])) {
        let start = range[1] ? parseInt(range[1], 10) : 0;
        let end = range[2] ? parseInt(range[2], 10) : buf.length - 1;
        if (!range[1]) { start = Math.max(0, buf.length - parseInt(range[2], 10)); end = buf.length - 1; }
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= buf.length) {
          res.setHeader("Content-Range", `bytes */${buf.length}`);
          res.writeHead(416); return res.end();
        }
        end = Math.min(end, buf.length - 1);
        res.setHeader("Content-Range", `bytes ${start}-${end}/${buf.length}`);
        res.setHeader("Content-Length", end - start + 1);
        res.writeHead(206);
        return res.end(req.method === "HEAD" ? undefined : buf.subarray(start, end + 1));
      }
      res.setHeader("Content-Length", buf.length);
      res.writeHead(200);
      return res.end(req.method === "HEAD" ? undefined : buf);
    }
    const vidRoute = p.match(/^\/vid\/([a-z0-9-]{8,60})\.(mp4|webm|mov)$/);
    if (vidRoute && (req.method === "GET" || req.method === "HEAD")) {
      const up = (data.uploads || {})[vidRoute[1]];
      if (!up || up.kind !== "video") return send(res, 404, "Vídeo não encontrado.");
      const user = currentDeveloper(req);
      const isPublic = uploadedVideoIsPublic(vidRoute[1]);
      const allowed = isPublic || isAdmin(req) || (user && up.ownerId === user.id);
      if (!allowed) return send(res, 404, "Vídeo não encontrado.");
      const buf = Buffer.from(up.data, "base64");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Accept-Ranges", "bytes");
      res.setHeader("Content-Type", up.mime);
      res.setHeader("Cache-Control", isPublic ? LONG_CACHE : "private, no-store");
      const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ""));
      if (range && (range[1] || range[2])) {
        let start = range[1] ? parseInt(range[1], 10) : 0;
        let end = range[2] ? parseInt(range[2], 10) : buf.length - 1;
        if (!range[1]) { start = Math.max(0, buf.length - parseInt(range[2], 10)); end = buf.length - 1; }
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= buf.length) {
          res.setHeader("Content-Range", `bytes */${buf.length}`);
          res.writeHead(416); return res.end();
        }
        end = Math.min(end, buf.length - 1);
        res.setHeader("Content-Range", `bytes ${start}-${end}/${buf.length}`);
        res.setHeader("Content-Length", end - start + 1);
        res.writeHead(206);
        return res.end(req.method === "HEAD" ? undefined : buf.subarray(start, end + 1));
      }
      res.setHeader("Content-Length", buf.length);
      res.writeHead(200);
      return res.end(req.method === "HEAD" ? undefined : buf);
    }
    if (p === "/api/upload-video" && req.method === "POST") {
      const user = currentDeveloper(req);
      const admin = isAdmin(req);
      if (!user && !admin)
        return sendJson(res, 401, { error: "Entre na sua conta de criador para enviar o vídeo." });
      // 25 MB em base64 viram ~33,4 MB de JSON; margem para o envelope.
      const b = await readBody(req, 36_000_000);
      if (b._tooLarge)
        return sendJson(res, 413, { error: "Esse vídeo passou do limite de 25 MB. Escolha um vídeo mais curto (até 60 segundos) ou em qualidade menor." });
      const ownerId = user ? user.id : "admin";
      const key = "upload-video:" + ownerId;
      const tries = (loginTries.get(key) || []).filter((t) => Date.now() - t < 60 * 60 * 1000);
      if (tries.length >= 20)
        return sendJson(res, 429, { error: "Muitos vídeos enviados seguidos. Aguarde um pouco e tente de novo." });
      const parsed = parseUploadedVideo(b.dataUrl);
      if (parsed.error) return sendJson(res, parsed.status || 400, { error: parsed.error });
      if (uploadOwnerBytes(ownerId) + parsed.buf.length > UPLOAD_OWNER_MAX_BYTES)
        return sendJson(res, 413, { error: "Você atingiu o limite de arquivos guardados nesta conta (60 MB). Remova vídeos/imagens de projetos antigos ou fale com a administração." });
      const id = "vid-" + Date.now().toString(36) + crypto.randomBytes(6).toString("hex");
      data.uploads[id] = {
        id, ownerId, kind: "video", mime: parsed.mime, bytes: parsed.buf.length,
        seconds: parsed.seconds, data: parsed.buf.toString("base64"), createdAt: now.toISOString(),
      };
      tries.push(Date.now()); loginTries.set(key, tries);
      await save();
      return sendJson(res, 200, { ok: true, url: `/vid/${id}.${parsed.ext}`, bytes: parsed.buf.length, seconds: parsed.seconds });
    }

    // ----- API pública -----
    if (p === "/api/catalog/version" && req.method === "GET") {
      // Etapa 8: versão leve do catálogo para a vitrine perceber projeto novo
      // aprovado sem baixar o catálogo inteiro a cada poucos segundos.
      return sendJson(res, 200, { version: catalogVersion(now) },
        { cache: "public, max-age=5, stale-while-revalidate=10" });
    }
    if (p === "/api/catalog" && req.method === "GET") {
      checkFeaturedExpiry(false).catch(() => {});
      const items = allItems()
        .filter((i) => i.status === "approved" && !i.paused)
        .map((i) => publicItem(i, now));
      const ocupadas = items.filter((i) => i.featuredActive).length;
      return sendJson(res, 200, {
        version: catalogVersion(now),
        items,
        categories: CATEGORIES,
        categoryCatalog: CATEGORY_CATALOG,
        // Chave Pix não vai para visitante: só criador logado recebe
        // (em /api/dev/projects), para pagar o destaque.
        settings: {
          price7: data.settings.price7, price30: data.settings.price30,
          vagas: data.settings.vagas,
        },
        radar: { vagas: data.settings.vagas, ocupadas, livres: Math.max(0, data.settings.vagas - ocupadas) },
        appRating: appRatingSummary(),
      }, { cache: "public, max-age=5, stale-while-revalidate=15" });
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
      const deviceHash = deviceHashOf(url.searchParams.get("device"));
      const all = visibleReviews(id).slice()
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const offset = Math.max(0, Math.round(Number(url.searchParams.get("offset")) || 0));
      const limit = Math.min(50, Math.max(1, Math.round(Number(url.searchParams.get("limit")) || 10)));
      const mine = (data.reviews || []).find((r) => r.itemId === id &&
        reviewIsMine(r, user, deviceHash)) || null;
      const admin = isAdmin(req);
      const isOwner = !!(user && item.ownerId === user.id);
      return sendJson(res, 200, {
        rating: ratingOf(id),
        commentsTotal: all.filter((r) => r.comment).length,
        reviews: all.slice(offset, offset + limit).map((r) => publicReview(r, user, deviceHash)),
        total: all.length, offset, limit,
        hasMore: offset + limit < all.length,
        myReview: mine ? { ...publicReview(mine, user, deviceHash), status: mine.status || "visible" } : null,
        canReview: !isOwner && !admin,
        reviewBlock: admin ? "admin" : isOwner ? "owner" : "",
      });
    }


    // ----- Avaliações do MUNDO APP (menu ⋮) -----
    // Públicas só as aprovadas pelo ADM; a própria (pendente/recusada/
    // oculta) volta só para o mesmo aparelho/conta, com o status.
    if (p === "/api/app-reviews" && req.method === "GET") {
      const user = currentDeveloper(req);
      const deviceHash = deviceHashOf(url.searchParams.get("device"));
      const approved = (data.appReviews || []).filter((r) => r.status === "approved")
        .slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const mine = (data.appReviews || []).find((r) => appReviewIsMine(r, user, deviceHash)) || null;
      return sendJson(res, 200, {
        rating: appRatingSummary(),
        reviews: approved.slice(0, 50).map(publicAppReview),
        total: approved.length,
        myReview: mine ? { ...publicAppReview(mine), status: mine.status } : null,
      });
    }
    if (p === "/api/app-reviews" && req.method === "POST") {
      if (isAdmin(req)) return sendJson(res, 403, { error: "O administrador não avalia o próprio app, para a nota ser verdadeira." });
      const user = currentDeveloper(req);
      const b = await readBody(req);
      const stars = Math.round(Number(b.stars));
      if (stars < 1 || stars > 5) return sendJson(res, 400, { error: "Escolha de 1 a 5 estrelas." });
      if (typeof b.comment === "string" && b.comment.length > 400)
        return sendJson(res, 400, { error: "O comentário pode ter no máximo 400 caracteres." });
      const deviceHash = deviceHashOf(clean(b.device, 80));
      if (!deviceHash)
        return sendJson(res, 400, { error: "Não consegui identificar este aparelho. Recarregue a página e tente de novo." });
      const name = user ? user.name : (clean(b.name, 40) || "Visitante do MUNDO APP");
      const comment = clean(b.comment, 400);
      if (!Array.isArray(data.appReviews)) data.appReviews = [];
      const existing = data.appReviews.find((r) => appReviewIsMine(r, user, deviceHash));
      if (!existing) {
        const ipKey = "app-review:" + (req.socket.remoteAddress || "?");
        const ipTries = (loginTries.get(ipKey) || []).filter((t) => Date.now() - t < 60 * 60 * 1000);
        if (ipTries.length >= 10)
          return sendJson(res, 429, { error: "Muitas avaliações seguidas. Aguarde um pouco." });
        ipTries.push(Date.now()); loginTries.set(ipKey, ipTries);
      }
      let review;
      if (existing) {
        const changed = existing.stars !== stars || comment !== (existing.comment || "") || name !== existing.name;
        existing.stars = stars; existing.comment = comment; existing.name = name;
        if (!existing.deviceHash) existing.deviceHash = deviceHash;
        if (user && !existing.userId) existing.userId = user.id;
        if (changed) {
          existing.edited = true; existing.updatedAt = now.toISOString();
          existing.status = "pending"; existing.moderation = null;
        }
        review = existing;
      } else {
        review = {
          id: "apprev-" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex"),
          userId: user ? user.id : null, deviceHash, name, stars, comment,
          status: "pending", edited: false, moderation: null,
          createdAt: now.toISOString(), updatedAt: now.toISOString(),
        };
        data.appReviews.push(review);
      }
      await save();
      return sendJson(res, 200, { ok: true, pending: review.status === "pending",
        myReview: { ...publicAppReview(review), status: review.status },
        rating: appRatingSummary() });
    }
    if (p === "/api/app-reviews/delete" && req.method === "POST") {
      const user = currentDeveloper(req);
      const b = await readBody(req);
      const deviceHash = deviceHashOf(clean(b.device, 80));
      const idx = (data.appReviews || []).findIndex((r) => appReviewIsMine(r, user, deviceHash));
      if (idx < 0) return sendJson(res, 404, { error: "Avaliação não encontrada neste aparelho." });
      data.appReviews.splice(idx, 1);
      await save();
      return sendJson(res, 200, { ok: true, rating: appRatingSummary() });
    }

    // ----- Web Push: assinatura do aparelho instalado -----
    // A assinatura nasce visitante ou criador conforme a sessão do momento;
    // login troca o vínculo para o criador, logout volta para visitante.
    // Assim um aparelho nunca recebe aviso privado de outra conta.
    if (p === "/api/push/config" && req.method === "GET") {
      const keys = await ensureVapid().catch(() => null);
      return sendJson(res, 200, { publicKey: keys ? keys.publicKey : null,
        supported: !!keys });
    }
    if (p === "/api/push/subscribe" && req.method === "POST") {
      const b = await readBody(req);
      const sub = b && b.subscription;
      const endpoint = sub && clean(sub.endpoint, 1000);
      const keys = sub && sub.keys;
      if (!endpoint || !/^https:\/\//.test(endpoint) || !keys ||
          typeof keys.p256dh !== "string" || keys.p256dh.length < 20 || keys.p256dh.length > 300 ||
          typeof keys.auth !== "string" || keys.auth.length < 8 || keys.auth.length > 100)
        return sendJson(res, 400, { error: "Assinatura de notificação inválida." });
      if (b.standalone !== true)
        return sendJson(res, 400, { error: "Notificações são só para quem instalou o MUNDO APP na tela inicial." });
      const user = currentDeveloper(req);
      if (!Array.isArray(data.pushSubscriptions)) data.pushSubscriptions = [];
      const existing = data.pushSubscriptions.find((x) => x.endpoint === endpoint);
      const record = {
        id: existing ? existing.id : "push-" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex"),
        endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth },
        audience: user ? "creator" : "visitor",
        userId: user ? user.id : null,
        createdAt: existing ? existing.createdAt : now.toISOString(),
        updatedAt: now.toISOString(),
      };
      if (existing) Object.assign(existing, record);
      else data.pushSubscriptions.push(record);
      if (data.pushSubscriptions.length > 5000)
        data.pushSubscriptions = data.pushSubscriptions.slice(-5000);
      await save();
      return sendJson(res, 200, { ok: true, audience: record.audience });
    }
    if (p === "/api/push/unsubscribe" && req.method === "POST") {
      const b = await readBody(req);
      const endpoint = clean(b && b.endpoint, 1000);
      const before = (data.pushSubscriptions || []).length;
      data.pushSubscriptions = (data.pushSubscriptions || []).filter((x) => x.endpoint !== endpoint);
      if (data.pushSubscriptions.length !== before) await save();
      return sendJson(res, 200, { ok: true });
    }
    if (p === "/api/push/unbind" && req.method === "POST") {
      // Logout: o aparelho volta a ser visitante (só novidades públicas),
      // sem continuar recebendo avisos privados da conta que saiu.
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Entre na Área do criador." });
      const b = await readBody(req);
      const endpoint = clean(b && b.endpoint, 1000);
      let changed = false;
      for (const sub of data.pushSubscriptions || []) {
        if (sub.endpoint === endpoint && sub.userId === user.id) {
          sub.audience = "visitor"; sub.userId = null; sub.updatedAt = now.toISOString();
          changed = true;
        }
      }
      if (changed) await save();
      return sendJson(res, 200, { ok: true });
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
    // Etapa 10: Central de Notificações. Cada usuário só lê/marca/exclui as
    // próprias; preferências ficam salvas na conta existente.
    if (p === "/api/notifications" && req.method === "GET") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Entre na Área do criador para ver seus avisos." });
      const mine = data.notifications.filter((n) => n.userId === user.id)
        .slice().reverse().slice(0, 100).map(publicNotification);
      return sendJson(res, 200, { notifications: mine,
        unread: unreadCountOf(user.id), preferences: notifPrefsOf(user) });
    }
    if ((p === "/api/notifications/read" || p === "/api/dev/notifications/read") && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Entre na Área do criador para ver seus avisos." });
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
      if (!user) return sendJson(res, 401, { error: "Entre na Área do criador para ver seus avisos." });
      const b = await readBody(req);
      const idx = data.notifications.findIndex((n) => n.id === b.id && n.userId === user.id);
      if (idx < 0) return sendJson(res, 404, { error: "Notificação não encontrada." });
      data.notifications.splice(idx, 1);
      await save();
      return sendJson(res, 200, { ok: true, unread: unreadCountOf(user.id) });
    }
    if (p === "/api/notifications/preferences" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Entre na Área do criador para ajustar seus avisos." });
      const b = await readBody(req);
      const incoming = (b && b.preferences) || {};
      const prefs = notifPrefsOf(user);
      for (const kind of NOTIF_KINDS)
        if (typeof incoming[kind] === "boolean") prefs[kind] = incoming[kind];
      user.notificationPreferences = prefs;
      await save();
      return sendJson(res, 200, { ok: true, preferences: prefs });
    }
    // Etapa 11: Perfil Público dos Desenvolvedores. Leitura pública sem
    // dados privados; cada criador só edita o próprio perfil.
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
    if (p === "/api/dev/profile" && req.method === "GET") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para ver seu perfil público." });
      return sendJson(res, 200, { profile: profileOf(user) });
    }
    if (p === "/api/dev/profile" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para editar seu perfil público." });
      const b = await readBody(req);
      // Só o próprio perfil: tentar salvar com o slug de outro é recusado.
      if (b.slug && clean(b.slug, 60).toLowerCase() !== slugOf(user))
        return sendJson(res, 403, { error: "Você só pode editar o seu próprio perfil." });
      const { fields, error } = profileFieldsFrom(b, user.name, { user, current: profileOf(user) });
      if (error) return sendJson(res, 400, { error });
      user.profile = { ...(user.profile || {}), ...fields,
        slug: slugOf(user), updatedAt: now.toISOString() };
      if (isDanielCreator(user))
        data.adminProfile = { ...fields, slug: ADMIN_SLUG, updatedAt: now.toISOString() };
      await save();
      return sendJson(res, 200, { ok: true,
        profile: profileOf(user) });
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
      data.users.push(user);
      claimDanielProjects(user); // conta do Daniel: os dois jogos já entram vinculados
      await save();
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
      if (claimDanielProjects(user)) await save();
      setDevCookie(req, res, user);
      return sendJson(res, 200, { ok: true, user: publicUser(user) });
    }
    if (p === "/api/auth/logout" && req.method === "POST") {
      // Sair de verdade: invalida o token no servidor (sessionVersion),
      // então cookie copiado/antigo não entra mais; push do aparelho
      // volta a visitante. Não mexe na sessão ADM (separada).
      const user = currentDeveloper(req);
      if (user) {
        user.sessionVersion = (user.sessionVersion || 0) + 1;
        for (const sub of data.pushSubscriptions || []) {
          if (sub.userId === user.id) {
            sub.audience = "visitor"; sub.userId = null;
            sub.updatedAt = now.toISOString();
          }
        }
        await save();
      }
      res.setHeader("Set-Cookie", "mundo_dev=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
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
      claimDanielProjects(user);
      await save();
      setDevCookie(req, res, user);
      return sendJson(res, 200, { ok: true, user: publicUser(user), recoveryCode });
    }
    // Troca de senha do criador logado: exige sessão + senha atual correta.
    // Salt/hash novos, outras sessões invalidadas (sessionVersion) e a sessão
    // atual renovada com cookie novo. Nunca retorna senha nem hash.
    if (p === "/api/dev/password" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Entre na Área do criador para trocar a senha." });
      const b = await readBody(req);
      const current = String(b.currentPassword || ""), next = String(b.newPassword || "");
      const lim = authLimited(req, user.email);
      if (lim.blocked) return sendJson(res, 429, { error: "Muitas tentativas. Aguarde alguns minutos." });
      if (next.length < 6) return sendJson(res, 400, { error: "Crie uma nova senha com pelo menos 6 caracteres." });
      if (!safeEqual(hashPass(current, user.salt), user.passHash)) {
        lim.tries.push(Date.now()); loginTries.set(lim.key, lim.tries);
        return sendJson(res, 401, { error: "Senha atual incorreta." });
      }
      if (next === current) return sendJson(res, 400, { error: "A nova senha precisa ser diferente da atual." });
      user.salt = crypto.randomBytes(16).toString("hex");
      user.passHash = hashPass(next, user.salt);
      user.sessionVersion = (user.sessionVersion || 0) + 1;
      await save();
      setDevCookie(req, res, user);
      return sendJson(res, 200, { ok: true });
    }

    // Campos editáveis de um projeto (nunca status/destaque/Pix/testado).
    const projectFields = (b, user) => ({
      type: b.type === "app" ? "app" : "jogo",
      name: clean(b.name, 80), creator: user ? user.name : clean(b.creator, 60),
      category: normalizeCategory(b.category),
      desc: clean(b.desc, 1200), cover: clean(b.cover, 500), icon: clean(b.icon, 500),
      gallery: Array.isArray(b.gallery) ? [...new Set(b.gallery.map((g) => clean(g, 500)).filter(Boolean))].slice(0, 5) : [],
      // Cadastro simplificado: sem Grátis/Pago, preço ou destaque no envio.
      // Todo projeto novo entra Base; preço/plano antigos são preservados
      // na edição (ver update), nunca vindos deste formulário.
      priceType: "gratis", price: "", plan: "base", pixProof: "", pixProofImage: "",
      link: clean(b.link, 500),
      linkType: ["web", "apk", "externo"].includes(b.linkType) ? b.linkType : "web",
      // Baixável/instalável (26/12/2026): só para App. Sim guarda o link
      // de download opcional; Não (e todo jogo) limpa e ignora o link.
      downloadable: b.type === "app" && (b.downloadable === true || b.downloadable === "sim"),
      downloadLink: b.type === "app" && (b.downloadable === true || b.downloadable === "sim") ? clean(b.downloadLink, 500) : "",
      orientation: clean(b.orientation, 40), requirements: clean(b.requirements, 200),
      version: clean(b.version, 20).replace(/[^0-9A-Za-z.\-+]/g, "") || "1.0.0",
      video: clean(b.video, 500), videoUpload: clean(b.videoUpload, 200),
      contact: clean(b.contact, 200) || (user ? user.email : ""),
    });
    const projectError = (f, user, current, admin) => {
      if (!user && !admin && (!f.creator || !f.contact))
        return "Informe seu nome de criador e um contato (WhatsApp ou e-mail). É por ele que a administração fala com você sobre a aprovação.";
      if (!f.name || !isUrl(f.link))
        return "Preencha o nome e o link do jogo/app (endereço completo, começando com https://).";
      if (!f.cover || !imageRefAllowed(f.cover, user, admin, current))
        return "Escolha a imagem de capa na galeria do celular.";
      if (f.icon && !imageRefAllowed(f.icon, user, admin, current))
        return "O ícone quadrado precisa ser uma imagem enviada da galeria, ou deixe sem ícone.";
      if (f.gallery.some((g) => !imageRefAllowed(g, user, admin, current)))
        return "Uma imagem da galeria não é válida. Remova e envie de novo pela galeria do celular.";
      // Galeria opcional (0 a 5, cortada em 5 na leitura): nunca bloqueia.
      if (f.videoUpload && !videoRefAllowed(f.videoUpload, user, admin, current))
        return "O vídeo precisa ser enviado da galeria do celular (MP4 ou MOV, até 60 segundos). Envie de novo ou remova o vídeo.";
      if (f.video && !videoEmbed(f.video)) return VIDEO_ERROR;
      if (f.downloadable && f.downloadLink && !/^https:\/\/[^\s]+\.[^\s]+/i.test(f.downloadLink))
        return "O link de download precisa ser um endereço completo e seguro, começando com https:// — ou deixe o campo vazio.";
      return null;
    };

    if (p === "/api/dev/projects" && req.method === "GET") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Faça login para ver seus projetos." });
      if (claimDanielProjects(user)) await save();
      const projects = allItems().filter((i) => i.ownerId === user.id)
        .map((i) => {
          // Só os próprios projetos; nem o hash do código de acompanhamento
          // volta para o navegador.
          const { claimHash, claimSalt, ...own } = i;
          return { ...own, version: i.version || "1.0.0", history: (i.history || []).slice().reverse(),
            stats: statsOf(i.id), featuredActive: featuredActive(i, now), rating: ratingOf(i.id) };
        });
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
      // Desempenho e avaliações: só números e comentários dos projetos
      // deste criador. Nome de quem avaliou aparece; e-mail/aparelho, nunca.
      const performanceProjects = projects.map((project) => {
        const comments = (data.reviews || [])
          .filter((r) => r.itemId === project.id && reviewApproved(r))
          .slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
          .map((r) => ({
            id: r.id, itemId: r.itemId, itemName: project.name,
            name: r.userName || "Visitante do MUNDO APP",
            stars: r.stars, comment: r.comment || "",
            status: r.status || "visible", edited: !!r.edited,
            createdAt: r.createdAt, updatedAt: r.updatedAt || r.createdAt,
            reports: (r.reports || []).length,
            reply: r.reply && r.reply.text ? {
              text: r.reply.text, authorName: r.reply.authorName || user.name,
              status: r.reply.status || "visible", edited: !!r.reply.edited,
              createdAt: r.reply.createdAt, updatedAt: r.reply.updatedAt || r.reply.createdAt,
              reports: (r.reply.reports || []).length,
            } : null,
          }));
        return {
          id: project.id, name: project.name, cover: project.cover, icon: project.icon || "",
          type: project.type, category: project.category, status: project.status,
          paused: !!project.paused, stats: project.stats, rating: project.rating,
          comments,
        };
      });
      const performance = {
        totals: {
          views: dashboard.visualizacoes,
          clicks: dashboard.cliques,
          ratings: performanceProjects.reduce((a, p) => a + (p.rating.count || 0), 0),
          comments: performanceProjects.reduce((a, p) =>
            a + p.comments.filter((c) => c.comment && c.status !== "hidden").length, 0),
        },
        projects: performanceProjects,
      };
      // Mesmos registros da central do sino (etapa 10), sem cópia.
      const notifications = data.notifications.filter((n) => n.userId === user.id)
        .slice().reverse().slice(0, 50).map(publicNotification);
      return sendJson(res, 200, { user: publicUser(user), projects, dashboard, performance, notifications,
        profile: profileOf(user),
        settings: { price7: data.settings.price7, price30: data.settings.price30,
          pixKey: data.settings.pixKey, pixInstruction: data.settings.pixInstruction || "",
          whatsapp: data.settings.whatsapp || "", vagas: data.settings.vagas },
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
        // Projeto do catálogo inicial não pode "ressuscitar" do seed ao
        // apagar o registro: fica uma lápide recusada/pausada, como no ADM.
        if (DANIEL_SEED_IDS.includes(current.id))
          data.items[idx] = { ...current, status: "rejected", paused: true,
            featured: false, sponsored: false, featuredUntil: null };
        else data.items.splice(idx, 1);
        for (const ref of [current.cover, current.icon, current.pixProofImage, current.videoUpload, ...(current.gallery || [])]) {
          const uid = uploadIdOf(ref);
          if (uid && !allItems().some((x) => x.id !== current.id &&
              [x.cover, x.icon, x.pixProofImage, x.videoUpload, ...(x.gallery || [])].some((r) => uploadIdOf(r) === uid)))
            delete data.uploads[uid];
        }
        delete data.itemStats[current.id]; delete data.ratings[current.id]; dropItemStatEvents(current.id);
        data.reviews = (data.reviews || []).filter((r) => r.itemId !== current.id);
        data.notifications = data.notifications.filter((n) => n.itemId !== current.id);
        await save();
        return sendJson(res, 200, { ok: true });
      }
      const fields = projectFields(b, user);
      const err = projectError(fields, user, current, false);
      if (err) return sendJson(res, 400, { error: err });
      if (!fields.gallery.length) fields.gallery = [fields.cover];
      const wasApproved = current.status === "approved";
      const resubmitting = current.status === "changes_requested" || current.status === "rejected";
      const it = { ...current, ...fields, ownerId: user.id, updatedAt: now.toISOString(),
        // Edição comum não apaga preço antigo nem destaque/pedido já
        // existente: divulgação paga mora na área Impulsione.
        priceType: current.priceType || "gratis", price: current.price || "",
        plan: current.plan || "base", pixProof: current.pixProof || "",
        pixProofImage: current.pixProofImage || "",
        pixConfirmed: !!current.pixConfirmed,
        featuredRequest: current.featuredRequest || null };
      // Guarda qual versão estava publicada (histórico/última atualização).
      if (!it.publishedVersion && wasApproved) it.publishedVersion = current.version || "1.0.0";
      if (wasApproved || resubmitting) {
        // Edição de aprovado volta para aprovação (protege a vitrine);
        // correção de recusado/em correção é reenviada para nova análise.
        it.status = "pending"; it.paused = false;
        it.featured = false; it.sponsored = false; it.featuredUntil = null;
      }
      addHistory(it, resubmitting ? "reenviado" : "editado", wasApproved
        ? "Você editou o projeto; ele voltou para Pendente aguardando aprovação."
        : resubmitting
          ? "Você corrigiu e reenviou o projeto para nova análise da administração."
          : "Você editou o projeto.", "desenvolvedor");
      if (fields.version !== (current.version || "1.0.0"))
        addHistory(it, "versao", `Versão atualizada para ${fields.version}.`, "desenvolvedor");
      data.items[idx] = it; await save();
      return sendJson(res, 200, { ok: true, backToPending: wasApproved, resubmitted: resubmitting, project: (() => { const { claimHash, claimSalt, ...own } = it; return { ...own, stats: statsOf(it.id), featuredActive: featuredActive(it, now), rating: ratingOf(it.id) }; })() });
    }

    // Pedir Destaque 7/30 dias para projeto próprio já aprovado. Não
    // despublica o projeto: o pedido fica aguardando o Pix ser confirmado
    // manualmente pelo ADM, que ativa a validade no painel dele.
    if (p === "/api/dev/project/featured-request" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Entre na sua conta de criador para pedir destaque." });
      const b = await readBody(req);
      const idx = data.items.findIndex((i) => i.id === b.id);
      const current = allItems().find((i) => i.id === b.id);
      if (!current) return sendJson(res, 404, { error: "Projeto não encontrado." });
      if (current.ownerId !== user.id || idx < 0)
        return sendJson(res, 403, { error: "Você só pode pedir destaque para os seus próprios projetos." });
      if (current.status !== "approved" || current.paused)
        return sendJson(res, 400, { error: "Só projeto aprovado e publicado pode impulsionar. Aguarde a aprovação da administração." });
      const plan = ["d7", "d30"].includes(b.plan) ? b.plan : "";
      if (!plan) return sendJson(res, 400, { error: "Escolha Destaque 7 dias ou Destaque 30 dias." });
      if (current.sponsored && featuredActive(current, now))
        return sendJson(res, 409, { error: "Este projeto já está em destaque pago ativo. Quando a validade acabar, você pode pedir de novo." });
      // E-mail sempre da conta logada (servidor), nunca digitado; campos
      // manuais de contato e link/ID do comprovante foram removidos.
      const contact = user.email;
      const pixProof = "";
      const pixProofImage = clean(b.pixProofImage, 500);
      if (pixProofImage && !proofRefAllowed(pixProofImage, user))
        return sendJson(res, 400, { error: "O comprovante precisa ser uma imagem ou PDF enviado por você aqui. Envie de novo." });
      // Toque repetido / reenvio do mesmo pedido não duplica: mesma chave
      // do cliente devolve o pedido já salvo, com o mesmo ID curto.
      const clientKey = clean(b.clientKey, 80);
      const existing = current.featuredRequest;
      if (clientKey && existing && existing.clientKey === clientKey &&
          existing.status === "aguardando_confirmacao_pix" && existing.plan === plan) {
        const { claimHash, claimSalt, ...own } = current;
        return sendJson(res, 200, { ok: true, duplicate: true,
          order: { id: existing.orderId || "", projectName: current.name, plan,
            price: existing.price || "", email: existing.email || user.email,
            whatsapp: data.settings.whatsapp || "" },
          project: { ...own, stats: statsOf(current.id), featuredActive: featuredActive(current, now), rating: ratingOf(current.id) } });
      }
      // ID curto único do pedido (ex.: MA-7K2Q9X), visível no ADM e ao criador.
      let orderId = "";
      do {
        orderId = "MA-" + Array.from({ length: 6 }, () =>
          "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
      } while (allItems().some((x) => x.featuredRequest && x.featuredRequest.orderId === orderId));
      const it = {
        ...current, plan, contact, pixProof, pixProofImage,
        pixConfirmed: false,
        featuredRequest: {
          orderId, clientKey, email: user.email,
          plan, status: "aguardando_confirmacao_pix",
          price: plan === "d30" ? (data.settings.price30 || "") : (data.settings.price7 || ""),
          requestedAt: now.toISOString(), pixProof, pixProofImage,
        },
        updatedAt: now.toISOString(),
      };
      addHistory(it, "destaque_pedido",
        `Pedido de Destaque ${plan === "d30" ? "30" : "7"} dias enviado. Aguardando aprovação manual da administração (destaque nunca ativa automaticamente).`,
        "desenvolvedor");
      data.items[idx] = it;
      await save();
      const { claimHash, claimSalt, ...own } = it;
      return sendJson(res, 200, { ok: true,
        order: { id: orderId, projectName: it.name, plan,
          price: it.featuredRequest.price || "", email: user.email,
          whatsapp: data.settings.whatsapp || "" },
        project: { ...own, stats: statsOf(it.id), featuredActive: featuredActive(it, now), rating: ratingOf(it.id) } });
    }

    // Responder comentário de um projeto próprio. A resposta aparece na
    // página pública identificada como do criador; editar/excluir é só do
    // dono, e o ADM continua podendo ocultar/remover pela moderação.
    if ((p === "/api/dev/review/reply" || p === "/api/dev/review/reply/delete") && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Entre na sua conta de criador para responder comentários." });
      const b = await readBody(req);
      const review = (data.reviews || []).find((r) => r.id === b.reviewId);
      if (!review) return sendJson(res, 404, { error: "Comentário não encontrado." });
      const item = allItems().find((i) => i.id === review.itemId);
      if (!item || item.ownerId !== user.id)
        return sendJson(res, 403, { error: "Você só pode responder comentários dos seus próprios projetos." });
      if (p.endsWith("/delete")) {
        if (!review.reply) return sendJson(res, 404, { error: "Este comentário ainda não tem resposta sua." });
        delete review.reply;
        await save();
        return sendJson(res, 200, { ok: true });
      }
      if (!review.comment)
        return sendJson(res, 400, { error: "Esta avaliação não tem comentário para responder." });
      if (!reviewApproved(review))
        return sendJson(res, 400, { error: "Este comentário ainda não está publicado (aguardando aprovação ou oculto) e não pode receber resposta agora." });
      const text = clean(b.text, 600);
      if (text.length < 2) return sendJson(res, 400, { error: "Escreva sua resposta ao comentário." });
      if (typeof b.text === "string" && b.text.length > 600)
        return sendJson(res, 400, { error: "A resposta pode ter no máximo 600 caracteres." });
      const links = (text.match(/https?:\/\//gi) || []).length;
      if (links > 1) return sendJson(res, 400, { error: "Use no máximo um link na resposta." });
      const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
      const key = "reply:" + user.id + ":" + ip;
      const tries = (loginTries.get(key) || []).filter((t) => Date.now() - t < 60 * 60 * 1000);
      const isEdit = !!(review.reply && review.reply.text);
      if (!isEdit && tries.length >= 30)
        return sendJson(res, 429, { error: "Você respondeu muitos comentários seguidos. Aguarde um pouco." });
      if (review.reply && review.reply.status === "hidden" && text === review.reply.text)
        return sendJson(res, 400, { error: "Sua resposta foi ocultada pela moderação. Edite o texto para republicar." });
      const changed = !review.reply || review.reply.text !== text;
      review.reply = {
        text, authorId: user.id, authorName: user.name,
        status: "visible", edited: isEdit && changed,
        reports: changed ? [] : ((review.reply && review.reply.reports) || []),
        createdAt: (review.reply && review.reply.createdAt) || now.toISOString(),
        updatedAt: now.toISOString(),
      };
      if (!isEdit) { tries.push(Date.now()); loginTries.set(key, tries); }
      await save();
      return sendJson(res, 200, { ok: true, reply: {
        text: review.reply.text, authorName: review.reply.authorName,
        status: review.reply.status, edited: review.reply.edited,
        createdAt: review.reply.createdAt, updatedAt: review.reply.updatedAt,
      } });
    }

    // Associar projeto enviado sem conta: o código de associação (mostrado
    // uma única vez no envio, guardado só como hash) liga o projeto à conta
    // de criador logada. Sem o código, ninguém assume projeto alheio.
    if (p === "/api/dev/claim" && req.method === "POST") {
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Entre na Área do criador para associar o projeto." });
      const b = await readBody(req);
      const code = clean(b.code, 30).toUpperCase();
      const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
      const key = "claim:" + ip + ":" + user.id;
      const tries = (loginTries.get(key) || []).filter((t) => Date.now() - t < 10 * 60 * 1000);
      if (tries.length >= 10) return sendJson(res, 429, { error: "Muitas tentativas. Aguarde alguns minutos." });
      const item = data.items.find((i) => i.ownerId === "guest" && i.claimHash && i.claimSalt &&
        safeEqual(hashPass(code, i.claimSalt), i.claimHash));
      if (!item) {
        tries.push(Date.now()); loginTries.set(key, tries);
        return sendJson(res, 404, { error: "Código não encontrado. Confira se copiou o código de associação inteiro." });
      }
      item.ownerId = user.id;
      item.creator = user.name;
      // O hash fica: o mesmo código continua servindo para o criador
      // consultar o andamento em /api/submit/status. Associar de novo não
      // funciona, porque esta rota só aceita projeto ainda sem dono.
      item.updatedAt = now.toISOString();
      addHistory(item, "associado", "Projeto associado à sua conta de criador com o código de associação.", "desenvolvedor");
      await save();
      return sendJson(res, 200, { ok: true, id: item.id, name: item.name, status: item.status });
    }

    if (p === "/api/submit" && req.method === "POST") {
      // Formulário só dentro da conta do criador: visitante não envia.
      // Envios antigos sem conta continuam existindo e podem ser associados
      // pelo código; nenhum envio anônimo novo é aceito. Aprovação é sempre
      // manual da administração; todo envio novo entra Base (destaque pago
      // só depois, na área Impulsione, com Pix confirmado manualmente).
      const user = currentDeveloper(req);
      if (!user) return sendJson(res, 401, { error: "Crie sua conta de criador ou entre na sua conta para enviar um jogo ou aplicativo." });
      const b = await readBody(req);
      if (clean(b.website, 100)) return sendJson(res, 400, { error: "Envio recusado. Tente de novo." });
      const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
      const key = "submit:" + ip;
      const tries = (loginTries.get(key) || []).filter((t) => Date.now() - t < 60 * 60 * 1000);
      if (tries.length >= 5) return sendJson(res, 429, { error: "Você enviou muitos projetos seguidos. Aguarde um pouco e tente de novo." });
      const fields = projectFields(b, user);
      const err = projectError(fields, user);
      if (err) return sendJson(res, 400, { error: err });
      const dup = data.items.some((i) => i.status === "pending" &&
        String(i.link || "").toLowerCase() === fields.link.toLowerCase() &&
        String(i.contact || "").toLowerCase() === fields.contact.toLowerCase());
      if (dup) return sendJson(res, 409, { error: "Esse projeto já foi enviado e está aguardando aprovação. Não precisa enviar de novo." });
      if (!fields.gallery.length) fields.gallery = [fields.cover];
      const item = {
        id: "item-" + Date.now().toString(36) + crypto.randomBytes(3).toString("hex"),
        ...fields, ownerId: user.id,
        status: "pending", paused: false, featured: false, featuredUntil: null,
        sponsored: false, pixConfirmed: false, tested: false,
        decision: null, history: [], createdAt: now.toISOString(), updatedAt: now.toISOString(),
      };
      // Código privado de acompanhamento para todo envio (mostrado uma
      // vez, guardado só como hash): consulta o status sem conta e, no
      // envio sem conta, também associa o projeto ao criador depois.
      const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
      const pick = () => Array.from(crypto.randomBytes(4)).map((x) => alphabet[x % alphabet.length]).join("");
      const claimCode = `MP-${pick()}-${pick()}-${pick()}`;
      item.claimSalt = crypto.randomBytes(16).toString("hex");
      item.claimHash = hashPass(claimCode, item.claimSalt);
      addHistory(item, "enviado", `Projeto enviado para aprovação (versão ${item.version}).`, "desenvolvedor");
      data.items.push(item);
      tries.push(Date.now()); loginTries.set(key, tries);
      await save();
      return sendJson(res, 200, { ok: true, id: item.id, claimCode });
    }

    // Acompanhamento do próprio envio pelo código privado: devolve só o
    // andamento daquele projeto (nome, status e motivo), sem contato,
    // Pix, dono ou qualquer dado de outro envio. Erro é genérico.
    if (p === "/api/submit/status" && req.method === "POST") {
      const b = await readBody(req);
      const code = clean(b.code, 30).toUpperCase();
      const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
      const key = "track:" + ip;
      const tries = (loginTries.get(key) || []).filter((t) => Date.now() - t < 10 * 60 * 1000);
      if (tries.length >= 10) return sendJson(res, 429, { error: "Muitas consultas. Aguarde alguns minutos e tente de novo." });
      const item = code ? data.items.find((i) => i.claimHash && i.claimSalt &&
        safeEqual(hashPass(code, i.claimSalt), i.claimHash)) : null;
      if (!item) {
        tries.push(Date.now()); loginTries.set(key, tries);
        return sendJson(res, 404, { error: "Código não encontrado. Confira se copiou o código de acompanhamento inteiro." });
      }
      const showReason = item.decision && item.decision.reason &&
        (item.status === "rejected" || item.status === "changes_requested");
      return sendJson(res, 200, {
        ok: true, name: item.name, status: item.status, paused: !!item.paused,
        reason: showReason ? item.decision.reason : "",
        updatedAt: item.updatedAt || item.createdAt || null,
      });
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

    // Avaliar/comentar sem login de jogador: visitante avalia com nome de
    // exibição, 1 avaliação por aparelho por projeto (avaliar de novo edita
    // a mesma; excluir é pelo mesmo aparelho). Criador logado usa o nome da
    // conta e não avalia o próprio projeto; ADM não avalia. Avaliações
    // antigas com conta são preservadas e reconhecidas pelo dono logado.
    if ((p === "/api/review" || p === "/api/rate") && req.method === "POST") {
      const user = currentDeveloper(req);
      if (isAdmin(req)) return sendJson(res, 403, { error: "O administrador não avalia projetos, para a nota ser verdadeira." });
      const b = await readBody(req);
      const stars = Math.round(Number(b.stars));
      const item = allItems().find((i) => i.id === b.id && i.status === "approved" && !i.paused);
      if (!item) return sendJson(res, 404, { error: "Projeto não disponível para avaliação." });
      if (user && item.ownerId === user.id)
        return sendJson(res, 403, { error: "Você não pode avaliar o seu próprio projeto, para a nota ser verdadeira." });
      if (stars < 1 || stars > 5) return sendJson(res, 400, { error: "Escolha de 1 a 5 estrelas." });
      if (typeof b.comment === "string" && b.comment.length > 600)
        return sendJson(res, 400, { error: "O comentário pode ter no máximo 600 caracteres." });
      const device = clean(b.device, 80);
      const deviceHash = deviceHashOf(device);
      if (!deviceHash)
        return sendJson(res, 400, { error: "Não consegui identificar este aparelho para guardar sua avaliação. Recarregue a página e tente de novo." });
      const displayName = user ? user.name : clean(b.name, 40);
      if (displayName.length < 2)
        return sendJson(res, 400, { error: "Escreva seu nome para aparecer na avaliação." });
      const hasComment = typeof b.comment === "string";
      const comment = hasComment ? clean(b.comment, 600) : null;
      if (!Array.isArray(data.reviews)) data.reviews = [];
      const existing = data.reviews.find((r) => r.itemId === item.id &&
        reviewIsMine(r, user, deviceHash));
      // Anti-spam: no máximo 10 avaliações novas por hora por aparelho/conta
      // e 20 por hora por endereço de rede.
      if (!existing) {
        const hourAgo = Date.now() - 60 * 60 * 1000;
        const byDevice = data.reviews.filter((r) =>
          (r.deviceHash === deviceHash || (user && r.userId === user.id)) &&
          new Date(r.createdAt).getTime() > hourAgo).length;
        const ipKey = "review:" + (req.socket.remoteAddress || "?");
        const ipTries = (loginTries.get(ipKey) || []).filter((t) => Date.now() - t < 60 * 60 * 1000);
        if (byDevice >= 10 || ipTries.length >= 20)
          return sendJson(res, 429, { error: "Você avaliou muitos projetos seguidos. Aguarde um pouco." });
        ipTries.push(Date.now()); loginTries.set(ipKey, ipTries);
      }
      // Mesmo aparelho de uma avaliação antiga só de estrelas: ela é
      // substituída pela avaliação com comentário, sem contar duas vezes.
      if (data.ratings[item.id] && data.ratings[item.id][device] != null) {
        delete data.ratings[item.id][device];
        if (!Object.keys(data.ratings[item.id]).length) delete data.ratings[item.id];
      }
      let review;
      if (existing) {
        const newComment = hasComment ? comment : existing.comment;
        if ((existing.status === "hidden" || existing.status === "rejected") &&
            newComment === (existing.comment || "") && existing.stars === stars)
          return sendJson(res, 400, { error: "Sua avaliação não foi publicada. Edite a nota ou o texto para enviar de novo para aprovação." });
        const changed = existing.stars !== stars || newComment !== (existing.comment || "");
        existing.stars = stars;
        existing.comment = newComment;
        existing.userName = displayName;
        if (!existing.deviceHash) existing.deviceHash = deviceHash;
        if (changed) { existing.edited = true; existing.updatedAt = now.toISOString(); }
        if (changed) {
          // Editou: volta para Pendente até a administração aprovar.
          existing.status = "pending";
          existing.reports = [];
        }
        review = existing;
      } else {
        review = {
          id: "rev-" + Date.now().toString(36) + crypto.randomBytes(4).toString("hex"),
          itemId: item.id, userId: user ? user.id : null, deviceHash,
          userName: displayName,
          stars, comment: comment || "", status: "pending", edited: false,
          reports: [], moderation: null,
          createdAt: now.toISOString(), updatedAt: now.toISOString(),
        };
        data.reviews.push(review);
      }
      const isNewReview = !existing;
      await save();
      return sendJson(res, 200, { ok: true, pending: review.status === "pending", rating: ratingOf(item.id),
        myReview: { ...publicReview(review, user, deviceHash), status: review.status || "visible" } });
    }

    if (p === "/api/review/delete" && req.method === "POST") {
      const user = currentDeveloper(req);
      const b = await readBody(req);
      const deviceHash = deviceHashOf(b.device);
      const idx = (data.reviews || []).findIndex((r) => r.id === b.reviewId);
      if (idx < 0) return sendJson(res, 404, { error: "Avaliação não encontrada." });
      if (!reviewIsMine(data.reviews[idx], user, deviceHash))
        return sendJson(res, 403, { error: "Você só pode excluir a sua própria avaliação, pelo mesmo aparelho." });
      const itemId = data.reviews[idx].itemId;
      data.reviews.splice(idx, 1);
      await save();
      return sendJson(res, 200, { ok: true, rating: ratingOf(itemId) });
    }

    if (p === "/api/review/report" && req.method === "POST") {
      const user = currentDeveloper(req);
      const b = await readBody(req);
      const deviceHash = deviceHashOf(b.device);
      if (!deviceHash)
        return sendJson(res, 400, { error: "Não consegui identificar este aparelho para registrar a denúncia. Recarregue a página e tente de novo." });
      const review = (data.reviews || []).find((r) => r.id === b.reviewId && reviewApproved(r));
      const reviewItem = review && allItems().find((i) => i.id === review.itemId &&
        i.status === "approved" && !i.paused);
      if (!review || !reviewItem) return sendJson(res, 404, { error: "Comentário não encontrado." });
      const targetReply = b.target === "reply";
      if (targetReply && (!review.reply || !review.reply.text || review.reply.status === "hidden"))
        return sendJson(res, 404, { error: "Resposta não encontrada." });
      if (!targetReply && reviewIsMine(review, user, deviceHash))
        return sendJson(res, 400, { error: "Você não pode denunciar o seu próprio comentário. Edite ou exclua sua avaliação." });
      if (targetReply && user && review.reply.authorId === user.id)
        return sendJson(res, 400, { error: "Você não pode denunciar a sua própria resposta. Edite ou exclua a resposta no seu painel." });
      const reasons = ["Ofensivo ou xingamento", "Spam ou propaganda", "Informação falsa", "Conteúdo impróprio", "Outro motivo"];
      const reason = reasons.includes(b.reason) ? b.reason : clean(b.reason, 200);
      if (!reason) return sendJson(res, 400, { error: "Escolha o motivo da denúncia." });
      const reports = targetReply
        ? (Array.isArray(review.reply.reports) ? review.reply.reports : (review.reply.reports = []))
        : (Array.isArray(review.reports) ? review.reports : (review.reports = []));
      if (reports.some((x) => (user && x.userId === user.id) || x.deviceHash === deviceHash))
        return sendJson(res, 400, { error: "Você já denunciou este conteúdo. O Daniel vai analisar." });
      reports.push({ userId: user ? user.id : null, deviceHash,
        userName: user ? user.name : (clean(b.name, 40) || "Visitante"),
        reason, createdAt: now.toISOString() });
      await save();
      return sendJson(res, 200, { ok: true });
    }

    if (p === "/api/report" && req.method === "POST") {
      const b = await readBody(req);
      const item = allItems().find((i) => i.id === b.id &&
        i.status === "approved" && !i.paused);
      if (!item) return sendJson(res, 404, { error: "Projeto não disponível." });
      if (!clean(b.reason, 500)) return sendJson(res, 400, { error: "Escreva o motivo do reporte." });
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
      // Sair de verdade: invalida o token ADM no servidor
      // (sessionVersion), cookie antigo/copiado não entra mais.
      // Não mexe na sessão de criador (separada, mesmo e-mail ou não).
      if (isAdmin(req)) {
        data.admin.sessionVersion = (data.admin.sessionVersion || 0) + 1;
        await save();
      }
      res.setHeader("Set-Cookie", "portal_adm=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0");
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
          const { claimHash, claimSalt, ...rest } = i;
          return { ...rest, version: i.version || "1.0.0", history: (i.history || []).slice().reverse(), stats: statsOf(i.id), featuredActive: featuredActive(i, now), rating: ratingOf(i.id),
            ownerName: owner ? owner.name : (i.ownerId === "admin" ? "Daniel (administrador)" : i.ownerId === "guest" ? `${i.creator || "Criador"} (enviou sem conta)` : ""),
            ownerEmail: owner ? owner.email : "" };
        });
        const developers = data.users.map((u) => {
          const prof = profileOf(u);
          return {
            id: u.id, name: u.name, email: u.email, createdAt: u.createdAt, blocked: !!u.blocked,
            projectCount: allItems().filter((i) => i.ownerId === u.id).length,
            profileSlug: prof.slug, profileName: prof.displayName,
            profileHidden: !!prof.hidden,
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
            reply: r.reply && r.reply.text ? {
              text: r.reply.text, authorName: r.reply.authorName || "Criador",
              status: r.reply.status || "visible", edited: !!r.reply.edited,
              createdAt: r.reply.createdAt, updatedAt: r.reply.updatedAt || r.reply.createdAt,
              reports: (r.reply.reports || []).map((x) => ({ userName: x.userName || "", reason: x.reason, createdAt: x.createdAt })),
              moderation: r.reply.moderation || null,
            } : null,
            moderation: r.moderation || null,
          };
        }).sort((a, b) =>
          ((b.reports.length + ((b.reply && b.reply.reports.length) || 0)) -
           (a.reports.length + ((a.reply && a.reply.reports.length) || 0))) ||
          String(b.createdAt).localeCompare(String(a.createdAt)));
        const visibleReviewsTotal = (data.reviews || []).filter(reviewApproved).length;
        const openReports = (data.reviews || []).reduce((a, r) =>
          a + (r.reports || []).length + ((r.reply && r.reply.reports && r.reply.reports.length) || 0), 0);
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
          comentarios: (data.reviews || []).filter((r) => r.comment && reviewApproved(r)).length,
          avaliacoesPendentes: (data.reviews || []).filter((r) => r.status === "pending").length,
          comentariosOcultos: (data.reviews || []).filter((r) => r.status === "hidden").length,
          denunciasComentarios: openReports,
          reportesAbertos: data.reports.filter((r) => r.status === "aberto").length,
          reportesTotal: data.reports.length,
          avaliacoesAppPendentes: (data.appReviews || []).filter((r) => r.status === "pending").length,
          avaliacoesAppAprovadas: (data.appReviews || []).filter((r) => r.status === "approved").length,
        };
        const appReviewsDetail = (data.appReviews || []).map((r) => {
          const author = data.users.find((u) => u.id === r.userId);
          return { id: r.id, name: r.name || "Visitante do MUNDO APP",
            authorEmail: author ? author.email : "", stars: r.stars,
            comment: r.comment || "", status: r.status, edited: !!r.edited,
            createdAt: r.createdAt, updatedAt: r.updatedAt || r.createdAt,
            moderation: r.moderation || null };
        }).sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1) ||
          String(b.createdAt).localeCompare(String(a.createdAt)));
        return sendJson(res, 200, {
          items, reports: data.reports, settings: data.settings, developers, stats, ratingsDetail, reviewsDetail,
          appReviewsDetail, appRating: appRatingSummary(),
          categories: CATEGORIES,
          categoryCatalog: CATEGORY_CATALOG,
          adminProfile: adminProfile(),
          announcements: (data.announcements || []).slice().reverse(),
          announcementAudience: {
            criadores: announcementAudience().length,
            totalCriadores: data.users.filter((u) => !u.blocked).length,
          },
          radar: { vagas: data.settings.vagas, ocupadas, livres: Math.max(0, data.settings.vagas - ocupadas) },
        });
      }

      // Avaliações do app: aprovação manual do Daniel antes de aparecer.
      if (p === "/api/admin/app-review" && req.method === "POST") {
        const b = await readBody(req);
        const idx = (data.appReviews || []).findIndex((r) => r.id === b.id);
        if (idx < 0) return sendJson(res, 404, { error: "Avaliação do app não encontrada." });
        const review = data.appReviews[idx];
        const action = b.action;
        if (action === "delete") {
          data.appReviews.splice(idx, 1);
        } else if (["approve", "reject", "hide", "show"].includes(action)) {
          review.status = action === "approve" || action === "show" ? "approved"
            : action === "reject" ? "rejected" : "hidden";
          review.moderation = { action: review.status, at: now.toISOString(), by: "administrador" };
          review.updatedAt = now.toISOString();
        } else return sendJson(res, 400, { error: "Ação desconhecida." });
        await save();
        return sendJson(res, 200, { ok: true, rating: appRatingSummary() });
      }

      if (p === "/api/admin/item" && req.method === "POST") {
        const b = await readBody(req);
        const current = allItems().find((i) => i.id === b.id);
        if (!current) return sendJson(res, 404, { error: "Item não encontrado." });
        const it = { ...current };
        const action = b.action;
        const wasEverPublished = !!current.everPublished;
        const wasFeatured = featuredActive(current, now);
        const wasPaused = !!current.paused;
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
          it.everPublished = true;
          it.publishedVersion = it.version || "1.0.0";
          it.status = "approved"; it.paused = false;
          // Enviado antes da pergunta Sim/Não existir (sem escolha
          // registrada): app entra como Sim usando o link do projeto.
          // Escolha registrada (Sim ou Não) nunca é alterada aqui.
          // Jogo nunca é baixável: força Não e limpa o link.
          if (it.type !== "app") { it.downloadable = false; it.downloadLink = ""; }
          else if (it.downloadable === undefined) {
            it.downloadable = true;
            if (!HTTPS_LINK_RE.test(it.downloadLink || ""))
              it.downloadLink = HTTPS_LINK_RE.test(it.link || "") ? it.link : "";
          }
          it.decision = { type: "approved", reason, at: now.toISOString(), by: "administrador" };
          if (querDestaquePago) {
            const dias = it.plan === "d30" ? 30 : 7;
            it.sponsored = true; it.featured = false;
            it.featuredUntil = new Date(Date.now() + dias * 86400000).toISOString();
            if (it.featuredRequest) it.featuredRequest = { ...it.featuredRequest, status: "ativo", confirmedAt: now.toISOString() };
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
            it.everPublished = true;
            it.publishedVersion = it.version || "1.0.0";
          }
        }
        else if (action === "approvePixOrder") {
          const reqOrder = it.featuredRequest;
          if (!reqOrder || reqOrder.status !== "aguardando_confirmacao_pix")
            return sendJson(res, 400, { error: "Este pedido de destaque não está aguardando aprovação." });
          if (it.status !== "approved" || it.paused)
            return sendJson(res, 400, { error: "Só projeto aprovado e publicado pode ativar destaque pago." });
          const dias = reqOrder.plan === "d30" ? 30 : 7;
          it.plan = reqOrder.plan === "d30" ? "d30" : "d7";
          it.pixConfirmed = true; it.sponsored = true; it.featured = false;
          it.featuredActivatedAt = now.toISOString();
          it.featuredUntil = new Date(Date.now() + dias * 86400000).toISOString();
          it.featuredRequest = { ...reqOrder, status: "ativo",
            confirmedAt: now.toISOString(), activatedAt: it.featuredActivatedAt,
            expiresAt: it.featuredUntil };
        }
        else if (action === "rejectPixOrder") {
          const reqOrder = it.featuredRequest;
          if (!reqOrder || reqOrder.status !== "aguardando_confirmacao_pix")
            return sendJson(res, 400, { error: "Este pedido de destaque não está aguardando aprovação." });
          it.plan = "base"; it.pixConfirmed = false; it.sponsored = false; it.featuredUntil = null;
          it.featuredRequest = { ...reqOrder, status: "recusado",
            rejectReason: reason, rejectedAt: now.toISOString() };
        }
        else if (action === "confirmPix") {
          it.pixConfirmed = true;
          if (it.status === "approved" && !it.paused && it.plan !== "base") {
            const dias = it.plan === "d30" ? 30 : 7;
            it.sponsored = true; it.featured = false;
            it.featuredUntil = new Date(Date.now() + dias * 86400000).toISOString();
            if (it.featuredRequest) it.featuredRequest = { ...it.featuredRequest, status: "ativo", confirmedAt: now.toISOString() };
          }
        }
        else if (action === "feature7" || action === "feature30") {
          if (!it.pixConfirmed && b.pixConfirmed !== true)
            return sendJson(res, 400, { error: "Confirme o Pix recebido antes de destacar." });
          it.pixConfirmed = true; it.sponsored = true; it.featured = false;
          it.plan = action === "feature30" ? "d30" : "d7";
          it.featuredUntil = new Date(Date.now() + (action === "feature30" ? 30 : 7) * 86400000).toISOString();
          if (it.featuredRequest) it.featuredRequest = { ...it.featuredRequest, plan: it.plan, status: "ativo", confirmedAt: now.toISOString() };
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
            category: normalizeCategory(b.category),
            desc: clean(b.desc, 1200), cover: clean(b.cover, 500), icon: clean(b.icon, 500),
            gallery: Array.isArray(b.gallery) ? [...new Set(b.gallery.map((g) => clean(g, 500)).filter(Boolean))].slice(0, 5) : [],
            priceType: b.priceType === "pago" ? "pago" : "gratis",
            price: clean(b.price, 30), link: clean(b.link, 500),
            linkType: ["web", "apk", "externo"].includes(b.linkType) ? b.linkType : "web",
            downloadable: b.type === "app" && (b.downloadable === true || b.downloadable === "sim"),
            downloadLink: b.type === "app" && (b.downloadable === true || b.downloadable === "sim") ? clean(b.downloadLink, 500) : "",
            orientation: clean(b.orientation, 40), requirements: clean(b.requirements, 200),
            plan: ["base", "d7", "d30"].includes(b.plan) ? b.plan : "base",
            version: clean(b.version, 20).replace(/[^0-9A-Za-z.\-+]/g, "") || it.version || "1.0.0",
            video: clean(b.video, 500),
            videoUpload: b.videoUpload == null ? (it.videoUpload || "") : clean(b.videoUpload, 200),
            contact: clean(b.contact, 200),
            pixProof: b.pixProof == null ? (it.pixProof || "") : clean(b.pixProof, 500),
            pixProofImage: b.pixProofImage == null ? (it.pixProofImage || "") : clean(b.pixProofImage, 500),
          };
          if (!f.name || !isUrl(f.link))
            return sendJson(res, 400, { error: "Preencha o nome e o link do jogo/app (endereço completo, começando com https://)." });
          if (!f.cover || !imageRefAllowed(f.cover, null, true, current))
            return sendJson(res, 400, { error: "Escolha a imagem de capa na galeria do celular." });
          if (f.icon && !imageRefAllowed(f.icon, null, true, current))
            return sendJson(res, 400, { error: "O ícone quadrado precisa ser uma imagem enviada da galeria, ou deixe sem ícone." });
          if (f.gallery.some((g) => !imageRefAllowed(g, null, true, current)))
            return sendJson(res, 400, { error: "Uma imagem da galeria não é válida. Remova e envie de novo." });
          if (f.priceType === "pago" && !f.price) return sendJson(res, 400, { error: "Informe o preço ou marque como Grátis." });
          if (f.videoUpload && !videoRefAllowed(f.videoUpload, null, true, current))
            return sendJson(res, 400, { error: "O vídeo enviado não é válido. Remova ou envie de novo pela galeria." });
          if (f.video && !videoEmbed(f.video)) return sendJson(res, 400, { error: VIDEO_ERROR });
          if (f.downloadable && f.downloadLink && !/^https:\/\/[^\s]+\.[^\s]+/i.test(f.downloadLink))
            return sendJson(res, 400, { error: "O link de download precisa ser um endereço completo e seguro, começando com https:// — ou deixe o campo vazio." });
          if (!f.gallery.length) f.gallery = [f.cover];
          if (current.status === "approved" && !current.paused &&
              f.version !== (current.version || "1.0.0")) {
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
          notifyOwner(it, "excluido", "Projeto removido", `A administração removeu "${it.name}" do MUNDO APP.`);
          data.items = data.items.filter((i) => i.id !== it.id);
          for (const ref of [it.cover, it.icon, it.pixProofImage, it.videoUpload, ...(it.gallery || [])]) {
            const uid = uploadIdOf(ref);
            if (uid && !allItems().some((x) => x.id !== it.id &&
                [x.cover, x.icon, x.pixProofImage, x.videoUpload, ...(x.gallery || [])].some((r) => uploadIdOf(r) === uid)))
              delete data.uploads[uid];
          }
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
          approvePixOrder: ["destaque", "Pedido Pix aprovado e destaque ativado pelo Daniel.", "Destaque ativado! ⭐", `Seu pedido de destaque de "${it.name}" foi aprovado e já está ativo no carrossel.`],
          rejectPixOrder: ["destaque_recusado", "Pedido de destaque recusado pelo Daniel.", "Pedido de destaque recusado", `Seu pedido de destaque de "${it.name}" foi recusado pela administração.`],
        };
        const ev = EVENTOS[action];
        // Aprovar de novo quem já está aprovado/publicado não gera outro
        // banner nem outro push: um retorno por aprovação de verdade.
        const jaAprovadoPublicado = current.status === "approved" && !current.paused;
        if (ev) {
          const decisionReason = ["approve", "reject", "requestChanges"].includes(action) ? reason : "";
          const evLabel = action === "rejectPixOrder" && reason ? ev[1] + ` Motivo: ${reason}` : ev[1];
          const evText = action === "rejectPixOrder" && reason ? ev[3] + ` Motivo: ${reason}` : ev[3];
          addHistory(it, ev[0], evLabel, "administrador", decisionReason || undefined);
          if (ev[2] && !(action === "approve" && jaAprovadoPublicado))
            notifyOwner(it, ev[0], ev[2], evText, action === "approve" ? { force: true } : null);
        }
        if (featuredActive(it, now) && !wasFeatured) it.featuredActivatedAt = now.toISOString();
        const idx = data.items.findIndex((i) => i.id === it.id);
        if (idx >= 0) data.items[idx] = it; else data.items.push(it);
        await save();
        // Push automático e separado (sem travar a ação do ADM):
        // visitante instalado só novidade pública; criador só o próprio.
        const nowFeatured = featuredActive(it, now);
        if (nowFeatured && !wasFeatured) {
          pushPublicFeatured(it);
          if (it.sponsored)
            pushCreator(it, "creator:featured:" + it.id + ":" + (it.featuredUntil || it.featuredActivatedAt),
              "Destaque ativado! ⭐",
              `Seu projeto "${it.name}" entrou em destaque${it.plan === "d30" ? " por 30 dias" : it.plan === "d7" ? " por 7 dias" : ""}.`);
        }
        if (action === "approve" && !jaAprovadoPublicado) {
          pushCreator(it, "creator:approved:" + it.id + ":" + (it.decision ? it.decision.at : now.toISOString()),
            "Projeto aprovado! 🎉",
            `Seu projeto "${it.name}" foi aprovado e já está na vitrine do MUNDO APP.`);
          if (!wasEverPublished) pushPublicNewProject(it);
        } else if (action === "pause" && !wasPaused) {
          pushCreator(it, "creator:paused:" + it.id + ":" + (it.history ? it.history.length : now.toISOString()),
            "Projeto pausado",
            `Seu projeto "${it.name}" foi pausado pelo Daniel para verificação do link.`);
        } else if (action === "confirmPix" && !(nowFeatured && !wasFeatured)) {
          pushCreator(it, "creator:pix:" + it.id + ":" + (it.featuredUntil || now.toISOString()),
            "Pix confirmado ✓",
            `O Daniel confirmou o Pix do destaque de "${it.name}".`);
        }
        return sendJson(res, 200, { ok: true, item: { ...it, featuredActive: featuredActive(it, now), rating: ratingOf(it.id) } });
      }

      // Etapa 11: perfil público do Daniel (editável aqui) e moderação de
      // perfil abusivo (ocultar/reexibir). Só a sessão ADM chega aqui.
      if (p === "/api/admin/profile" && req.method === "POST") {
        const b = await readBody(req);
        const slug = clean(b.slug, 60).toLowerCase() || ADMIN_SLUG;
        if (slug === ADMIN_SLUG) {
          const { fields, error } = profileFieldsFrom(b, "Daniel", { admin: true, current: adminProfile() });
          if (error) return sendJson(res, 400, { error });
          data.adminProfile = { ...fields, slug: ADMIN_SLUG, updatedAt: now.toISOString() };
          const daniel = danielCreator();
          if (daniel) daniel.profile = { ...(daniel.profile || {}), ...fields,
            slug: (daniel.profile && daniel.profile.slug) || ADMIN_SLUG,
            updatedAt: now.toISOString() };
          await save();
          return sendJson(res, 200, { ok: true,
            profile: adminProfile() });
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
            // Seeds excluídos junto não ressuscitam do catálogo inicial.
            for (const it of mine) if (DANIEL_SEED_IDS.includes(it.id))
              data.items.push({ ...it, ownerId: "admin", status: "rejected",
                paused: true, featured: false, sponsored: false, featuredUntil: null });
            for (const it of mine) { delete data.ratings[it.id]; data.reviews = (data.reviews || []).filter((r) => r.itemId !== it.id); }
          } else {
            for (const it of mine) it.ownerId = "admin";
          }
          data.notifications = data.notifications.filter((n) => n.userId !== user.id);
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
        data.settings.pixInstruction = clean(b.pixInstruction, 500);
        if (b.whatsapp !== undefined) {
          const whatsapp = normalizeWhatsapp(b.whatsapp);
          if (whatsapp === null)
            return sendJson(res, 400, { error: "Número do WhatsApp inválido. Digite DDD + número, ex.: 11 99999-9999." });
          data.settings.whatsapp = whatsapp;
        }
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
        if (["hideReply", "showReply", "dismissReplyReports", "removeReply"].includes(b.action)) {
          if (!review.reply || !review.reply.text)
            return sendJson(res, 404, { error: "Resposta não encontrada." });
          if (b.action === "hideReply") {
            review.reply.status = "hidden";
            review.reply.moderation = { action: "hidden", at: now.toISOString(), by: "administrador" };
            notifyUser(review.reply.authorId, item, "resposta_oculta", "Resposta ocultada pela moderação",
              `Sua resposta a um comentário de "${item.name}" foi ocultada pelo Daniel. Edite o texto no seu painel para republicar, ou exclua a resposta.`);
          } else if (b.action === "showReply") {
            review.reply.status = "visible";
            review.reply.reports = [];
            review.reply.moderation = { action: "shown", at: now.toISOString(), by: "administrador" };
          } else if (b.action === "dismissReplyReports") {
            review.reply.reports = [];
            review.reply.moderation = { action: "reports_dismissed", at: now.toISOString(), by: "administrador" };
          } else {
            const authorId = review.reply.authorId;
            delete review.reply;
            notifyUser(authorId, item, "resposta_removida", "Resposta removida pela moderação",
              `Sua resposta a um comentário de "${item.name}" foi removida pelo Daniel.`);
          }
          await save();
          return sendJson(res, 200, { ok: true, rating: ratingOf(review.itemId) });
        }
        if (b.action === "approve") {
          const wasPending = review.status === "pending";
          review.status = "visible";
          review.reports = [];
          review.moderation = { action: "approved", at: now.toISOString(), by: "administrador" };
          if (wasPending && item.ownerId && item.ownerId !== "admin") {
            createNotification(item.ownerId, { kind: "projeto", type: "nova_avaliacao",
              title: "Nova avaliação no seu projeto ⭐",
              message: `"${item.name}" recebeu ${review.stars} estrela(s)${review.comment ? " e um comentário" : ""} de ${review.userName || "um visitante"}. Veja em Desempenho e Avaliações.`,
              item, target: { kind: "panel" }, dedupeKey: "nova-avaliacao:" + review.id + ":" + review.updatedAt });
          }
          await save();
          if (wasPending) pushCreator(item, "creator:review:" + review.id + ":" + review.updatedAt,
            "Nova avaliação no seu projeto ⭐",
            `"${item.name}" recebeu ${review.stars} estrela(s)${review.comment ? " e um comentário" : ""}. Toque para ver e responder.`);
          return sendJson(res, 200, { ok: true, rating: ratingOf(review.itemId) });
        } else if (b.action === "reject") {
          review.status = "rejected";
          review.moderation = { action: "rejected", at: now.toISOString(), by: "administrador" };
          notifyUser(review.userId, item, "avaliacao_recusada", "Avaliação não publicada",
            `Sua avaliação de "${item.name}" não foi aprovada pela administração. Edite a nota ou o texto para enviar de novo.`);
        } else if (b.action === "hide") {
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


      // Comunicados administrativos (etapa 10): só a sessão ADM chega aqui.
      if (p === "/api/admin/announcement" && req.method === "POST") {
        const b = await readBody(req);
        const title = clean(b.title, 120), message = clean(b.message, 1000);
        const audience = "criadores"; // comunicado só para contas de criador
        let link = clean(b.link, 300);
        if (!title || !message)
          return sendJson(res, 400, { error: "Escreva o título e o texto do comunicado." });
        if (link) {
          // Link opcional só interno: caminho do próprio MUNDO APP.
          if (/^\/comunidade(\/|$)/.test(link))
            return sendJson(res, 400, { error: "Esse link era da antiga Comunidade, que foi removida. Use um link da vitrine, de um projeto ou de um perfil." });
          const internal = /^\/[^\s]*$/.test(link) && !link.startsWith("//");
          const ownHost = PUBLIC_HOSTS.some((h) => link.startsWith(`https://${h}/`) || link === `https://${h}`);
          if (!internal && !ownHost)
            return sendJson(res, 400, { error: "O link do comunicado precisa ser interno, começando com / (ex.: /projeto/nome-do-jogo)." });
          if (ownHost) { try { link = new URL(link).pathname; } catch (e) { link = "/"; } }
        }
        const recipients = announcementAudience();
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
        // Segredo de sessão, chaves VAPID e assinaturas push nunca vão
        // para o arquivo de backup.
        const { secret, pushVapid, pushSubscriptions, pushEvents, ...rest } = data;
        res.setHeader("Content-Disposition", `attachment; filename="portal-backup-${now.toISOString().slice(0, 10)}.json"`);
        return sendJson(res, 200, { portalBackup: 1, exportedAt: now.toISOString(), data: rest });
      }
      if (p === "/api/admin/restore" && req.method === "POST") {
        const b = await readBody(req, 40_000_000);
        if (b._tooLarge) return sendJson(res, 413, { error: "Arquivo de backup grande demais." });
        const incoming = b && b.data ? b.data : b;
        if (!incoming || !Array.isArray(incoming.items))
          return sendJson(res, 400, { error: "Arquivo de backup inválido." });
        const secret = data.secret;
        const keepPush = { pushVapid: data.pushVapid,
          pushSubscriptions: data.pushSubscriptions, pushEvents: data.pushEvents };
        data = normalizeData(incoming);
        data.secret = secret;
        // Restaurar backup não apaga nem troca as chaves/assinaturas push
        // atuais (o arquivo nem as contém).
        data.pushVapid = keepPush.pushVapid;
        data.pushSubscriptions = keepPush.pushSubscriptions || [];
        data.pushEvents = keepPush.pushEvents || [];
        await save();
        return sendJson(res, 200, { ok: true });
      }
      return sendJson(res, 404, { error: "Rota não encontrada." });
    }

    // ----- Páginas (MUNDO APP, página do projeto, perfil e ADM) -----
    const projectRoute = p.match(/^\/projeto\/([^/]+)\/?$/);
    const devRoute = p.match(/^\/dev\/([^/]+)\/?$/);
    // Link antigo da Comunidade removida cai na vitrine, sem erro.
    const removedCommunityRoute = p === "/comunidade" || p.startsWith("/comunidade/");
    if (p === "/" || p === "/adm/" || p === "/index.html" || projectRoute || devRoute || removedCommunityRoute) {
      let html = indexHtml();
      const origin = publicOrigin(req);
      html = html.replaceAll("__ORIGIN__", origin);
      // Prévia de compartilhamento da página individual: título, descrição e
      // capa do próprio projeto. Só para aprovado/não pausado; nos demais
      // casos fica a capa geral do MUNDO APP e o app mostra "não disponível".
      const wantedId = projectRoute ? decodeURIComponent(projectRoute[1]) : url.searchParams.get("item");
      const proj = wantedId && p !== "/adm/" ? publicProject(wantedId, now) : null;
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
            image: (() => { const v = [prof.banner, prof.photo, prof.logo].find((x) => isUrl(x) || uploadIdOf(x));
              return !v ? origin + "/capa.png" : isUrl(v) ? v : origin + v; })(),
          };
        }
      }
      const meta = proj ? {
        title: proj.name + " — MUNDO APP",
        desc: String(proj.desc || DESC).replace(/\s+/g, " ").trim().slice(0, 200) || DESC,
        pageUrl: origin + "/projeto/" + encodeURIComponent(proj.id),
        image: isUrl(proj.cover) ? proj.cover : (origin + (proj.cover || "/capa.png")),
      } : devMeta;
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
      return send(res, 200, html, "text/html; charset=utf-8", { cache: "no-cache" });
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
    .then(async (mode) => {
      // Grava o vínculo dos jogos do Daniel feito na carga (conta já
      // existente), para persistir no banco permanente.
      if (danielClaimNeedsSave) { danielClaimNeedsSave = false; await save(); }
      server.listen(port, () => {
      console.log(`${TITLE} ouvindo na porta ${port} (armazenamento: ${mode})`);
      checkFeaturedExpiry(true).catch(() => {});
      const expiryTimer = setInterval(() => checkFeaturedExpiry(true).catch(() => {}), 30 * 60 * 1000);
      if (expiryTimer.unref) expiryTimer.unref();
      });
    })
    .catch((e) => {
      // Com DATABASE_URL configurada, nunca servir com armazenamento temporário
      // por engano: isso apagaria a senha/contas no próximo reinício.
      console.error("Falha ao abrir o banco permanente:", e.code || "", e.message);
      process.exit(1);
    });
}
module.exports = { prepareDatabaseUrl, videoEmbed, lastUpdateOf, spDateKey, buildStatistics,
  appRatingSummary, sendPush, checkFeaturedExpiry,
  _test: { get data() { return data; }, set data(v) { data = normalizeData(v); } } };
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, async () => {
    server.close();
    try { await saveQueue; if (dbPool) await dbPool.end(); } catch (e) { /* encerrando */ }
    process.exit(0);
  });
}
