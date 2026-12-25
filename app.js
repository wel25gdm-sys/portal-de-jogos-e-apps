// MUNDO APP — criado por Daniel.
"use strict";
const $ = (s, el) => (el || document).querySelector(s);
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const params = new URLSearchParams(location.search);
const IS_ADM = location.pathname === "/adm" || params.get("adm") === "1";

let toastTimer = null;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 3600);
}
async function api(path, opts) {
  const r = await fetch(path, Object.assign({ headers: { "Content-Type": "application/json" } }, opts || {}));
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Algo deu errado. Tente de novo.");
  return data;
}
function deviceId() {
  let id = localStorage.getItem("portal_device");
  if (!id) { id = "dev-" + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("portal_device", id); }
  return id;
}

// Instalação (prompt real quando o navegador oferece)
let installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installPrompt = e; });
async function tryInstall(fallbackMsg) {
  if (installPrompt) {
    installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);
    if (choice && choice.outcome === "accepted") { installPrompt = null; return; }
  }
  toast(fallbackMsg);
}
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

const ICONS = {
  grid: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  compass: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16 8 13 13 8 16 11 11" fill="currentColor" stroke="none"/></svg>',
  plus: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>',
  search: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  pad: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9h4M8 7v4M15 10h.01M18 13h.01M7.5 5h9a5 5 0 0 1 4.9 6.2l-.7 3.4a3 3 0 0 1-5.3 1.6L14 14.5H10l-1.4 1.7a3 3 0 0 1-5.3-1.6l-.7-3.4A5 5 0 0 1 7.5 5z"/></svg>',
  phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18.5h2"/></svg>',
  users: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><circle cx="17.5" cy="9" r="2.6"/><path d="M16 15.2c2.6.2 4.7 1.8 5.4 4.8"/></svg>',
  bell: '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/></svg>',
};

const EYE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.6 10.6 0 0 1 12 19c-7 0-11-7-11-7a17.6 17.6 0 0 1 4.06-4.94M9.9 4.24A9.5 9.5 0 0 1 12 4c7 0 11 8 11 8a17.7 17.7 0 0 1-2.16 3.19M14.12 14.12A3 3 0 1 1 9.88 9.88"/><path d="M2 2l20 20"/></svg>';
// Campo de senha com olhinho para mostrar/ocultar (vale para TODOS os campos de senha).
function passField(label, name, attrs) {
  return `<div class="field"><label class="lb">${label}</label>
    <div class="pass-wrap"><input class="in" name="${name}" type="password" ${attrs || ""}>
    <button type="button" class="eye" data-eye aria-label="Mostrar senha" title="Mostrar/ocultar senha">${EYE}</button></div></div>`;
}
document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-eye]");
  if (!btn) return;
  const input = btn.parentElement.querySelector("input");
  if (!input) return;
  const show = input.type === "password";
  input.type = show ? "text" : "password";
  btn.innerHTML = show ? EYE_OFF : EYE;
  btn.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
  input.focus();
});
function actionLabel(it) {
  if (it.linkType === "apk") return "Baixar";
  return it.type === "app" ? "Abrir" : "Jogar";
}
function priceLabel(it) {
  if (it.priceType !== "pago") return "Grátis";
  const p = String(it.price || "").trim();
  return /^r\$/i.test(p) ? p : "R$ " + p;
}
function badges(it) {
  const b = [];
  b.push(`<span class="badge">${it.type === "app" ? "App" : "Jogo"}</span>`);
  b.push(`<span class="badge ${it.priceType === "pago" ? "paid" : "free"}">${esc(priceLabel(it))}</span>`);
  b.push(`<span class="badge">${it.linkType === "apk" ? "APK" : it.linkType === "externo" ? "Externo" : "Web"}</span>`);
  if (it.isNew) b.push(`<span class="badge new">Novo</span>`);
  if (it.featuredActive) b.push(`<span class="badge paid">${it.sponsored ? "Patrocinado" : "Destaque"}</span>`);
  if (it.tested) b.push(`<span class="badge tested">Testado pelo MUNDO APP</span>`);
  return `<div class="badges">${b.join("")}</div>`;
}
function ratingText(it) {
  if (!it.rating || !it.rating.count) return "Sem avaliações";
  return `${String(it.rating.avg).replace(".", ",")} ★ (${it.rating.count})`;
}
// Etapa 9: coração de favorito (biblioteca pessoal na conta). Não confundir
// com as categorias favoritas da etapa 8, que são interesses.
const HEART = '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20.7C6.4 17 3 13.6 3 9.9 3 7.2 5 5 7.6 5c1.7 0 3.4.9 4.4 2.4C13 5.9 14.7 5 16.4 5 19 5 21 7.2 21 9.9c0 3.7-3.4 7.1-9 10.8z"/></svg>';
function isFavorite(id) { return state.favoriteIds.includes(id); }
function favBtn(it) {
  const on = isFavorite(it.id);
  return `<button type="button" class="fav-btn ${on ? "on" : ""}" data-fav="${it.id}" aria-pressed="${on}" aria-label="${on ? "Remover dos favoritos" : "Salvar nos favoritos"}" title="${on ? "Salvo na sua biblioteca" : "Salvar na minha biblioteca"}">${HEART}</button>`;
}
function openExternal(it) {
  const ok = confirm(`Você vai sair do MUNDO APP para abrir "${it.name}" em outro endereço. Continuar?`);
  if (ok) window.open(it.link, "_blank", "noopener");
  return ok;
}
// Estatísticas reais (etapa 2): registra visualização da ficha e clique em
// Jogar/Abrir/Baixar. O servidor não conta o dono nem repete o mesmo
// aparelho no mesmo dia. Falha aqui nunca atrapalha a vitrine.
function trackEvent(it, kind) {
  if (!it) return;
  api("/api/track", { method: "POST", body: JSON.stringify({ id: it.id, kind, device: deviceId() }) }).catch(() => {});
}

/* ================= PORTAL PÚBLICO ================= */
const state = { favCats: [], favEdit: false, favoriteIds: [], library: null, libraryTab: "todos", librarySearch: "", librarySort: "recent", pendingFavorite: null, pendingFollow: null, favAuthMode: "login", favAuthOpen: false, devProfile: null, devProfileSlug: null, devUnavailable: false, myProfile: null, profileFormOpen: false, discoverId: null, discoverSeen: [], view: "vitrine", filter: "tudo", category: "Em alta", search: "", data: null, detail: null, detailUnavailable: false, lightbox: null, savedScroll: 0, user: null, authMode: "login", myProjects: [], dashboard: null, notifications: [], unread: 0, notifOpen: false, notifPrefs: null, notifPrefsOpen: false, historyFor: null, editing: null, recoveryCode: null, reviews: null, reviewsFor: null, reviewStars: 0, reportFor: null, detailAuthMode: "login", community: null, communitySort: "recent", communityPostId: null, communitySingle: null, communityUnavailable: false, communityOpen: {}, editingPost: null, editingComment: null, replyTo: null, communityReport: null, pendingShareProject: null };
// Etapa 5: página individual de cada projeto aprovado, com endereço próprio
// /projeto/<id> (o link antigo /?item=<id> continua abrindo a mesma página).
function projectPath(id) { return "/projeto/" + encodeURIComponent(id); }
function routeProjectId() {
  const m = location.pathname.match(/^\/projeto\/([^/]+)\/?$/);
  if (m) { try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; } }
  return params.get("item");
}
function openProject(id, push) {
  const it = state.data ? state.data.items.find((i) => i.id === id) : null;
  if (!state.detail && !state.detailUnavailable && !state.devProfile && !state.devUnavailable)
    state.savedScroll = window.scrollY || 0;
  state.detail = it || null;
  state.detailUnavailable = !it;
  state.lightbox = null;
  state.reviews = null; state.reviewsFor = it ? it.id : null; state.reviewStars = 0; state.reportFor = null;
  if (it) { trackEvent(it, "view"); document.title = it.name + " — MUNDO APP"; loadReviews(it.id); }
  if (push !== false && location.pathname !== projectPath(id))
    history.pushState({ projeto: id }, "", projectPath(id));
  renderPortal();
  const d = $("#detail"); if (d) d.scrollTop = 0;
}
function closeProject(push) {
  state.detail = null; state.detailUnavailable = false; state.lightbox = null;
  if (state.devProfile) {
    document.title = state.devProfile.name + " — MUNDO APP";
    if (push !== false) history.pushState({ dev: state.devProfile.slug }, "", devPath(state.devProfile.slug));
    renderPortal();
    return;
  }
  if (state.view === "comunidade") {
    document.title = "Comunidade — MUNDO APP";
    if (push !== false) history.pushState({}, "", communityPath(state.communityPostId));
    renderPortal();
    return;
  }
  document.title = "MUNDO APP — Descubra. Jogue. Explore.";
  if (push !== false && location.pathname !== "/") history.pushState({}, "", "/");
  renderPortal();
  window.scrollTo(0, state.savedScroll || 0);
}
// Etapa 11: página pública do desenvolvedor em /dev/<slug>.
function devPath(slug) { return "/dev/" + encodeURIComponent(slug); }
function routeDevSlug() {
  const m = location.pathname.match(/^\/dev\/([^/]+)\/?$/);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
}
async function openDevProfile(slug, push) {
  if (!state.detail && !state.detailUnavailable && !state.devProfile && !state.devUnavailable)
    state.savedScroll = window.scrollY || 0;
  state.detail = null; state.detailUnavailable = false; state.lightbox = null;
  state.devProfileSlug = slug;
  if (push !== false && location.pathname !== devPath(slug))
    history.pushState({ dev: slug }, "", devPath(slug));
  try {
    const r = await api("/api/dev-profile/" + encodeURIComponent(slug));
    if (state.devProfileSlug !== slug) return;
    state.devProfile = r.profile; state.devUnavailable = false;
    document.title = r.profile.name + " — MUNDO APP";
  } catch (e) {
    if (state.devProfileSlug !== slug) return;
    state.devProfile = null; state.devUnavailable = true;
    document.title = "MUNDO APP — Descubra. Jogue. Explore.";
  }
  renderPortal();
  const d = $("#dev-detail"); if (d) d.scrollTop = 0;
}
function closeDevProfile(push) {
  state.devProfile = null; state.devProfileSlug = null; state.devUnavailable = false;
  if (state.view === "comunidade") {
    document.title = "Comunidade — MUNDO APP";
    if (push !== false) history.pushState({}, "", communityPath(state.communityPostId));
    renderPortal();
    return;
  }
  document.title = "MUNDO APP — Descubra. Jogue. Explore.";
  if (push !== false && location.pathname !== "/") history.pushState({}, "", "/");
  renderPortal();
  window.scrollTo(0, state.savedScroll || 0);
}
function communityPath(id) { return id ? "/comunidade/" + encodeURIComponent(id) : "/comunidade"; }
function routeCommunity() {
  if (location.pathname === "/comunidade" || location.pathname === "/comunidade/") return { feed: true, id: null };
  const m = location.pathname.match(/^\/comunidade\/([^/]+)\/?$/);
  if (!m) return null;
  try { return { feed: false, id: decodeURIComponent(m[1]) }; } catch (e) { return { feed: false, id: m[1] }; }
}
async function loadCommunity(append) {
  const offset = append && state.community ? state.community.posts.length : 0;
  const r = await api(`/api/community?sort=${state.communitySort}&limit=10&offset=${offset}`);
  state.community = {
    posts: append && state.community ? state.community.posts.concat(r.posts) : r.posts,
    total: r.total, hasMore: r.hasMore, canPost: r.canPost,
    isAdminAuthor: r.isAdminAuthor, author: r.author, myProjects: r.myProjects || [],
  };
  return state.community;
}
async function openCommunity(push, postId) {
  state.view = "comunidade";
  state.detail = null; state.detailUnavailable = false;
  state.devProfile = null; state.devProfileSlug = null; state.devUnavailable = false;
  state.communityPostId = postId || null;
  state.communitySingle = null; state.communityUnavailable = false;
  document.title = "Comunidade — MUNDO APP";
  if (push !== false && location.pathname !== communityPath(postId))
    history.pushState({ comunidade: postId || true }, "", communityPath(postId));
  renderPortal();
  try {
    if (postId) {
      const r = await api("/api/community/" + encodeURIComponent(postId));
      if (state.communityPostId !== postId) return;
      state.communitySingle = r.post;
      state.communityOpen[postId] = r.post;
    }
    await loadCommunity();
  } catch (e) {
    if (postId) { state.communityUnavailable = true; }
    else toast(e.message);
  }
  if (state.view === "comunidade") { renderPortal(); window.scrollTo(0, 0); }
}
window.addEventListener("popstate", () => {
  if (IS_ADM || !state.data) return;
  const com = routeCommunity();
  if (com) { openCommunity(false, com.id); return; }
  const slug = routeDevSlug();
  if (slug) { openDevProfile(slug, false); return; }
  const id = routeProjectId();
  if (id) openProject(id, false);
  else if (state.detail || state.detailUnavailable) closeProject(false);
  else if (state.devProfile || state.devUnavailable) closeDevProfile(false);
  else if (state.view === "comunidade") { state.view = "vitrine"; state.communityPostId = null; renderPortal(); }
});

async function loadCatalog() {
  state.data = await api("/api/catalog");
}
function visibleItems() {
  let items = state.data.items.slice();
  if (state.filter === "jogos") items = items.filter((i) => i.type === "jogo");
  if (state.filter === "apps") items = items.filter((i) => i.type === "app");
  if (state.search) {
    const q = state.search.toLowerCase();
    items = items.filter((i) => (i.name + " " + i.creator + " " + i.category).toLowerCase().includes(q));
  }
  return items;
}
/* ===== Etapa 8: central de descobertas e recomendações =====
   Tudo com dados reais do catálogo (só aprovados/não pausados, como o
   servidor entrega). Seções sem conteúdo suficiente ficam ocultas e um
   projeto não se repete em várias seções quando há opções. */
function trendRecent(it) { const r = it.recent || {}; return (r.views || 0) + 2 * (r.clicks || 0); }
function trendTotal(it) { const st = it.stats || {}; return (st.views || 0) + 2 * (st.clicks || 0); }
function pickSection(candidates, used, n) {
  const chosen = candidates.filter((i) => !used.has(i.id)).slice(0, n || 5);
  chosen.forEach((i) => used.add(i.id));
  return chosen;
}
function sectionHtml(title, sub, list) {
  if (!list.length) return "";
  return `<section><div class="wrap"><h2 class="sec">${title}</h2>
    ${sub ? `<p class="sec-sub">${sub}</p>` : ""}
    <div class="list">${list.map(rowCard).join("")}</div></div></section>`;
}
function saveFavCatsLocal() {
  try { localStorage.setItem("mundo_fav_cats", JSON.stringify(state.favCats)); } catch (e) {}
}
function loadFavCatsLocal() {
  try {
    const v = JSON.parse(localStorage.getItem("mundo_fav_cats") || "[]");
    return Array.isArray(v) ? v.filter((c) => typeof c === "string") : [];
  } catch (e) { return []; }
}
async function syncFavAfterAuth() {
  if (!state.user) return;
  const account = state.user.favoriteCategories || [];
  if (account.length) { state.favCats = account.slice(); saveFavCatsLocal(); }
  else if (state.favCats.length) {
    try { await api("/api/auth/favorite-categories", { method: "POST",
      body: JSON.stringify({ categories: state.favCats }) }); } catch (e) {}
  }
}
function favoritesCard() {
  const cats = state.data.categories;
  if (!state.favEdit && !state.favCats.length) {
    return `<section><div class="wrap"><div class="disc-card">
      <b>Para você</b>
      <p>Escolha suas categorias favoritas e o MUNDO APP recomenda jogos e apps do seu gosto.</p>
      <button class="btn small" data-favedit>Escolher categorias</button>
    </div></div></section>`;
  }
  if (!state.favEdit) {
    return `<section><div class="wrap"><div class="disc-card">
      <b>Suas categorias favoritas</b>
      <div class="favchips">${state.favCats.map((c) =>
        `<button class="chip-btn on" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
      <button class="btn small ghost" data-favedit>Editar categorias</button>
    </div></div></section>`;
  }
  return `<section><div class="wrap"><div class="disc-card">
    <b>Quais categorias você gosta?</b>
    <p>Toque para escolher até 8. ${state.user ? "Fica salvo na sua conta e neste aparelho." : "Fica salvo neste aparelho; com conta grátis, salva também na sua conta."}</p>
    <div class="favchips">${cats.map((c) =>
      `<button class="chip-btn ${state.favCats.includes(c) ? "on" : ""}" data-favcat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <button class="btn small" data-favdone>Pronto</button>
  </div></div></section>`;
}
function popularCategories(items) {
  const byCat = new Map();
  for (const it of items) {
    const e = byCat.get(it.category) || { c: it.category, n: 0, views: 0, clicks: 0 };
    e.n++; e.views += (it.stats || {}).views || 0; e.clicks += (it.stats || {}).clicks || 0;
    byCat.set(it.category, e);
  }
  return [...byCat.values()]
    .sort((a, b) => (b.views + 2 * b.clicks) - (a.views + 2 * a.clicks) || b.n - a.n);
}
function popularCatsSection(items) {
  const pops = popularCategories(items).slice(0, 6);
  if (pops.length < 2) return "";
  return `<section><div class="wrap"><h2 class="sec">Categorias populares</h2>
    <p class="sec-sub">Pelas visualizações e cliques reais de cada categoria. Toque para ver os projetos.</p>
    <div class="popcats">${pops.map((e) => `<button data-cat="${esc(e.c)}"><b>${esc(e.c)}</b>
      <span>${e.n} ${e.n === 1 ? "projeto" : "projetos"}${e.views || e.clicks ? ` · ${e.views} visualizações · ${e.clicks} cliques` : ""}</span></button>`).join("")}
    </div></div></section>`;
}
function discoverSection(items) {
  if (!items.length) return "";
  const chosen = state.discoverId ? items.find((i) => i.id === state.discoverId) : null;
  return `<section><div class="wrap"><div class="disc-card discover">
    <b>Descobrir algo novo</b>
    <p>Um projeto aprovado sorteado para você conhecer.</p>
    ${chosen ? `<div class="list">${rowCard(chosen)}</div>` : ""}
    <button class="btn small ${chosen ? "ghost" : ""}" data-discover>${chosen ? "Sortear outro" : "Sortear um projeto"}</button>
  </div></div></section>`;
}
function pickDiscover(pool) {
  if (!pool.length) return null;
  let candidates = pool.filter((i) => !state.discoverSeen.includes(i.id));
  if (!candidates.length) {
    state.discoverSeen = state.discoverId ? [state.discoverId] : [];
    candidates = pool.filter((i) => i.id !== state.discoverId);
  }
  if (!candidates.length) candidates = pool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  state.discoverId = chosen.id;
  if (!state.discoverSeen.includes(chosen.id)) state.discoverSeen.push(chosen.id);
  return chosen;
}
function discoverySections(items, featured, sponsored) {
  const used = new Set([...featured, ...sponsored].map((i) => i.id));
  const byTrend = (a, b) => trendRecent(b) - trendRecent(a) || trendTotal(b) - trendTotal(a)
    || (b.rating.count - a.rating.count);
  const emAltaAll = items.filter((i) => trendTotal(i) > 0).sort(byTrend);
  // Para você escolhe primeiro (é a seção personalizada); as demais pegam o
  // que sobrou, sem repetir o mesmo projeto.
  const paraVoceAll = state.favCats.length
    ? items.filter((i) => state.favCats.includes(i.category))
      .sort((a, b) => ((b.rating.score || 0) - (a.rating.score || 0)) || byTrend(a, b)) : [];
  const paraVoce = pickSection(paraVoceAll, used, 5);
  // Catálogo pequeno: se os favoritos já estão nos destaques acima, avisa em
  // vez de a seção sumir sem explicação (sem repetir o mesmo projeto).
  const paraVoceNote = state.favCats.length && !paraVoce.length && paraVoceAll.length
    ? `<section><div class="wrap"><h2 class="sec">Para você</h2>
       <p class="sec-sub">Os projetos das suas categorias favoritas já estão nos destaques acima. Conforme novos projetos forem aprovados, eles aparecem aqui.</p></div></section>` : "";
  const emAlta = pickSection(emAltaAll, used, 5);
  const lancamentos = pickSection(items.filter((i) => i.isNew)
    .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || ""))), used, 5);
  const bemAvaliados = pickSection(items.filter((i) => i.rating && i.rating.count > 0)
    .sort((a, b) => (b.rating.score || 0) - (a.rating.score || 0) || b.rating.count - a.rating.count), used, 5);
  const anyRecent = emAltaAll.some((i) => trendRecent(i) > 0);
  return [
    favoritesCard(),
    paraVoce.length ? sectionHtml("Para você",
      "Das suas categorias favoritas: " + state.favCats.join(", ") + ".", paraVoce) : paraVoceNote,
    sectionHtml("Em alta", anyRecent
      ? "Visualizações e cliques reais, com os últimos 7 dias pesando mais."
      : "Visualizações e cliques reais dos projetos.", emAlta),
    sectionHtml("Lançamentos recentes", "Publicados nos últimos 30 dias, do mais novo para o mais antigo.", lancamentos),
    sectionHtml("Mais bem avaliados", "Nota ponderada pela quantidade de avaliações: muitas notas boas valem mais que uma só.", bemAvaliados),
    popularCatsSection(items),
    discoverSection(items),
  ].join("");
}
// Etapa 11: nome do criador leva ao perfil público do desenvolvedor.
function creatorLink(it) {
  const name = esc(it.devName || it.creator);
  return it.devSlug
    ? `<button type="button" class="creator-link" data-dev="${esc(it.devSlug)}" title="Ver perfil de ${name}">${name}</button>`
    : name;
}
function rowCard(it) {
  return `<div class="rowcard">
    <img class="ic" src="${esc(it.cover)}" alt="" loading="lazy" data-open="${it.id}" onerror="this.src='/icon-192.png'">
    <div class="tt" data-open="${it.id}"><b>${esc(it.name)}</b>
      <span>${creatorLink(it)} · ${esc(it.category)} · ${ratingText(it)}</span>${badges(it)}</div>
    ${favBtn(it)}
    <button class="btn small" data-play="${it.id}">${actionLabel(it)}</button>
  </div>`;
}
// Etapa 10: Central de Notificações (sino no topo). Os avisos antigos do
// painel do desenvolvedor são os mesmos registros — aparecem aqui e lá,
// sem cópia. Preferências ficam salvas na conta.
const NOTIF_KIND_META = {
  lancamentos: { icon: "🚀", label: "Novos lançamentos", desc: "Quando um jogo ou aplicativo novo for publicado." },
  favoritos: { icon: "❤️", label: "Favoritos atualizados", desc: "Quando um projeto da sua biblioteca ganhar versão nova." },
  categorias: { icon: "⭐", label: "Categorias favoritas", desc: "Novidades nas categorias que você escolheu como favoritas." },
  seguindo: { icon: "👤", label: "Desenvolvedores que sigo", desc: "Quando um desenvolvedor que você segue publicar um projeto novo aprovado." },
  comunidade: { icon: "💬", label: "Comunidade", desc: "Curtidas, comentários, respostas e publicações de quem você segue." },
  comunicados: { icon: "📣", label: "Comunicados do Daniel", desc: "Avisos oficiais da administração do MUNDO APP." },
  projeto: { icon: "🛠️", label: "Avisos dos meus projetos", desc: "Aprovação, recusa, pausa, destaque, Pix e moderação dos seus projetos e comentários." },
};
async function loadNotifications() {
  if (!state.user) { state.notifications = []; state.unread = 0; state.notifPrefs = null; return; }
  const r = await api("/api/notifications");
  state.notifications = r.notifications || [];
  state.unread = r.unread || 0;
  state.notifPrefs = r.preferences || null;
}
function bellBtn() {
  if (!state.user) return "";
  return `<button type="button" class="bell-btn" id="bell-btn" aria-label="Notificações${state.unread ? ` (${state.unread} não lidas)` : ""}" title="Notificações">${ICONS.bell}${state.unread ? `<span class="bell-badge">${state.unread > 99 ? "99+" : state.unread}</span>` : ""}</button>`;
}
function renderNotifCenter() {
  const notifs = state.notifications || [];
  const prefs = state.notifPrefs || {};
  return `<div class="sheet-overlay" id="notif-overlay"><div class="sheet notif-sheet">
    <button class="sheet-close" id="notif-close" aria-label="Fechar notificações">✕</button>
    <b style="font-size:18px">Notificações${state.unread ? ` (${state.unread} nova${state.unread > 1 ? "s" : ""})` : ""}</b>
    <div class="adm-btns" style="margin:12px 0 4px">
      ${state.unread ? `<button class="btn small ghost" id="notif-read-all-center">Marcar todas como lidas</button>` : ""}
      <button class="btn small ghost" id="notif-prefs-toggle">${state.notifPrefsOpen ? "Fechar preferências" : "⚙️ Preferências"}</button>
    </div>
    ${state.notifPrefsOpen ? `<div class="notif-prefs">
      <b>Quais avisos você quer receber?</b>
      <p>Desligado não gera notificação daquele tipo. Fica salvo na sua conta.</p>
      ${Object.entries(NOTIF_KIND_META).map(([kind, meta]) => `
      <label class="pref-row">
        <span class="pref-txt"><b>${meta.icon} ${meta.label}</b><small>${meta.desc}</small></span>
        <input type="checkbox" class="pref-switch" data-notif-pref="${kind}" ${prefs[kind] !== false ? "checked" : ""}>
      </label>`).join("")}
    </div>` : ""}
    ${notifs.length ? `<div class="notif-list">${notifs.map((n) => {
      const meta = NOTIF_KIND_META[n.kind] || NOTIF_KIND_META.projeto;
      return `<div class="notif-item ${n.read ? "" : "unread"}" data-notif-open="${n.id}" role="button" tabindex="0">
        <span class="notif-icon">${meta.icon}</span>
        <div class="notif-body">
          <b>${esc(n.title)}</b>${n.read ? "" : ' <span class="status pending">Nova</span>'}
          <p>${esc(n.message)}</p>
          <small>${meta.label} · ${fmtDateTime(n.createdAt)}</small>
        </div>
        <button type="button" class="notif-del" data-notif-del="${n.id}" aria-label="Excluir notificação" title="Excluir">✕</button>
      </div>`;
    }).join("")}</div>`
    : `<div class="empty" style="margin-top:14px">Nenhuma notificação ainda.<br>Lançamentos, atualizações dos seus favoritos, novidades das suas categorias e comunicados do Daniel aparecem aqui.</div>`}
  </div></div>`;
}
function openNotificationTarget(n) {
  const target = n.target || {};
  state.notifOpen = false;
  if (target.kind === "community" && target.id) { openCommunity(true, target.id); return; }
  if (target.kind === "project" && target.id) { openProject(target.id); return; }
  if (target.kind === "url" && target.url) {
    const m = String(target.url).match(/^\/projeto\/([^/]+)\/?$/);
    if (m) { openProject(decodeURIComponent(m[1])); return; }
    const md = String(target.url).match(/^\/dev\/([^/]+)\/?$/);
    if (md) { openDevProfile(decodeURIComponent(md[1])); return; }
    const mc = String(target.url).match(/^\/comunidade(?:\/([^/]+))?\/?$/);
    if (mc) { openCommunity(true, mc[1] ? decodeURIComponent(mc[1]) : null); return; }
    if (target.url === "/") { state.view = "vitrine"; renderPortal(); window.scrollTo(0, 0); return; }
    location.href = target.url;
    return;
  }
  state.view = "conta"; state.detail = null;
  renderPortal(); window.scrollTo(0, 0);
}

/* ===== Etapa 11: Perfil Público dos Desenvolvedores ===== */
const SOCIAL_META = [
  ["instagram", "Instagram"], ["youtube", "YouTube"], ["tiktok", "TikTok"],
  ["x", "X (Twitter)"], ["site", "Site"],
];
function profileAvatar(p, cls) {
  const img = p.photo || p.logo;
  if (img) return `<img class="${cls}" src="${esc(img)}" alt="Foto de ${esc(p.name)}" onerror="this.src='/icon-192.png'">`;
  const initial = esc((p.name || "?").trim().charAt(0).toUpperCase() || "?");
  return `<span class="${cls} avatar-initial" aria-hidden="true">${initial}</span>`;
}
function renderDevUnavailable() {
  return `<div class="detail" id="dev-detail">
    <div class="back"><button id="dev-close" aria-label="Voltar">←</button><b>MUNDO APP</b></div>
    <div class="wrap" style="padding-top:34px">
      <div class="empty"><b style="color:var(--ink);font-size:17px">Perfil não encontrado</b><br>
      Este desenvolvedor não está no MUNDO APP agora, ou o perfil foi ocultado.</div>
      <button class="btn" id="dev-unavailable-back" style="width:100%;padding:15px;margin-top:16px">Voltar para a vitrine</button>
    </div>
  </div>`;
}
function renderDevProfile(p) {
  const links = SOCIAL_META.filter(([k]) => p.links && p.links[k]);
  const stat = (label, value) => `<div class="stat"><b>${value || 0}</b><span>${label}</span></div>`;
  const followBtn = p.isMe
    ? `<button class="btn ghost" id="dev-edit-mine">Editar meu perfil</button>`
    : `<button class="btn ${p.following ? "ghost" : ""}" id="dev-follow" aria-pressed="${!!p.following}">${p.following ? "✓ Seguindo" : "+ Seguir"}</button>`;
  return `<div class="detail" id="dev-detail">
    <div class="back"><button id="dev-close" aria-label="Voltar">←</button><b>${esc(p.name)}</b>
      <span style="margin-left:auto;color:var(--mut);font-size:13px;font-weight:700">MUNDO APP</span></div>
    <div class="proj-wrap">
      ${p.banner
        ? `<div class="dev-banner"><img src="${esc(p.banner)}" alt="Banner de ${esc(p.name)}" onerror="this.parentElement.style.display='none'"></div>`
        : `<div class="dev-banner dev-banner-default"><span>Descubra. Jogue. Explore.</span></div>`}
      ${p.hidden ? `<div class="note" style="margin-top:14px">Este perfil está <b>oculto</b> pela moderação e não aparece para os visitantes. Só você e o Daniel veem esta prévia.</div>` : ""}
      <div class="dev-head">
        ${profileAvatar(p, "dev-avatar")}
        <div class="dev-title">
          <h1>${esc(p.name)}</h1>
          <p>${p.isAdminProfile ? "Criador do MUNDO APP" : "Desenvolvedor no MUNDO APP"}${p.memberSince ? " · desde " + fmtDate(p.memberSince) : ""}</p>
          ${p.logo && p.photo ? `<img class="dev-logo" src="${esc(p.logo)}" alt="Logotipo de ${esc(p.name)}" onerror="this.style.display='none'">` : ""}
        </div>
      </div>
      ${p.bio ? `<p class="desc" style="margin-top:14px">${esc(p.bio)}</p>`
        : `<p class="desc" style="margin-top:14px;color:var(--mut)">${p.isMe ? "Você ainda não escreveu sua apresentação. Toque em Editar meu perfil para contar quem você é." : "Este desenvolvedor ainda não escreveu uma apresentação."}</p>`}
      ${links.length ? `<div class="dev-links">${links.map(([k, label]) =>
        `<button type="button" class="chip-btn" data-social="${esc(p.links[k])}" data-social-name="${label}">${label} ↗</button>`).join("")}</div>` : ""}
      <div class="actions proj-actions">
        ${followBtn}
        <button class="btn ghost" id="dev-share">Compartilhar perfil</button>
      </div>
      <div class="stats" style="margin-top:18px">
        ${stat(p.followers === 1 ? "Seguidor" : "Seguidores", p.followers)}
        ${stat(p.projectsCount === 1 ? "Projeto publicado" : "Projetos publicados", p.projectsCount)}
        ${stat("Visualizações dos projetos", p.totalViews)}
        ${stat("Cliques em Jogar/Abrir/Baixar", p.totalClicks)}
      </div>
      <h2 class="sec proj-sec">Jogos e aplicativos de ${esc(p.name)}</h2>
      ${p.projects && p.projects.length
        ? `<div class="list">${p.projects.map(rowCard).join("")}</div>`
        : `<div class="empty">Ainda sem projetos publicados por aqui.<br>${p.isMe ? "Quando o Daniel aprovar seu primeiro projeto, ele aparece nesta página automaticamente." : "Siga este desenvolvedor para ser avisado quando ele publicar o primeiro projeto aprovado."}</div>`}
    </div>
  </div>`;
}
// Formulário de edição do perfil (painel do dev e ADM do Daniel).
function profileFormHtml(formId, p, errId) {
  const v = p || {};
  const links = v.links || {};
  const field = (label, name, value, ph) => `<div class="field"><label class="lb">${label}</label>
    <input class="in" name="${name}" inputmode="url" maxlength="500" placeholder="${ph}" value="${esc(value || "")}"></div>`;
  return `<div id="${errId}"></div>
  <form id="${formId}" style="margin-top:6px">
    <div class="dev-preview" data-profile-preview>
      ${v.banner ? `<img class="dev-preview-banner" src="${esc(v.banner)}" alt="" onerror="this.style.display='none'">` : `<div class="dev-preview-banner dev-banner-default"><span>Descubra. Jogue. Explore.</span></div>`}
      <div class="dev-preview-head">
        ${profileAvatar({ name: v.displayName || v.name || "?", photo: v.photo, logo: v.logo }, "dev-avatar small")}
        <div><b data-preview-name>${esc(v.displayName || v.name || "")}</b>
        <span data-preview-bio>${esc(v.bio || "Sua apresentação aparece aqui.")}</span></div>
      </div>
    </div>
    <div class="field"><label class="lb">Nome de exibição / estúdio *</label>
      <input class="in" name="displayName" required maxlength="60" value="${esc(v.displayName || v.name || "")}" placeholder="Nome que aparece no seu perfil e nos projetos"></div>
    <div class="field"><label class="lb">Apresentação <small>(até 600 caracteres)</small></label>
      <textarea class="in" name="bio" maxlength="600" placeholder="Conte quem você é, o que cria e o que vem por aí...">${esc(v.bio || "")}</textarea></div>
    ${field("Foto <small>(link da imagem https — opcional)</small>", "photo", v.photo, "https://.../foto.jpg")}
    ${field("Logotipo <small>(link da imagem https — opcional)</small>", "logo", v.logo, "https://.../logo.png")}
    ${field("Banner <small>(link da imagem https, deitada — opcional)</small>", "banner", v.banner, "https://.../banner.jpg")}
    <p style="color:var(--mut);font-size:13.5px;line-height:1.5;margin:0 0 14px">Redes sociais: cole o link completo ou só o @usuário. Deixe vazio o que não tiver. Seu e-mail e contato <b>nunca</b> aparecem no perfil público.</p>
    ${SOCIAL_META.map(([k, label]) => field(label, "link_" + k, links[k],
      k === "site" ? "https://seusite.com.br" : "@seuusuario ou https://...")).join("")}
    <button class="btn" type="submit" style="width:100%;padding:15px">Salvar perfil público</button>
  </form>`;
}
function profilePayloadFromForm(form) {
  const fd = new FormData(form);
  const links = {};
  for (const [k] of SOCIAL_META) links[k] = fd.get("link_" + k);
  return {
    displayName: fd.get("displayName"), bio: fd.get("bio"),
    photo: fd.get("photo"), logo: fd.get("logo"), banner: fd.get("banner"), links,
  };
}
function bindProfilePreview(form) {
  if (!form) return;
  const nameEl = form.querySelector("[data-preview-name]");
  const bioEl = form.querySelector("[data-preview-bio]");
  form.addEventListener("input", () => {
    const fd = new FormData(form);
    if (nameEl) nameEl.textContent = String(fd.get("displayName") || "").trim() || "Seu nome";
    if (bioEl) bioEl.textContent = String(fd.get("bio") || "").trim() || "Sua apresentação aparece aqui.";
  });
}
async function toggleFollow() {
  const p = state.devProfile;
  if (!p) return;
  if (!state.user) {
    state.pendingFollow = p.slug;
    state.favAuthOpen = true;
    rerenderKeepScroll();
    return;
  }
  const want = !p.following;
  p.following = want;
  p.followers = Math.max(0, (p.followers || 0) + (want ? 1 : -1));
  rerenderKeepScroll();
  try {
    const r = await api("/api/follow", { method: "POST",
      body: JSON.stringify({ slug: p.slug, following: want }) });
    p.following = r.following; p.followers = r.followers;
    toast(want ? `Agora você segue ${p.name}. Avisaremos dos lançamentos dele! 👤` : `Você deixou de seguir ${p.name}.`);
    rerenderKeepScroll();
  } catch (e) {
    p.following = !want;
    p.followers = Math.max(0, (p.followers || 0) + (want ? -1 : 1));
    toast(e.message);
    rerenderKeepScroll();
  }
}
/* ===== Etapa 12: Comunidade e Interação entre Usuários =====
   Feed de publicações vinculado ao perfil público do autor. Comentários
   daqui são das publicações (não confundir com avaliações da etapa 6).
   Visitante lê; publicar/curtir/comentar exige conta. */
function communityAuthorHtml(author) {
  const name = esc(author.name || "Usuário do MUNDO APP");
  return `<span class="com-author">
    ${profileAvatar({ name: author.name, photo: author.photo, logo: author.logo }, "dev-avatar small com-avatar")}
    ${author.slug
      ? `<button type="button" class="creator-link" data-dev="${esc(author.slug)}" title="Ver perfil de ${name}">${name}</button>`
      : `<b>${name}</b>`}
  </span>`;
}
function communityProjectOptions(selected) {
  const mine = (state.community && state.community.myProjects) || [];
  const mineIds = new Set(mine.map((i) => i.id));
  const share = (state.data ? state.data.items : []).filter((i) => !mineIds.has(i.id));
  const sel = (v) => selected === v ? " selected" : "";
  return `<option value=""${sel("")}>Sem projeto vinculado</option>
    ${mine.length ? `<optgroup label="Meu projeto aprovado">${mine.map((i) =>
      `<option value="own:${esc(i.id)}"${sel("own:" + i.id)}>${esc(i.name)}</option>`).join("")}</optgroup>` : ""}
    ${share.length ? `<optgroup label="Compartilhar projeto aprovado">${share.map((i) =>
      `<option value="share:${esc(i.id)}"${sel("share:" + i.id)}>${esc(i.name)} — de ${esc(i.devName || i.creator)}</option>`).join("")}</optgroup>` : ""}`;
}
function communityComposeHtml() {
  const c = state.community;
  if (!c) return `<div class="empty">Carregando a Comunidade...</div>`;
  if (!c.canPost) {
    return `<div class="disc-card">
      <b>Participe da Comunidade 💬</b>
      <p>Veja as novidades dos desenvolvedores. Para publicar, curtir e comentar, entre na sua conta gratuita.</p>
      <button class="btn" id="community-login" style="width:100%;padding:14px">Entrar ou criar conta grátis</button>
    </div>`;
  }
  const pending = state.pendingShareProject ? "share:" + state.pendingShareProject : "";
  return `<div class="review-box">
    <b>Publicar como ${esc(c.author ? c.author.name : "você")}</b>
    <p style="color:var(--mut);font-size:13.5px;line-height:1.5;margin:6px 0 12px">Conte uma novidade, mostre uma imagem ou compartilhe um projeto aprovado. Projeto ainda aguardando aprovação não pode ser divulgado.</p>
    <div id="community-err"></div>
    <form id="community-form">
      <div class="field"><label class="lb">Texto <small>(até 1000 caracteres, no máximo 2 links https)</small></label>
        <textarea class="in" name="text" maxlength="1000" placeholder="O que você quer contar para a comunidade?"></textarea></div>
      <div class="field"><label class="lb">Imagem <small>(link https — opcional)</small></label>
        <input class="in" name="image" inputmode="url" maxlength="500" placeholder="https://.../imagem.jpg"></div>
      <div class="field"><label class="lb">Projeto <small>(opcional — só aprovado)</small></label>
        <select class="in" name="project">${communityProjectOptions(pending)}</select></div>
      <button class="btn" type="submit" style="width:100%;padding:14px">Publicar na Comunidade</button>
    </form>
  </div>`;
}
function communityReportFormHtml(postId, commentId) {
  return `<form class="report-review-form community-report-form" data-post-id="${postId}" data-comment-id="${commentId || ""}">
    <div class="field"><label class="lb">Motivo da denúncia</label>
      <select class="in" name="reason">
        <option>Ofensivo ou xingamento</option><option>Spam ou propaganda</option>
        <option>Informação falsa</option><option>Conteúdo impróprio</option><option>Outro motivo</option>
      </select></div>
    <div class="adm-btns">
      <button class="btn small danger" type="submit">Enviar denúncia ao Daniel</button>
      <button class="btn small gray" type="button" data-community-report-cancel>Cancelar</button>
    </div>
  </form>`;
}
function communityCommentHtml(post, c, isReply) {
  const editing = state.editingComment === c.id;
  const reporting = state.communityReport && state.communityReport.postId === post.id &&
    state.communityReport.commentId === c.id;
  return `<article class="comment ${isReply ? "com-reply" : ""}">
    <div class="comment-head">${communityAuthorHtml(c.author)}
      ${c.mine ? '<span class="status approved">Você</span>' : ""}
      ${c.status === "hidden" ? '<span class="status rejected">Oculto pela moderação</span>' : ""}
    </div>
    ${editing ? `<form class="community-comment-edit" data-post-id="${post.id}" data-comment-id="${c.id}" style="margin-top:10px">
        <div class="field"><textarea class="in" name="text" maxlength="600" required>${esc(c.text)}</textarea></div>
        <div class="adm-btns">
          <button class="btn small" type="submit">Salvar</button>
          <button class="btn small gray" type="button" data-community-edit-comment-cancel>Cancelar</button>
        </div>
      </form>`
      : `<p>${esc(c.text)}</p>
      <div class="comment-meta">${fmtDateTime(c.createdAt)}${c.edited ? " · editado" : ""}
        ${state.community && state.community.canPost ? ` · <button type="button" class="link-btn com-action" data-community-reply="${post.id}" data-parent="${c.id}" data-name="${esc(c.author.name)}">Responder</button>` : ""}
        ${c.mine ? ` · <button type="button" class="link-btn com-action" data-community-edit-comment="${c.id}">Editar</button>
          · <button type="button" class="link-btn" data-community-del-comment="${post.id}" data-comment="${c.id}">Excluir</button>`
          : state.community && state.community.canPost
            ? (c.reportedByMe ? " · <span>Denúncia enviada ✓</span>"
              : ` · <button type="button" class="link-btn" data-community-report="${post.id}" data-comment="${c.id}">Denunciar</button>`)
            : ""}
      </div>
      ${reporting ? communityReportFormHtml(post.id, c.id) : ""}`}
    ${(c.replies || []).length ? `<div class="com-replies">${c.replies.map((r) => communityCommentHtml(post, r, true)).join("")}</div>` : ""}
  </article>`;
}
function communityCommentsHtml(post) {
  const open = state.communityOpen[post.id];
  if (!open) return "";
  const reply = state.replyTo && state.replyTo.postId === post.id ? state.replyTo : null;
  return `<div class="com-comments">
    ${open.comments && open.comments.length
      ? `<div class="comments">${open.comments.map((c) => communityCommentHtml(post, c, false)).join("")}</div>`
      : `<div class="empty">Ainda sem comentários. Seja o primeiro a comentar!</div>`}
    ${state.community && state.community.canPost ? `
    <form class="community-comment-form" data-post-id="${post.id}" style="margin-top:12px">
      ${reply ? `<div class="note" style="margin-bottom:10px">Respondendo <b>${esc(reply.name)}</b>.
        <button type="button" class="link-btn com-action" data-community-reply-cancel>Cancelar resposta</button></div>` : ""}
      <div class="field"><label class="lb">${reply ? "Sua resposta" : "Seu comentário"} <small>(até 600 caracteres)</small></label>
        <textarea class="in" name="text" maxlength="600" required placeholder="Escreva com respeito..."></textarea></div>
      <button class="btn small" type="submit">${reply ? "Responder" : "Comentar"}</button>
    </form>`
    : `<button class="btn ghost" id="community-login-comments" style="width:100%;padding:13px;margin-top:12px">Entrar para comentar</button>`}
  </div>`;
}
function communityPostHtml(post) {
  const editing = state.editingPost === post.id;
  const reporting = state.communityReport && state.communityReport.postId === post.id &&
    !state.communityReport.commentId;
  const selectedProject = post.project ? (post.projectKind || "share") + ":" + post.project.id : "";
  return `<article class="adm-card com-post" id="com-post-${post.id}">
    <div class="comment-head">${communityAuthorHtml(post.author)}
      ${post.mine ? '<span class="status approved">Você</span>' : ""}
      ${post.status === "hidden" ? '<span class="status rejected">Oculta pela moderação</span>' : ""}
      <span style="margin-left:auto;color:var(--mut);font-size:12.5px;font-weight:600">${fmtDateTime(post.createdAt)}${post.edited ? " · editado" : ""}</span>
    </div>
    ${post.status === "hidden" && post.mine ? `<div class="err" style="margin-top:12px">Sua publicação foi <b>ocultada pela moderação</b> e saiu do feed. Edite o conteúdo para republicar, ou exclua.</div>` : ""}
    ${editing ? `<form class="community-edit-form" data-post-id="${post.id}" style="margin-top:12px">
        <div class="field"><label class="lb">Texto <small>(até 1000 caracteres)</small></label>
          <textarea class="in" name="text" maxlength="1000">${esc(post.text)}</textarea></div>
        <div class="field"><label class="lb">Imagem <small>(link https — opcional)</small></label>
          <input class="in" name="image" inputmode="url" maxlength="500" value="${esc(post.image || "")}"></div>
        <div class="field"><label class="lb">Projeto <small>(opcional — só aprovado)</small></label>
          <select class="in" name="project">${communityProjectOptions(selectedProject)}</select></div>
        <div class="adm-btns">
          <button class="btn small" type="submit">Salvar alterações</button>
          <button class="btn small gray" type="button" data-community-edit-cancel>Cancelar</button>
        </div>
      </form>`
      : `${post.text ? `<p class="desc" style="margin-top:12px">${esc(post.text)}</p>` : ""}
      ${post.image ? `<img class="com-image" src="${esc(post.image)}" alt="Imagem da publicação de ${esc(post.author.name)}" loading="lazy" onerror="this.style.display='none'">` : ""}
      ${post.project ? `<div class="com-project">
          <span class="badge ${post.projectKind === "own" ? "tested" : "free"}">${post.projectKind === "own" ? "Projeto do autor" : "Projeto compartilhado"}</span>
          ${rowCard(post.project)}
        </div>` : ""}
      <div class="com-actions">
        <button type="button" class="chip-btn ${post.likedByMe ? "on" : ""}" data-community-like="${post.id}" aria-pressed="${!!post.likedByMe}">👍 ${post.likes || 0}</button>
        <button type="button" class="chip-btn" data-community-comments="${post.id}">💬 ${post.commentsCount || 0}</button>
        <button type="button" class="chip-btn" data-community-share="${post.id}">Compartilhar</button>
        ${post.mine ? `<button type="button" class="chip-btn" data-community-edit="${post.id}">Editar</button>
          <button type="button" class="chip-btn" data-community-del="${post.id}" style="color:var(--red)">Excluir</button>`
          : state.community && state.community.canPost
            ? (post.reportedByMe ? `<span style="color:var(--mut);font-size:13px;font-weight:600">Denúncia enviada ✓</span>`
              : `<button type="button" class="chip-btn" data-community-report="${post.id}" style="color:var(--red)">Denunciar</button>`)
            : ""}
      </div>
      ${reporting ? communityReportFormHtml(post.id, "") : ""}
      ${communityCommentsHtml(post)}`}
  </article>`;
}
function renderCommunity() {
  const c = state.community;
  if (state.communityPostId) {
    if (state.communityUnavailable) {
      return `<section><div class="wrap">
        <button class="btn small gray" id="community-back">← Voltar para a Comunidade</button>
        <div class="empty" style="margin-top:16px"><b style="color:var(--ink);font-size:17px">Publicação não encontrada</b><br>
        Ela pode ter sido excluída ou ocultada pela moderação.</div>
      </div></section>`;
    }
    if (!state.communitySingle)
      return `<section><div class="wrap"><div class="empty">Carregando publicação...</div></div></section>`;
    return `<section><div class="wrap">
      <button class="btn small gray" id="community-back">← Voltar para a Comunidade</button>
      <h2 class="sec" style="margin-top:16px">Publicação na Comunidade</h2>
      ${communityPostHtml(state.communitySingle)}
    </div></section>`;
  }
  const sortBtn = (v, label) => `<button type="button" class="chip-btn ${state.communitySort === v ? "on" : ""}" data-community-sort="${v}">${label}</button>`;
  return `<section><div class="wrap">
    <h2 class="sec">Comunidade 💬</h2>
    <p class="sec-sub">Novidades dos desenvolvedores e conversa da comunidade do MUNDO APP. Respeito sempre — o Daniel modera publicações e comentários.</p>
    ${communityComposeHtml()}
    <div class="chip-row" style="margin-top:18px">${sortBtn("recent", "Mais recentes")}${sortBtn("popular", "Populares")}</div>
    ${!c ? `<div class="empty">Carregando a Comunidade...</div>`
      : c.posts.length ? c.posts.map(communityPostHtml).join("")
      : `<div class="empty"><b style="color:var(--ink)">Ainda não há publicações por aqui.</b><br>${c.canPost ? "Seja o primeiro a publicar uma novidade!" : "Entre na sua conta para fazer a primeira publicação."}</div>`}
    ${c && c.hasMore ? `<button class="btn ghost" id="community-more" style="width:100%;padding:14px">Carregar mais publicações</button>` : ""}
  </div></section>`;
}
function communityProjectPayload(form) {
  const fd = new FormData(form);
  const raw = String(fd.get("project") || "");
  const [kind, ...rest] = raw.split(":");
  return {
    text: fd.get("text"), image: fd.get("image"),
    projectId: raw ? rest.join(":") : "", projectKind: raw ? kind : "",
  };
}
function refreshCommunityPost(updated) {
  if (!updated) return;
  if (state.community) {
    const idx = state.community.posts.findIndex((x) => x.id === updated.id);
    if (idx >= 0) state.community.posts[idx] = { ...state.community.posts[idx], ...updated, comments: undefined };
  }
  if (state.communitySingle && state.communitySingle.id === updated.id) state.communitySingle = updated;
  if (updated.comments) state.communityOpen[updated.id] = updated;
}

function renderPortal() {
  const app = $("#app");
  const items = visibleItems();
  const featured = items.filter((i) => i.featuredActive);
  const sponsored = items.filter((i) => i.sponsored && i.featuredActive);
  const cats = ["Em alta", "Destaques", ...state.data.categories];
  const radar = state.data.radar;

  let main = "";
  if (state.view === "vitrine") {
    if (state.search || state.category !== "Em alta" && state.category !== "Destaques") {
      const list = state.category !== "Em alta" && state.category !== "Destaques" && !state.search
        ? items.filter((i) => i.category === state.category) : items;
      main = `<section><div class="wrap"><h2 class="sec">${state.search ? "Resultados da busca" : esc(state.category)}</h2>
        ${list.length ? `<div class="list">${list.map(rowCard).join("")}</div>`
          : `<div class="empty">Nada por aqui ainda.${state.filter === "apps" ? "<br>Os primeiros aplicativos estão chegando — criadores podem enviar o seu na aba Enviar." : ""}</div>`}
      </div></section>`;
    } else {
      main = `
      ${featured.length ? `<section><div class="wrap"><h2 class="sec">Jogos e apps em destaque</h2></div>
        <div class="carousel">${featured.map((it) => `
          <div class="feat">
            <div class="banner" data-open="${it.id}">
              <span class="tag ${it.sponsored ? "paid" : ""}">${it.sponsored ? "PATROCINADO" : (it.priceType === "pago" ? esc(priceLabel(it)) : (it.type === "app" ? "APP GRÁTIS" : "JOGO GRÁTIS NO CELULAR"))}</span>
              <img src="${esc(it.cover)}" alt="Capa de ${esc(it.name)}" onerror="this.src='/capa.png'">
            </div>
            ${rowCard(it)}
          </div>`).join("")}</div></section>` : ""}
      ${sponsored.length ? `<section><div class="wrap"><h2 class="sec">Patrocinados</h2>
        <div class="list">${sponsored.map(rowCard).join("")}</div></div></section>` : ""}
      ${discoverySections(items, featured, sponsored)}
      ${!items.length ? `<section><div class="wrap"><div class="empty">Ainda não há ${state.filter === "apps" ? "aplicativos" : "itens"} por aqui.<br>Criadores podem enviar o seu na aba <b>Enviar</b>.</div></div></section>` : ""}
      <section><div class="wrap">
        <div class="radar"><b>Radar de Vagas de Destaque</b>
          <p>${radar.livres} de ${radar.vagas} vagas livres para destacar seu jogo ou app na vitrine. Envie o seu e escolha Destaque de 7 ou 30 dias.</p>
          <div class="bar"><i style="width:${radar.vagas ? Math.round(radar.ocupadas / radar.vagas * 100) : 0}%"></i></div>
        </div>
        <div class="cover-sig"><img src="/capa.png" alt="Capa do MUNDO APP">
          <p><b>Descubra. Jogue. Explore.</b> Um universo de jogos e aplicativos para você se divertir! · MUNDO APP, criado por Daniel</p></div>
      </div></section>`;
    }
  } else if (state.view === "explorar") {
    const byCat = state.data.categories.map((c) => ({
      c, n: state.data.items.filter((i) => i.category === c).length,
    }));
    main = `${favoritesCard()}${popularCatsSection(items)}
      <section><div class="wrap"><h2 class="sec">Explorar categorias</h2>
      <div class="catgrid">${byCat.map(({ c, n }) =>
        `<button data-cat="${esc(c)}">${esc(c)}<span>${n ? n + (n === 1 ? " item" : " itens") : "Em breve"}</span></button>`).join("")}
      </div></div></section>
      <section><div class="wrap"><h2 class="sec">Tudo no MUNDO APP</h2>
      ${items.length ? `<div class="grid">${items.map((it) => `
        <div class="gcard" data-open="${it.id}"><div class="gcard-imgwrap"><img src="${esc(it.cover)}" alt="" loading="lazy" onerror="this.src='/capa.png'">${favBtn(it)}</div>
        <b>${esc(it.name)}</b><span>${creatorLink(it)} · ${ratingText(it)}</span>${badges(it)}</div>`).join("")}</div>`
        : `<div class="empty">Nada por aqui ainda.</div>`}
      </div></section>`;
  } else if (state.view === "comunidade") {
    main = renderCommunity();
  } else if (state.view === "enviar") {
    main = renderEnviar();
  } else if (state.view === "conta") {
    main = renderConta();
  }

  const headerTools = `<div class="search">${ICONS.search}<input id="q" type="search" placeholder="Pesquisar jogos e apps" value="${esc(state.search)}" autocomplete="off"></div>
    <div class="seg">
      <button data-filter="tudo" class="${state.filter === "tudo" ? "on" : ""}">Tudo</button>
      <button data-filter="jogos" class="${state.filter === "jogos" ? "on" : ""}">${ICONS.pad} Jogos</button>
      <button data-filter="apps" class="${state.filter === "apps" ? "on" : ""}">${ICONS.phone} Apps</button>
    </div>`;
  app.innerHTML = `
  <header class="top"><div class="wrap">
    <div class="brand"><h1><img src="/logo-mundo-app.png?v=4" alt="MUNDO APP"></h1>
      <p><b>Descubra. Jogue. Explore.</b>por Daniel</p>
      ${bellBtn()}
      <button class="btn small ${state.user ? "" : "ghost"}" id="account-btn">${state.user ? "Minha área" : "Entrar"}</button>
    </div>
    ${state.view === "comunidade" ? "" : headerTools}
  </div>
  ${state.view === "vitrine" ? `<div class="chips">${cats.map((c) =>
    `<button data-chip="${esc(c)}" class="${state.category === c ? "on" : ""}">${esc(c)}</button>`).join("")}</div>` : ""}
  </header>
  <main>${main}</main>
  <nav class="bottom">
    <button data-view="vitrine" class="${state.view === "vitrine" ? "on" : ""}">${ICONS.grid}Vitrine</button>
    <button data-view="explorar" class="${state.view === "explorar" ? "on" : ""}">${ICONS.compass}Explorar</button>
    <button data-view="comunidade" class="${state.view === "comunidade" ? "on" : ""}">${ICONS.users}Comunidade</button>
    <button data-view="enviar" class="${state.view === "enviar" ? "on" : ""}">${ICONS.plus}Enviar</button>
  </nav>
  ${state.devProfile ? renderDevProfile(state.devProfile) : state.devUnavailable ? renderDevUnavailable() : ""}
  ${state.detail ? renderDetail(state.detail) : state.detailUnavailable ? renderUnavailable() : ""}
  ${state.favAuthOpen ? renderFavAuth() : ""}
  ${state.notifOpen && state.user ? renderNotifCenter() : ""}`;
  bindPortal();
}

function planPrice(plan) {
  const s = state.data.settings;
  const v = plan === "d7" ? s.price7 : plan === "d30" ? s.price30 : "";
  return v ? (/^r\$/i.test(v) ? v : "R$ " + v) : "valor a combinar";
}
// Etapa 9: Minha Biblioteca — jogos/apps salvos com o coração, sincronizados
// na conta. Projeto que saiu da vitrine aparece indisponível, sem acesso.
function libraryHtml() {
  const entries = state.library;
  const counts = { total: entries ? entries.length : 0,
    jogo: entries ? entries.filter((e) => e.item.type !== "app").length : 0,
    app: entries ? entries.filter((e) => e.item.type === "app").length : 0 };
  const tab = (v, label, n) => `<button type="button" data-libtab="${v}" class="${state.libraryTab === v ? "on" : ""}">${label} (${n})</button>`;
  let list = entries ? entries.slice() : [];
  if (state.libraryTab !== "todos")
    list = list.filter((e) => (state.libraryTab === "app") === (e.item.type === "app"));
  if (state.librarySearch) {
    const q = state.librarySearch.toLowerCase();
    list = list.filter((e) => (e.item.name + " " + (e.item.creator || "") + " " + (e.item.category || "")).toLowerCase().includes(q));
  }
  if (state.librarySort === "name") list.sort((a, b) => a.item.name.localeCompare(b.item.name));
  else if (state.librarySort === "rating")
    list.sort((a, b) => ((b.item.rating || {}).score || 0) - ((a.item.rating || {}).score || 0)
      || ((b.item.rating || {}).count || 0) - ((a.item.rating || {}).count || 0));
  else list.sort((a, b) => String(b.savedAt || "").localeCompare(String(a.savedAt || "")));
  const row = (e) => {
    const it = e.item;
    if (!e.available) return `<div class="rowcard lib-unavailable">
      <img class="ic" src="${esc(it.cover)}" alt="" onerror="this.src='/icon-192.png'">
      <div class="tt" style="cursor:default"><b>${esc(it.name)}</b>
        <span>Indisponível no momento — saiu da vitrine. Só dá para remover da biblioteca.</span></div>
      <button class="btn small gray" data-lib-remove="${it.id}">Remover</button>
    </div>`;
    return `<div class="rowcard">
      <img class="ic" src="${esc(it.cover)}" alt="" loading="lazy" data-open="${it.id}" onerror="this.src='/icon-192.png'">
      <div class="tt" data-open="${it.id}"><b>${esc(it.name)}</b>
        <span>${creatorLink(it)} · ${esc(it.category)} · ${ratingText(it)}</span>${badges(it)}
        <span class="lib-saved">Salvo em ${fmtDate(e.savedAt)}</span></div>
      ${favBtn(it)}
      <button class="btn small" data-play="${it.id}">${actionLabel(it)}</button>
    </div>`;
  };
  return `<h2 class="sec">Minha Biblioteca</h2>
    <p style="color:var(--mut);font-size:13.5px;line-height:1.5;margin:-4px 0 12px">Jogos e aplicativos que você salvou com o coração. Fica guardado na sua conta: sair e entrar de novo, ou abrir em outro aparelho, continua aqui.</p>
    <div class="seg" style="margin:0 0 12px">${tab("todos", "Todos", counts.total)}${tab("jogo", "Jogos", counts.jogo)}${tab("app", "Aplicativos", counts.app)}</div>
    <div class="lib-tools">
      <div class="search" style="margin:0;flex:1">${ICONS.search}<input id="lib-q" type="search" placeholder="Pesquisar na biblioteca" value="${esc(state.librarySearch)}" autocomplete="off"></div>
      <select class="in lib-sort" id="lib-sort" aria-label="Ordenar biblioteca">
        <option value="recent" ${state.librarySort === "recent" ? "selected" : ""}>Salvos recentemente</option>
        <option value="name" ${state.librarySort === "name" ? "selected" : ""}>Nome</option>
        <option value="rating" ${state.librarySort === "rating" ? "selected" : ""}>Melhor avaliação</option>
      </select>
    </div>
    ${!entries ? `<div class="empty">Carregando sua biblioteca...</div>`
      : list.length ? `<div class="list">${list.map(row).join("")}</div>`
      : `<div class="empty">${counts.total ? "Nada encontrado com essa busca/filtro." : "Sua biblioteca está vazia.<br>Toque no <b>coração</b> de um jogo ou aplicativo na vitrine para salvar aqui."}</div>`}`;
}
async function loadLibrary() {
  if (!state.user) { state.library = null; state.favoriteIds = []; return; }
  const r = await api("/api/library");
  state.library = r.entries || [];
  state.favoriteIds = r.favoriteIds || [];
}
function renderFavAuth() {
  if (state.user && state.recoveryCode) {
    return `<div class="sheet-overlay" id="fav-auth-overlay"><div class="sheet">
      <b style="font-size:17px">Guarde seu código de recuperação</b>
      <p style="color:var(--mut);font-size:14px;line-height:1.55">Ele aparece só agora. Anote ou tire um print — é com ele que você cria uma senha nova se esquecer. Já concluímos o que você pediu.</p>
      <div class="code-box" style="margin:12px 0">${esc(state.recoveryCode)}</div>
      <button class="btn" id="fav-code-saved" style="width:100%;padding:14px">Já guardei o código</button>
    </div></div>`;
  }
  const mode = state.favAuthMode;
  const it = state.pendingFavorite && state.data
    ? state.data.items.find((i) => i.id === state.pendingFavorite) : null;
  const following = state.pendingFollow && state.devProfile && state.devProfile.slug === state.pendingFollow
    ? state.devProfile : null;
  return `<div class="sheet-overlay" id="fav-auth-overlay"><div class="sheet">
    <button class="sheet-close" id="fav-auth-close" aria-label="Fechar">✕</button>
    <b style="font-size:17px">${following ? "Entre para seguir " + esc(following.name)
      : "Entre para salvar " + (it ? "“" + esc(it.name) + "”" : "nos favoritos")}</b>
    <p style="color:var(--mut);font-size:14px;line-height:1.55;margin:6px 0 12px">${following
      ? "A conta é gratuita e você passa a receber aviso quando ele publicar um projeto novo aprovado. Você continua nesta página."
      : "A conta é gratuita e sua biblioteca fica guardada nela, em qualquer aparelho. Você continua nesta página."}</p>
    <div class="seg" style="margin:0 0 14px">
      <button type="button" data-favauthmode="login" class="${mode === "login" ? "on" : ""}">Entrar</button>
      <button type="button" data-favauthmode="register" class="${mode === "register" ? "on" : ""}">Criar conta grátis</button>
    </div>
    <div id="fav-auth-err"></div>
    <form id="fav-auth-form" data-mode="${mode}">
      ${mode === "register" ? `<div class="field"><label class="lb">Seu nome *</label><input class="in" name="name" required maxlength="60" autocomplete="name"></div>` : ""}
      <div class="field"><label class="lb">E-mail *</label><input class="in" name="email" type="email" required autocomplete="email"></div>
      ${passField(mode === "register" ? "Crie uma senha *" : "Senha *", "password", `required autocomplete="${mode === "register" ? "new-password" : "current-password"}"${mode === "register" ? ' placeholder="Pelo menos 6 caracteres"' : ""}`)}
      ${mode === "register" ? passField("Repita a senha *", "password2", 'required autocomplete="new-password"') : ""}
      <button class="btn" type="submit" style="width:100%;padding:14px">${mode === "register" ? "Criar conta e continuar" : "Entrar e continuar"}</button>
    </form>
  </div></div>`;
}
function renderConta() {
  if (state.recoveryCode) {
    return `<section><div class="wrap">
      <h2 class="sec">Guarde seu código de recuperação</h2>
      <div class="note">Este código aparece <b>só agora</b>. Anote ou tire um print e guarde num lugar seguro.
      Se você esquecer a senha, é com ele que você cria uma nova — sem ele, só o Daniel consegue gerar outro pelo painel.</div>
      <div class="code-box" id="recovery-code">${esc(state.recoveryCode)}</div>
      <button class="btn ghost" id="copy-code" style="width:100%;padding:14px;margin-bottom:10px">Copiar código</button>
      <button class="btn" id="code-saved" style="width:100%;padding:15px">Já guardei, ir para minha área</button>
    </div></section>`;
  }
  if (state.user) {
    const list = state.myProjects;
    const d = state.dashboard || { total: list.length, pendentes: 0, emCorrecao: 0, aprovados: 0, recusados: 0, pausados: 0, visualizacoes: 0, cliques: 0 };
    const stat = (label, value) => `<div class="stat"><b>${value || 0}</b><span>${label}</span></div>`;
    return `<section><div class="wrap">
      <h2 class="sec">Painel do desenvolvedor</h2>
      <div class="adm-card" style="margin-bottom:16px">
        <b>${esc(state.user.name)}</b>
        <div class="info"><span>Conta de desenvolvedor:</span> ${esc(state.user.email)}</div>
        <div class="adm-btns">
          <button class="btn small" id="new-project">+ Adicionar novo projeto</button>
          <button class="btn small gray" id="logout-dev">Sair</button>
        </div>
      </div>
      <h2 class="sec">Meu perfil público</h2>
      <div class="disc-card" style="margin-bottom:18px">
        <b>👤 ${esc((state.myProfile && state.myProfile.displayName) || state.user.name)}</b>
        <p>Sua página pública no MUNDO APP: foto, apresentação, redes sociais, seguidores e seus projetos aprovados. Compartilhe o link para as pessoas te seguirem e serem avisadas dos seus lançamentos.${state.myProfile && state.myProfile.hidden ? "<br><b>Seu perfil está oculto pela moderação</b> e não aparece para visitantes." : ""}</p>
        <p style="word-break:break-all"><b>${esc(location.origin)}/dev/${esc((state.myProfile && state.myProfile.slug) || state.user.profileSlug || "")}</b>${state.myProfile ? ` · ${state.myProfile.followers || 0} seguidor(es)` : ""}</p>
        <div class="adm-btns">
          <button class="btn small" data-dev="${esc((state.myProfile && state.myProfile.slug) || state.user.profileSlug || "")}">Ver meu perfil</button>
          <button class="btn small ghost" id="profile-form-toggle">${state.profileFormOpen ? "Fechar edição" : "Editar perfil"}</button>
          <button class="btn small ghost" id="profile-share-mine">Compartilhar</button>
        </div>
        ${state.profileFormOpen && state.myProfile ? profileFormHtml("profile-form", state.myProfile, "profile-err") : ""}
      </div>
      ${libraryHtml()}
      <h2 class="sec">Resumo dos meus projetos</h2>
      <div class="stats">
        ${stat("Projetos no total", d.total)}
        ${stat("Aguardando aprovação", d.pendentes)}
        ${stat("Em correção", d.emCorrecao)}
        ${stat("Aprovados na vitrine", d.aprovados)}
        ${stat("Recusados", d.recusados)}
        ${stat("Pausados", d.pausados)}
        ${stat("Visualizações das fichas", d.visualizacoes)}
        ${stat("Cliques em Jogar/Abrir/Baixar", d.cliques)}
      </div>
      <p style="color:var(--mut);font-size:13.5px;line-height:1.5;margin-top:0">Visualizações e cliques são contados de verdade a partir desta etapa (o mesmo aparelho conta uma vez por dia em cada projeto, e suas próprias visitas não contam).</p>
      <h2 class="sec">Notificações${state.unread ? ` (${state.unread} nova${state.unread > 1 ? "s" : ""})` : ""}</h2>
      <div class="disc-card" style="margin-bottom:18px">
        <b>🔔 Central de notificações</b>
        <p>${state.unread
          ? `Você tem <b>${state.unread} notificação${state.unread > 1 ? "ões" : ""} não lida${state.unread > 1 ? "s" : ""}</b>: lançamentos, favoritos atualizados, categorias favoritas, comunicados do Daniel e avisos dos seus projetos.`
          : "Lançamentos, favoritos atualizados, categorias favoritas, comunicados do Daniel e avisos dos seus projetos (aprovação, recusa, pausa, destaque e Pix) ficam na central do sino, no topo."}</p>
        <button class="btn small" id="open-notif-center">Abrir central de notificações</button>
      </div>
      <h2 class="sec">Meus jogos e aplicativos</h2>
      ${list.length ? list.map((it) => `
        <div class="adm-card">
          <div class="rowcard">
            <img class="ic" src="${esc(it.cover)}" alt="" onerror="this.src='/icon-192.png'">
            <div class="tt"><b>${esc(it.name)}</b><span>${esc(it.category)} · ${ratingText(it)}</span>${badges(it)}</div>
            ${statusBadge(it)}
          </div>
          <div class="info">
            ${it.status === "pending" ? "Aguardando análise do Daniel para aparecer na vitrine."
              : it.status === "changes_requested" ? "O Daniel pediu alterações. Corrija pelo motivo abaixo e reenvie para nova análise."
              : it.status === "rejected" ? "Foi recusado. Corrija pelo motivo abaixo e reenvie para nova análise."
              : it.paused ? "Pausado pelo Daniel (link em verificação)."
              : "Aprovado e na vitrine do MUNDO APP."}
            <br><span>Versão:</span> ${esc(it.version || "1.0.0")}
            <br><span>Visualizações:</span> ${it.stats ? it.stats.views : 0} · <span>Cliques:</span> ${it.stats ? it.stats.clicks : 0}
            ${it.featuredActive ? `<br><span>Destaque:</span> ${it.sponsored ? "Patrocinado até " + fmtDate(it.featuredUntil) : "Editorial"}` : ""}
            <br><span>Plano:</span> ${it.plan === "d7" ? "Destaque 7 dias" : it.plan === "d30" ? "Destaque 30 dias" : "Base"}
          </div>
          ${it.decision && it.decision.reason && (it.status === "changes_requested" || it.status === "rejected")
            ? `<div class="decision-box ${it.status === "rejected" ? "rejected" : ""}"><b>${it.status === "rejected" ? "Motivo da recusa" : "O que o Daniel pediu para corrigir"}:</b><br>${esc(it.decision.reason)}<br><span style="font-size:12.5px">${fmtDateTime(it.decision.at)}</span></div>`
            : it.decision && it.decision.reason && it.status === "approved"
              ? `<div class="decision-box approved"><b>Observação do Daniel na aprovação:</b><br>${esc(it.decision.reason)}</div>` : ""}
          <div class="adm-btns">
            <button class="btn small ${it.status === "changes_requested" || it.status === "rejected" ? "" : "ghost"}" data-edit="${it.id}">${it.status === "changes_requested" || it.status === "rejected" ? "Corrigir e reenviar" : "Editar"}</button>
            <button class="btn small ghost" data-history="${it.id}">${state.historyFor === it.id ? "Fechar histórico" : "Histórico"}</button>
            <button class="btn small danger" data-del="${it.id}">Excluir</button>
          </div>
          ${state.historyFor === it.id ? `<div class="hist">
            <b>Histórico de atualizações</b>
            ${(it.history && it.history.length) ? it.history.map((h) =>
              `<div class="hist-item"><span>${fmtDateTime(h.at)}</span>${esc(h.label)}${h.reason ? `<br><b>Motivo:</b> ${esc(h.reason)}` : ""}</div>`).join("")
              : `<div class="hist-item">Nenhum evento registrado ainda. Envios, edições e decisões do Daniel aparecem aqui com data.</div>`}
          </div>` : ""}
        </div>`).join("")
        : `<div class="empty">Você ainda não enviou nenhum projeto.<br>Toque em <b>Adicionar novo projeto</b> para começar.</div>`}
    </div></section>`;
  }
  const mode = state.authMode;
  const tabs = [["login", "Entrar"], ["register", "Criar conta grátis"], ["recover", "Esqueci a senha"]];
  let form = "";
  if (mode === "register") {
    form = `<form id="auth-form" data-mode="register">
      <div class="field"><label class="lb">Seu nome *</label><input class="in" name="name" required maxlength="60" autocomplete="name" placeholder="Nome que aparece nos seus projetos"></div>
      <div class="field"><label class="lb">E-mail *</label><input class="in" name="email" type="email" required autocomplete="email"></div>
      ${passField("Crie uma senha *", "password", 'required autocomplete="new-password" placeholder="Pelo menos 6 caracteres"')}
      ${passField("Repita a senha *", "password2", 'required autocomplete="new-password"')}
      <button class="btn" type="submit" style="width:100%;padding:15px">Criar minha conta grátis</button>
      <p style="color:var(--mut);font-size:13.5px;line-height:1.5">Ao criar a conta, você recebe um <b>código de recuperação</b> para guardar. É ele que permite criar uma senha nova se você esquecer.</p>
    </form>`;
  } else if (mode === "recover") {
    form = `<form id="auth-form" data-mode="recover">
      <div class="field"><label class="lb">E-mail da conta *</label><input class="in" name="email" type="email" required autocomplete="email"></div>
      ${passField("Código de recuperação *", "recoveryCode", 'required placeholder="Ex.: MA-XXXX-XXXX-XXXX" autocomplete="off"')}
      ${passField("Nova senha *", "password", 'required autocomplete="new-password" placeholder="Pelo menos 6 caracteres"')}
      <button class="btn" type="submit" style="width:100%;padding:15px">Criar nova senha e entrar</button>
      <p style="color:var(--mut);font-size:13.5px;line-height:1.5">Perdeu o código também? Fale com o Daniel: ele gera um código novo para você pelo painel.</p>
    </form>`;
  } else {
    form = `<form id="auth-form" data-mode="login">
      <div class="field"><label class="lb">E-mail *</label><input class="in" name="email" type="email" required autocomplete="email"></div>
      ${passField("Senha *", "password", 'required autocomplete="current-password"')}
      <button class="btn" type="submit" style="width:100%;padding:15px">Entrar</button>
    </form>`;
  }
  return `<section><div class="wrap">
    <h2 class="sec">Área do desenvolvedor</h2>
    <p style="color:var(--mut);line-height:1.55;margin-top:0">Visitantes usam a vitrine sem cadastro. Para <b>enviar e gerenciar seus jogos e aplicativos</b>, crie sua conta gratuita de desenvolvedor.</p>
    <div class="seg" style="margin:0 0 18px">${tabs.map(([k, label]) =>
      `<button type="button" data-authmode="${k}" class="${mode === k ? "on" : ""}">${label}</button>`).join("")}</div>
    <div id="auth-err"></div>
    ${form}
  </div></section>`;
}

async function loadMyProjects() {
  if (!state.user) { state.myProjects = []; state.dashboard = null; state.notifications = []; state.unread = 0; return; }
  const r = await api("/api/dev/projects");
  state.myProjects = r.projects;
  state.myProfile = r.profile || null;
  state.dashboard = r.dashboard || null;
  state.notifications = r.notifications || [];
  state.unread = r.unread || 0;
}

function renderEnviar() {
  if (!state.user) {
    return `<section><div class="wrap">
      <h2 class="sec">Enviar jogo ou aplicativo</h2>
      <div class="empty">Para enviar seu jogo ou aplicativo, você precisa de uma <b>conta gratuita de desenvolvedor</b>.<br>
      Assim você acompanha a aprovação e gerencia só os seus projetos.</div>
      <button class="btn" id="go-register" style="width:100%;padding:15px;margin-top:16px">Criar conta grátis</button>
      <button class="btn ghost" id="go-login" style="width:100%;padding:15px;margin-top:10px">Já tenho conta, entrar</button>
    </div></section>`;
  }
  return renderProjectForm(state.editing);
}

function renderProjectForm(it) {
  const s = state.data.settings;
  const v = it || {};
  const sel = (a, b) => a === b ? " selected" : "";
  const type = v.type || "jogo", priceType = v.priceType || "gratis", plan = v.plan || "base";
  return `<section><div class="wrap">
    <h2 class="sec">${it ? "Editar projeto" : "Enviar jogo ou aplicativo"}</h2>
    <p style="color:var(--mut);line-height:1.55;margin-top:0">${it
      ? (it.status === "approved"
        ? "Ao salvar, o projeto <b>volta para Pendente</b> e sai da vitrine até o Daniel aprovar de novo."
        : it.status === "changes_requested" || it.status === "rejected"
          ? "Corrija o que o Daniel apontou abaixo e toque em <b>Corrigir e reenviar</b>: o projeto volta para <b>Pendente</b> e passa por nova análise."
          : "Salve as correções. O projeto continua aguardando a análise do Daniel.")
      : "Preencha e envie. Seu item entra como <b>Pendente</b> e aparece na vitrine depois da aprovação do Daniel."} Contato e comprovante ficam só no painel dele, nunca públicos.</p>
    ${it && it.decision && it.decision.reason && (it.status === "changes_requested" || it.status === "rejected")
      ? `<div class="decision-box ${it.status === "rejected" ? "rejected" : ""}" style="margin-bottom:16px"><b>${it.status === "rejected" ? "Motivo da recusa" : "O que o Daniel pediu para corrigir"}:</b><br>${esc(it.decision.reason)}</div>` : ""}
    <div id="send-err"></div>
    <form id="send-form" data-edit-id="${it ? esc(it.id) : ""}" data-type="${type}" data-price="${priceType}" data-plan="${plan}">
      <div class="field"><label class="lb">O que você está enviando?</label>
        <div class="seg" style="margin:0">
          <button type="button" data-type="jogo" class="${type === "jogo" ? "on" : ""}">${ICONS.pad} Jogo</button>
          <button type="button" data-type="app" class="${type === "app" ? "on" : ""}">${ICONS.phone} Aplicativo</button>
        </div></div>
      <div class="field"><label class="lb">Nome *</label><input class="in" name="name" required maxlength="80" placeholder="Nome do jogo ou app" value="${esc(v.name || "")}"></div>
      <div class="field"><label class="lb">Criador (sua conta)</label><input class="in" name="creator" maxlength="60" value="${esc(state.user.name)}" readonly></div>
      <div class="field"><label class="lb">Categoria</label>
        <select class="in" name="category">${state.data.categories.map((c) => `<option${sel(c, v.category)}>${esc(c)}</option>`).join("")}</select></div>
      <div class="field"><label class="lb">Versão</label><input class="in" name="version" maxlength="20" placeholder="Ex.: 1.0.0" value="${esc(v.version || "1.0.0")}"></div>
      <div class="field"><label class="lb">Descrição</label><textarea class="in" name="desc" maxlength="1200" placeholder="Conte o que é, como joga/usa, o que tem de legal...">${esc(v.desc || "")}</textarea></div>
      <div class="field"><label class="lb">Link da capa (imagem) *</label><input class="in" name="cover" required inputmode="url" placeholder="https://.../capa.jpg" value="${esc(v.cover || "")}"></div>
      <div class="field"><label class="lb">Galeria <small>(links de imagens, um por linha — opcional)</small></label>
        <textarea class="in" name="gallery" placeholder="https://.../foto1.jpg&#10;https://.../foto2.jpg">${esc((v.gallery || []).join("\n"))}</textarea></div>
      <div class="field"><label class="lb">Vídeo de apresentação <small>(link do YouTube, Vimeo ou .mp4 — opcional)</small></label><input class="in" name="video" inputmode="url" maxlength="500" placeholder="https://www.youtube.com/watch?v=..." value="${esc(v.video || "")}"></div>
      <div class="field"><label class="lb">Preço</label>
        <div class="seg" style="margin:0">
          <button type="button" data-price="gratis" class="${priceType === "gratis" ? "on" : ""}">Grátis</button>
          <button type="button" data-price="pago" class="${priceType === "pago" ? "on" : ""}">Pago</button>
        </div></div>
      <div class="field ${priceType === "pago" ? "" : "hidden"}" id="price-field"><label class="lb">Preço (R$)</label><input class="in" name="price" inputmode="decimal" placeholder="Ex.: 9,90" value="${esc(v.price || "")}"></div>
      <div class="field"><label class="lb">Link do jogo/app *</label><input class="in" name="link" required inputmode="url" placeholder="https://..." value="${esc(v.link || "")}"></div>
      <div class="field"><label class="lb">Tipo de link</label>
        <select class="in" name="linkType"><option value="web"${sel("web", v.linkType)}>Web (abre no navegador)</option><option value="apk"${sel("apk", v.linkType)}>APK (baixar Android)</option><option value="externo"${sel("externo", v.linkType)}>Externo (loja/site)</option></select></div>
      <div class="field"><label class="lb">Orientação</label>
        <select class="in" name="orientation"><option${sel("Em pé", v.orientation)}>Em pé</option><option${sel("Deitado", v.orientation)}>Deitado</option><option${sel("Deitado ou em pé", v.orientation)}>Deitado ou em pé</option></select></div>
      <div class="field"><label class="lb">Requisitos <small>(opcional)</small></label><input class="in" name="requirements" maxlength="200" placeholder="Ex.: Android 8+, internet" value="${esc(v.requirements || "")}"></div>
      <div class="field"><label class="lb">Plano de divulgação</label>
        <div class="planos">
          <div class="plano ${plan === "base" ? "on" : ""}" data-plan="base"><div><b>Base</b><p>Entra na vitrine após aprovação.</p></div><span class="pr">Grátis</span></div>
          <div class="plano ${plan === "d7" ? "on" : ""}" data-plan="d7"><div><b>Destaque 7 dias</b><p>Carrossel de destaques + selo Patrocinado por 7 dias, após confirmação do Pix.</p></div><span class="pr">${esc(planPrice("d7"))}</span></div>
          <div class="plano ${plan === "d30" ? "on" : ""}" data-plan="d30"><div><b>Destaque 30 dias</b><p>Carrossel de destaques + selo Patrocinado por 30 dias, após confirmação do Pix.</p></div><span class="pr">${esc(planPrice("d30"))}</span></div>
        </div></div>
      <div class="field ${plan === "base" ? "hidden" : ""}" id="pix-box">
        <div class="note">${s.pixKey
          ? `Para o destaque, faça o Pix para a chave <b>${esc(s.pixKey)}</b> e cole abaixo o link/ID do comprovante. O destaque só entra depois que o Daniel confirmar o recebimento.`
          : "Para o destaque, o Daniel confirma o valor e a chave Pix com você pelo contato abaixo. O destaque só entra depois da confirmação do pagamento."}</div>
      </div>
      <div class="field"><label class="lb">Seu contato <small>(WhatsApp ou e-mail — só o Daniel vê)</small></label><input class="in" name="contact" maxlength="200" value="${esc(v.contact || state.user.email)}"></div>
      <div class="field"><label class="lb">Comprovante/link do Pix <small>(se escolheu destaque — só o Daniel vê)</small></label><input class="in" name="pixProof" maxlength="500" value="${esc(v.pixProof || "")}"></div>
      <button class="btn" style="width:100%;padding:16px;font-size:16.5px" type="submit">${it ? (it.status === "changes_requested" || it.status === "rejected" ? "Corrigir e reenviar para análise" : "Salvar alterações") : "Enviar para aprovação"}</button>
      ${it ? `<button class="btn gray" type="button" id="cancel-edit" style="width:100%;padding:14px;margin-top:10px">Cancelar e voltar para minha área</button>` : ""}
    </form>
  </div></section>`;
}

function renderUnavailable() {
  return `<div class="detail" id="detail">
    <div class="back"><button id="detail-close" aria-label="Voltar">←</button><b>MUNDO APP</b></div>
    <div class="wrap" style="padding-top:34px">
      <div class="empty"><b style="color:var(--ink);font-size:17px">Projeto não disponível</b><br>
      Este jogo ou aplicativo não está na vitrine agora. Ele pode estar aguardando aprovação, em correção, pausado ou ter sido removido.</div>
      <button class="btn" id="unavailable-back" style="width:100%;padding:15px;margin-top:16px">Voltar para a vitrine</button>
    </div>
  </div>`;
}
// Etapa 6: avaliações e comentários na página individual.
async function loadReviews(id, append) {
  try {
    const offset = append && state.reviews ? state.reviews.list.length : 0;
    const r = await api(`/api/project/${encodeURIComponent(id)}/reviews?limit=10&offset=${offset}`);
    if (state.reviewsFor !== id || !state.detail || state.detail.id !== id) return;
    state.reviews = {
      rating: r.rating, commentsTotal: r.commentsTotal, total: r.total, hasMore: r.hasMore,
      list: append && state.reviews ? state.reviews.list.concat(r.reviews) : r.reviews,
      my: r.myReview, canReview: r.canReview, block: r.reviewBlock,
    };
    if (r.myReview && !state.reviewStars) state.reviewStars = r.myReview.stars;
    if (state.detail) state.detail.rating = r.rating;
    rerenderDetail();
  } catch (e) { /* avaliações falhando não quebram a página */ }
}
function rerenderDetail() {
  const d = $("#detail");
  const top = d ? d.scrollTop : 0;
  renderPortal();
  const nd = $("#detail");
  if (nd && top) nd.scrollTop = top;
}
function starsRow(n) {
  return `<span class="stars-row" aria-label="${n} de 5 estrelas">${"★".repeat(n)}<span class="off">${"☆".repeat(5 - n)}</span></span>`;
}
function renderReviewsSection(it) {
  const rv = state.reviews;
  const rating = (rv && rv.rating) || it.rating || { avg: null, count: 0, dist: {} };
  const dist = rating.dist || {};
  const bars = [5, 4, 3, 2, 1].map((n) => {
    const c = dist[n] || 0;
    const pct = rating.count ? Math.round((c / rating.count) * 100) : 0;
    return `<div class="dist-row"><span>${n} ★</span><div class="dist-bar"><i style="width:${pct}%"></i></div><span>${c}</span></div>`;
  }).join("");
  let form = "";
  if (!rv) {
    form = `<div class="empty">Carregando avaliações...</div>`;
  } else if (rv.block === "owner") {
    form = `<div class="note">Este projeto é seu. O dono não avalia o próprio projeto, para a nota ser verdadeira.</div>`;
  } else if (rv.block === "admin") {
    form = `<div class="note">Você está como administrador. O ADM não avalia projetos, para a nota ser verdadeira.</div>`;
  } else if (!state.user) {
    const mode = state.detailAuthMode;
    form = `<div class="review-box">
      <b>Entre para avaliar e comentar</b>
      <p style="color:var(--mut);font-size:14px;line-height:1.55;margin:6px 0 12px">A conta é gratuita e você continua nesta página. Cada conta tem uma avaliação por projeto, que pode editar quando quiser.</p>
      <div class="seg" style="margin:0 0 14px">
        <button type="button" data-detail-authmode="login" class="${mode === "login" ? "on" : ""}">Entrar</button>
        <button type="button" data-detail-authmode="register" class="${mode === "register" ? "on" : ""}">Criar conta grátis</button>
      </div>
      <div id="detail-auth-err"></div>
      <form id="detail-auth-form" data-mode="${mode}">
        ${mode === "register" ? `<div class="field"><label class="lb">Seu nome *</label><input class="in" name="name" required maxlength="60" autocomplete="name" placeholder="Nome que aparece no comentário"></div>` : ""}
        <div class="field"><label class="lb">E-mail *</label><input class="in" name="email" type="email" required autocomplete="email"></div>
        ${passField(mode === "register" ? "Crie uma senha *" : "Senha *", "password", `required autocomplete="${mode === "register" ? "new-password" : "current-password"}"${mode === "register" ? ' placeholder="Pelo menos 6 caracteres"' : ""}`)}
        ${mode === "register" ? passField("Repita a senha *", "password2", 'required autocomplete="new-password"') : ""}
        <button class="btn" type="submit" style="width:100%;padding:14px">${mode === "register" ? "Criar conta e avaliar" : "Entrar e avaliar"}</button>
      </form>
    </div>`;
  } else {
    const my = rv.my;
    const stars = state.reviewStars || (my ? my.stars : 0);
    form = `<div class="review-box">
      ${my && my.status === "hidden" ? `<div class="err" style="margin-bottom:12px">Seu comentário foi <b>ocultado pela moderação</b> e saiu da página e da média. Edite o texto abaixo para republicar, ou exclua sua avaliação.</div>` : ""}
      <b>${my ? "Sua avaliação" : "Avalie " + (it.type === "app" ? "o aplicativo" : "o jogo")}</b>
      <form id="review-form" style="margin-top:8px">
        <div class="stars" id="review-stars">${[1, 2, 3, 4, 5].map((n) =>
          `<button type="button" data-review-star="${n}" class="${n <= stars ? "on" : ""}" aria-label="${n} estrelas">★</button>`).join("")}
          <span style="color:var(--mut);font-size:14px" id="review-stars-label">${stars ? stars + " de 5" : "Toque nas estrelas"}</span></div>
        <div class="field"><label class="lb">Comentário <small>(opcional, até 600 caracteres)</small></label>
          <textarea class="in" name="comment" maxlength="600" placeholder="Conte o que achou: o que é legal, o que pode melhorar...">${esc(my ? my.comment : "")}</textarea></div>
        <div id="review-err"></div>
        <div class="adm-btns">
          <button class="btn" type="submit">${my ? "Salvar alterações" : "Enviar avaliação"}</button>
          ${my ? `<button class="btn danger" type="button" id="review-delete">Excluir minha avaliação</button>` : ""}
        </div>
        ${my ? `<p style="color:var(--mut);font-size:13px;margin:10px 0 0">Você avaliou em ${fmtDateTime(my.createdAt)}${my.edited ? " · editado em " + fmtDateTime(my.updatedAt) : ""}. Avaliar de novo só atualiza esta avaliação.</p>` : ""}
      </form>
    </div>`;
  }
  const list = rv && rv.list.length ? rv.list.map((r) => `
    <article class="comment">
      <div class="comment-head"><b>${esc(r.name)}</b>${r.mine ? ' <span class="status approved">Você</span>' : ""}${starsRow(r.stars)}</div>
      ${r.comment ? `<p>${esc(r.comment)}</p>` : `<p class="no-comment">Avaliou sem comentário.</p>`}
      <div class="comment-meta">${fmtDateTime(r.createdAt)}${r.edited ? " · editado" : ""}
        ${!r.mine && state.user ? (r.reportedByMe
          ? ` · <span>Denúncia enviada ✓</span>`
          : ` · <button type="button" class="link-btn" data-report-review="${r.id}">Denunciar</button>`) : ""}
      </div>
      ${state.reportFor === r.id ? `<form class="report-review-form" data-review-id="${r.id}">
        <div class="field"><label class="lb">Motivo da denúncia</label>
          <select class="in" name="reason">
            <option>Ofensivo ou xingamento</option><option>Spam ou propaganda</option>
            <option>Informação falsa</option><option>Conteúdo impróprio</option><option>Outro motivo</option>
          </select></div>
        <div class="adm-btns">
          <button class="btn small danger" type="submit">Enviar denúncia ao Daniel</button>
          <button class="btn small gray" type="button" data-report-cancel>Cancelar</button>
        </div>
      </form>` : ""}
    </article>`).join("")
    : `<div class="empty">${rv ? "Ainda não há avaliações com conta aqui. Seja o primeiro a avaliar!" : "Carregando comentários..."}</div>`;
  return `<h2 class="sec proj-sec">Avaliações e comentários</h2>
    ${state.recoveryCode ? `<div class="note" style="margin-bottom:14px"><b>Guarde seu código de recuperação:</b>
      <div class="code-box" style="margin:10px 0">${esc(state.recoveryCode)}</div>
      Ele aparece só agora. Anote ou tire um print — é com ele que você cria uma senha nova se esquecer.
      <div class="adm-btns"><button class="btn small" type="button" id="detail-code-saved">Já guardei o código</button></div></div>` : ""}
    <div class="rating-summary">
      <div class="rating-big"><b>${rating.count ? String(rating.avg).replace(".", ",") : "—"}</b>
        <span>${rating.count ? starsRow(Math.round(rating.avg)) : "Ainda sem avaliações"}</span>
        <small>${rating.count} ${rating.count === 1 ? "avaliação" : "avaliações"}${rv ? ` · ${rv.commentsTotal} ${rv.commentsTotal === 1 ? "comentário" : "comentários"}` : ""}</small></div>
      <div class="dist">${bars}</div>
    </div>
    ${form}
    <div class="comments">${list}</div>
    ${rv && rv.hasMore ? `<button class="btn ghost" id="reviews-more" style="width:100%;padding:14px;margin-top:12px">Ver mais avaliações</button>` : ""}`;
}
function renderDetail(it) {
  const gal = (it.gallery && it.gallery.length) ? it.gallery : [it.cover];
  const lastUpdate = it.lastUpdate || it.updatedAt || it.createdAt;
  const info = (label, value) => value ? `<div><small>${label}</small><b>${value}</b></div>` : "";
  const video = it.videoEmbed ? `<h2 class="sec proj-sec">Vídeo de apresentação</h2>
    <div class="proj-video">${/\.mp4($|\?)/i.test(it.videoEmbed)
      ? `<video src="${esc(it.videoEmbed)}" controls preload="metadata" playsinline></video>`
      : `<iframe src="${esc(it.videoEmbed)}" title="Vídeo de apresentação de ${esc(it.name)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`}
    </div>` : "";
  return `<div class="detail" id="detail">
    <div class="back"><button id="detail-close" aria-label="Voltar">←</button><b>${esc(it.name)}</b>
      <span style="margin-left:auto;color:var(--mut);font-size:13px;font-weight:700">MUNDO APP</span></div>
    <div class="proj-wrap">
      <div class="proj-hero"><img src="${esc(it.cover)}" alt="Capa de ${esc(it.name)}" onerror="this.src='/capa.png'"></div>
      <div class="proj-head">
        <img class="proj-icon" src="${esc(it.cover)}" alt="" onerror="this.src='/icon-192.png'">
        <div class="proj-title">
          <h1>${esc(it.name)}</h1>
          <p>${creatorLink(it)} · ${esc(it.category)} · ${ratingText(it)}</p>
          ${badges(it)}
        </div>
      </div>
      <div class="actions proj-actions">
        <button class="btn" data-play="${it.id}">${actionLabel(it)} agora</button>
        <button class="btn ghost fav-detail ${isFavorite(it.id) ? "on" : ""}" data-fav="${it.id}" aria-pressed="${isFavorite(it.id)}">${HEART}<span>${isFavorite(it.id) ? "Salvo" : "Favoritar"}</span></button>
        <button class="btn ghost" id="share-btn">Compartilhar</button>
        <button class="btn ghost" id="share-community-btn">💬 Na Comunidade</button>
      </div>
      <div class="proj-layout">
        <div class="proj-main">
          ${video}
          <h2 class="sec proj-sec">Imagens</h2>
          <div class="gal proj-gal">${gal.map((g) =>
            `<img src="${esc(g)}" alt="Imagem de ${esc(it.name)}" loading="lazy" data-lightbox="${esc(g)}" onerror="this.src='/capa.png'">`).join("")}</div>
          <p class="gal-hint">Toque numa imagem para ampliar. Deslize para ver as outras.</p>
          <h2 class="sec proj-sec">Sobre ${it.type === "app" ? "o aplicativo" : "o jogo"}</h2>
          <p class="desc">${esc(it.desc || "Sem descrição.")}</p>
          ${renderReviewsSection(it)}
          <div style="margin-top:26px;border-top:1px solid var(--line);padding-top:18px">
            <button class="btn gray small" id="report-toggle">Reportar link quebrado</button>
            <form id="report-form" class="hidden" style="margin-top:14px">
              <div class="field"><label class="lb">O que aconteceu?</label>
                <textarea class="in" name="reason" required maxlength="500" placeholder="Ex.: o link não abre, abre outra coisa..."></textarea></div>
              <div class="field"><label class="lb">Seu contato <small>(opcional)</small></label><input class="in" name="contact" maxlength="200"></div>
              <button class="btn small" type="submit">Enviar reporte</button>
            </form>
          </div>
        </div>
        <aside class="proj-side">
          <h2 class="sec proj-sec">Informações</h2>
          <div class="meta proj-meta">
            ${info("Desenvolvedor", creatorLink(it))}
            ${info("Categoria", esc(it.category))}
            ${info("Tipo", `${it.type === "app" ? "Aplicativo" : "Jogo"} · ${it.linkType === "apk" ? "APK" : it.linkType === "externo" ? "Externo" : "Web"}`)}
            ${info("Preço", esc(priceLabel(it)))}
            ${info("Versão", esc(it.version || "1.0.0"))}
            ${info("Última atualização", lastUpdate ? esc(fmtDate(lastUpdate)) : "")}
            ${info("Orientação", esc(it.orientation || ""))}
            ${info("Requisitos", esc(it.requirements || ""))}
            ${info("Avaliação", it.rating && it.rating.count ? esc(ratingText(it)) : "Ainda sem avaliações")}
            ${info("Favoritos", String(it.favorites || 0))}
          </div>
        </aside>
      </div>
    </div>
    ${state.lightbox ? `<div class="lightbox" id="lightbox" role="dialog" aria-label="Imagem ampliada">
      <button id="lightbox-close" aria-label="Fechar imagem">✕</button>
      <img src="${esc(state.lightbox)}" alt="Imagem ampliada de ${esc(it.name)}" onerror="this.src='/capa.png'">
    </div>` : ""}
  </div>`;
}

function rerenderKeepScroll() {
  if (state.detail || state.detailUnavailable) { rerenderDetail(); return; }
  if (state.devProfile || state.devUnavailable) {
    const d = $("#dev-detail"); const top = d ? d.scrollTop : 0;
    renderPortal();
    const nd = $("#dev-detail"); if (nd && top) nd.scrollTop = top;
    return;
  }
  const y = window.scrollY || 0;
  renderPortal();
  window.scrollTo(0, y);
}
async function setFavorite(id, want) {
  const r = await api("/api/favorite", { method: "POST", body: JSON.stringify({ id, saved: want }) });
  state.favoriteIds = r.favoriteIds || state.favoriteIds;
  const it = state.data ? state.data.items.find((i) => i.id === id) : null;
  if (it) it.favorites = r.favorites;
  if (state.detail && state.detail.id === id) state.detail.favorites = r.favorites;
  return r;
}
async function toggleFavorite(id) {
  if (!state.user) {
    state.pendingFavorite = id;
    state.favAuthOpen = true;
    rerenderKeepScroll();
    return;
  }
  const want = !isFavorite(id);
  const prevIds = state.favoriteIds.slice();
  const prevLibrary = state.library;
  state.favoriteIds = want ? [...state.favoriteIds, id] : state.favoriteIds.filter((x) => x !== id);
  if (!want && state.library) state.library = state.library.filter((e) => e.itemId !== id);
  const it = state.data ? state.data.items.find((i) => i.id === id) : null;
  if (it) it.favorites = Math.max(0, (it.favorites || 0) + (want ? 1 : -1));
  rerenderKeepScroll();
  try {
    await setFavorite(id, want);
    if (want && state.library) await loadLibrary().catch(() => {});
    toast(want ? "Salvo na sua biblioteca ❤️" : "Removido dos favoritos.");
    rerenderKeepScroll();
  } catch (e) {
    state.favoriteIds = prevIds; state.library = prevLibrary;
    if (it) it.favorites = Math.max(0, (it.favorites || 0) + (want ? -1 : 1));
    toast(e.message);
    rerenderKeepScroll();
  }
}
async function afterAuth() {
  if (state.user && Array.isArray(state.user.favoriteIds)) state.favoriteIds = state.user.favoriteIds.slice();
  if (state.user && state.user.notificationPreferences) state.notifPrefs = state.user.notificationPreferences;
  if (state.user && typeof state.user.unreadNotifications === "number") state.unread = state.user.unreadNotifications;
  await syncFavAfterAuth().catch(() => {});
  await loadMyProjects().catch(() => {});
  await loadLibrary().catch(() => {});
  await loadNotifications().catch(() => {});
  if (state.view === "comunidade") {
    await loadCommunity().catch(() => {});
    if (state.communityPostId) {
      try {
        const r = await api("/api/community/" + encodeURIComponent(state.communityPostId));
        state.communitySingle = r.post; state.communityOpen[r.post.id] = r.post;
        state.communityUnavailable = false;
      } catch (e) { state.communityUnavailable = true; }
    }
  }
  if (state.pendingFavorite) {
    const id = state.pendingFavorite;
    state.pendingFavorite = null;
    try {
      await setFavorite(id, true);
      await loadLibrary().catch(() => {});
      toast("Salvo na sua biblioteca ❤️");
    } catch (e) { toast(e.message); }
  }
  if (state.pendingFollow) {
    const slug = state.pendingFollow;
    state.pendingFollow = null;
    try {
      const r = await api("/api/follow", { method: "POST",
        body: JSON.stringify({ slug, following: true }) });
      if (state.devProfile && state.devProfile.slug === slug) {
        state.devProfile.following = r.following;
        state.devProfile.followers = r.followers;
        toast(`Agora você segue ${state.devProfile.name}. Avisaremos dos lançamentos dele! 👤`);
      }
    } catch (e) { toast(e.message); }
  }
}
function bindPortal() {
  const accBtn = $("#account-btn");
  if (accBtn) accBtn.onclick = async () => {
    state.view = "conta"; state.detail = null; state.devProfile = null; state.devUnavailable = false;
    if (location.pathname !== "/") history.pushState({}, "", "/");
    window.scrollTo(0, 0);
    if (state.user) { try { await loadMyProjects(); await loadLibrary(); } catch (e) {} }
    renderPortal();
  };
  const goReg = $("#go-register"), goLogin = $("#go-login");
  if (goReg) goReg.onclick = () => { state.authMode = "register"; state.view = "conta"; renderPortal(); };
  if (goLogin) goLogin.onclick = () => { state.authMode = "login"; state.view = "conta"; renderPortal(); };
  document.querySelectorAll("[data-authmode]").forEach((b) => b.onclick = () => { state.authMode = b.dataset.authmode; renderPortal(); });
  const authForm = $("#auth-form");
  if (authForm) authForm.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(authForm), mode = authForm.dataset.mode;
    if (mode === "register" && fd.get("password") !== fd.get("password2")) {
      $("#auth-err").innerHTML = `<div class="err">As senhas não são iguais. Confira e tente de novo.</div>`;
      return;
    }
    const payload = { name: fd.get("name"), email: fd.get("email"), password: fd.get("password"), recoveryCode: fd.get("recoveryCode") };
    try {
      const r = await api("/api/auth/" + mode, { method: "POST", body: JSON.stringify(payload) });
      state.user = r.user;
      await afterAuth();
      if (r.recoveryCode) state.recoveryCode = r.recoveryCode;
      toast(mode === "register" ? "Conta criada! Bem-vindo ao MUNDO APP." : "Bem-vindo de volta!");
      window.scrollTo(0, 0); renderPortal();
    } catch (err) {
      $("#auth-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
    }
  };
  const copyCode = $("#copy-code");
  if (copyCode) copyCode.onclick = async () => {
    try { await navigator.clipboard.writeText(state.recoveryCode); toast("Código copiado! Guarde num lugar seguro."); }
    catch (e) { toast(state.recoveryCode); }
  };
  const codeSaved = $("#code-saved");
  if (codeSaved) codeSaved.onclick = () => { state.recoveryCode = null; state.view = "conta"; renderPortal(); };
  const newProj = $("#new-project");
  if (newProj) newProj.onclick = () => { state.editing = null; state.view = "enviar"; window.scrollTo(0, 0); renderPortal(); };
  const logoutDev = $("#logout-dev");
  if (logoutDev) logoutDev.onclick = async () => {
    await api("/api/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
    state.user = null; state.myProjects = []; state.dashboard = null; state.notifications = []; state.unread = 0; state.notifOpen = false; state.notifPrefs = null; state.historyFor = null; state.editing = null; state.view = "vitrine";
    state.favoriteIds = []; state.library = null; state.pendingFavorite = null; state.pendingFollow = null; state.myProfile = null; state.profileFormOpen = false; state.librarySearch = ""; if (state.devProfile) state.devProfile.following = false;
    state.communityOpen = {}; state.editingPost = null; state.editingComment = null; state.replyTo = null; state.communityReport = null;
    toast("Você saiu da sua conta.");
    renderPortal();
  };
  document.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => {
    state.editing = state.myProjects.find((i) => i.id === b.dataset.edit) || null;
    state.view = "enviar"; window.scrollTo(0, 0); renderPortal();
  });
  document.querySelectorAll("[data-del]").forEach((b) => b.onclick = async () => {
    const it = state.myProjects.find((i) => i.id === b.dataset.del);
    if (!confirm(`Excluir "${it ? it.name : "este projeto"}" do MUNDO APP?`)) return;
    try {
      await api("/api/dev/project/delete", { method: "POST", body: JSON.stringify({ id: b.dataset.del }) });
      await loadMyProjects();
      toast("Projeto excluído.");
      renderPortal();
    } catch (e) { toast(e.message); }
  });
  const cancelEdit = $("#cancel-edit");
  if (cancelEdit) cancelEdit.onclick = () => { state.editing = null; state.view = "conta"; renderPortal(); };
  document.querySelectorAll("[data-history]").forEach((b) => b.onclick = () => {
    state.historyFor = state.historyFor === b.dataset.history ? null : b.dataset.history;
    renderPortal();
  });
  const openCenter = async () => {
    state.notifOpen = true;
    rerenderKeepScroll();
    try { await loadNotifications(); rerenderKeepScroll(); } catch (e) {}
  };
  const bell = $("#bell-btn");
  if (bell) bell.onclick = openCenter;
  const openNotifCenter = $("#open-notif-center");
  if (openNotifCenter) openNotifCenter.onclick = openCenter;
  const notifClose = $("#notif-close");
  if (notifClose) notifClose.onclick = () => { state.notifOpen = false; rerenderKeepScroll(); };
  const notifOverlay = $("#notif-overlay");
  if (notifOverlay) notifOverlay.onclick = (e) => {
    if (e.target === notifOverlay) { state.notifOpen = false; rerenderKeepScroll(); }
  };
  const readAllCenter = $("#notif-read-all-center");
  if (readAllCenter) readAllCenter.onclick = async () => {
    try {
      const r = await api("/api/notifications/read", { method: "POST", body: JSON.stringify({ all: true }) });
      state.notifications = state.notifications.map((n) => ({ ...n, read: true }));
      state.unread = r.unread || 0;
      rerenderKeepScroll();
    } catch (e) { toast(e.message); }
  };
  const prefsToggle = $("#notif-prefs-toggle");
  if (prefsToggle) prefsToggle.onclick = () => { state.notifPrefsOpen = !state.notifPrefsOpen; rerenderKeepScroll(); };
  document.querySelectorAll("[data-notif-pref]").forEach((input) => input.onchange = async () => {
    const kind = input.dataset.notifPref;
    const prev = state.notifPrefs ? { ...state.notifPrefs } : null;
    state.notifPrefs = { ...(state.notifPrefs || {}), [kind]: input.checked };
    try {
      const r = await api("/api/notifications/preferences", { method: "POST",
        body: JSON.stringify({ preferences: { [kind]: input.checked } }) });
      state.notifPrefs = r.preferences;
      toast(input.checked ? "Avisos ativados." : "Avisos desativados. Você não recebe mais esse tipo.");
    } catch (e) {
      state.notifPrefs = prev;
      input.checked = !input.checked;
      toast(e.message);
    }
  });
  document.querySelectorAll("[data-notif-del]").forEach((b) => b.onclick = async (e) => {
    e.stopPropagation();
    try {
      const r = await api("/api/notifications/delete", { method: "POST",
        body: JSON.stringify({ id: b.dataset.notifDel }) });
      state.notifications = state.notifications.filter((n) => n.id !== b.dataset.notifDel);
      state.unread = r.unread || 0;
      rerenderKeepScroll();
    } catch (err) { toast(err.message); }
  });
  document.querySelectorAll("[data-notif-open]").forEach((el) => el.onclick = async () => {
    const n = state.notifications.find((x) => x.id === el.dataset.notifOpen);
    if (!n) return;
    if (!n.read) {
      n.read = true;
      state.unread = Math.max(0, state.unread - 1);
      api("/api/notifications/read", { method: "POST", body: JSON.stringify({ id: n.id }) })
        .then((r) => { state.unread = r.unread || 0; })
        .catch(() => {});
    }
    openNotificationTarget(n);
  });
  const q = $("#q");
  if (q) q.addEventListener("input", () => {
    state.search = q.value;
    const pos = q.selectionStart;
    renderPortal();
    const nq = $("#q"); nq.focus(); nq.setSelectionRange(pos, pos);
  });
  document.querySelectorAll("[data-filter]").forEach((b) => b.onclick = () => { state.filter = b.dataset.filter; renderPortal(); });
  document.querySelectorAll("[data-chip]").forEach((b) => b.onclick = () => { state.category = b.dataset.chip; renderPortal(); });
  document.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => {
    if (b.dataset.view === "comunidade") { openCommunity(true, null); return; }
    state.view = b.dataset.view; state.detail = null; state.detailUnavailable = false; state.devProfile = null; state.devUnavailable = false;
    state.communityPostId = null; state.communitySingle = null; state.communityUnavailable = false;
    if (location.pathname !== "/") history.pushState({}, "", "/");
    if (state.view === "enviar") state.editing = null;
    window.scrollTo(0, 0); renderPortal();
  });
  document.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { state.category = b.dataset.cat; state.view = "vitrine"; window.scrollTo(0, 0); renderPortal(); });
  document.querySelectorAll("[data-favedit]").forEach((b) => b.onclick = () => { state.favEdit = true; renderPortal(); });
  document.querySelectorAll("[data-favdone]").forEach((b) => b.onclick = () => { state.favEdit = false; renderPortal(); });
  document.querySelectorAll("[data-favcat]").forEach((b) => b.onclick = () => {
    const c = b.dataset.favcat;
    if (state.favCats.includes(c)) state.favCats = state.favCats.filter((x) => x !== c);
    else if (state.favCats.length < 8) state.favCats = [...state.favCats, c];
    else { toast("Você pode escolher até 8 categorias favoritas."); return; }
    saveFavCatsLocal();
    if (state.user) api("/api/auth/favorite-categories", { method: "POST",
      body: JSON.stringify({ categories: state.favCats }) }).catch(() => {});
    renderPortal();
  });
  document.querySelectorAll("[data-discover]").forEach((b) => b.onclick = () => {
    if (!pickDiscover(visibleItems())) return;
    renderPortal();
  });
  document.querySelectorAll("[data-open]").forEach((el) => el.onclick = () => openProject(el.dataset.open));
  document.querySelectorAll("[data-play]").forEach((b) => b.onclick = (e) => {
    e.stopPropagation();
    const it = state.data.items.find((i) => i.id === b.dataset.play);
    if (it && openExternal(it)) trackEvent(it, "click");
  });
  document.querySelectorAll("[data-fav]").forEach((b) => b.onclick = (e) => {
    e.stopPropagation();
    toggleFavorite(b.dataset.fav);
  });
  // Etapa 11: perfil público do desenvolvedor.
  document.querySelectorAll("[data-dev]").forEach((b) => b.onclick = (e) => {
    e.stopPropagation();
    if (b.dataset.dev) openDevProfile(b.dataset.dev);
  });
  const devClose = $("#dev-close");
  if (devClose) devClose.onclick = () => closeDevProfile();
  const devUnavBack = $("#dev-unavailable-back");
  if (devUnavBack) devUnavBack.onclick = () => closeDevProfile();
  const devFollow = $("#dev-follow");
  if (devFollow) devFollow.onclick = () => toggleFollow();
  const devEditMine = $("#dev-edit-mine");
  if (devEditMine) devEditMine.onclick = async () => {
    state.devProfile = null; state.devProfileSlug = null; state.devUnavailable = false;
    state.view = "conta"; state.profileFormOpen = true;
    if (location.pathname !== "/") history.pushState({}, "", "/");
    window.scrollTo(0, 0);
    try { await loadMyProjects(); } catch (e) {}
    renderPortal();
  };
  const shareProfile = async (slug, name) => {
    const link = location.origin + devPath(slug);
    const text = `${name} no MUNDO APP — siga para ser avisado dos lançamentos. Descubra. Jogue. Explore.`;
    if (navigator.share) { try { await navigator.share({ title: name + " — MUNDO APP", text, url: link }); return; } catch (e) {} }
    try { await navigator.clipboard.writeText(text + "\n" + link); toast("Link do perfil copiado! É só colar onde quiser."); }
    catch (e) { toast(link); }
  };
  const devShare = $("#dev-share");
  if (devShare) devShare.onclick = () => shareProfile(state.devProfile.slug, state.devProfile.name);
  const profileShareMine = $("#profile-share-mine");
  if (profileShareMine) profileShareMine.onclick = () => shareProfile(
    (state.myProfile && state.myProfile.slug) || state.user.profileSlug,
    (state.myProfile && state.myProfile.displayName) || state.user.name);
  document.querySelectorAll("[data-social]").forEach((b) => b.onclick = () => {
    if (confirm(`Você vai sair do MUNDO APP para abrir o ${b.dataset.socialName} de ${state.devProfile ? state.devProfile.name : "este desenvolvedor"}. Continuar?`))
      window.open(b.dataset.social, "_blank", "noopener");
  });
  const profileToggle = $("#profile-form-toggle");
  if (profileToggle) profileToggle.onclick = () => { state.profileFormOpen = !state.profileFormOpen; rerenderKeepScroll(); };
  const profileForm = $("#profile-form");
  if (profileForm) {
    bindProfilePreview(profileForm);
    profileForm.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const r = await api("/api/dev/profile", { method: "POST",
          body: JSON.stringify(profilePayloadFromForm(profileForm)) });
        state.myProfile = r.profile;
        if (state.user) { state.user.profileName = r.profile.displayName; state.user.profileSlug = r.profile.slug; }
        state.profileFormOpen = false;
        await loadCatalog().catch(() => {});
        toast("Perfil público salvo! 👤");
        rerenderKeepScroll();
      } catch (err) {
        $("#profile-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
      }
    };
  }
  document.querySelectorAll("[data-lib-remove]").forEach((b) => b.onclick = async (e) => {
    e.stopPropagation();
    const id = b.dataset.libRemove;
    try {
      await setFavorite(id, false);
      if (state.library) state.library = state.library.filter((x) => x.itemId !== id);
      toast("Removido da biblioteca.");
      rerenderKeepScroll();
    } catch (err) { toast(err.message); }
  });
  document.querySelectorAll("[data-libtab]").forEach((b) => b.onclick = () => {
    state.libraryTab = b.dataset.libtab; rerenderKeepScroll();
  });
  const libQ = $("#lib-q");
  if (libQ) libQ.addEventListener("input", () => {
    state.librarySearch = libQ.value;
    const pos = libQ.selectionStart;
    renderPortal();
    const nq = $("#lib-q"); if (nq) { nq.focus(); nq.setSelectionRange(pos, pos); }
  });
  const libSort = $("#lib-sort");
  if (libSort) libSort.onchange = () => { state.librarySort = libSort.value; rerenderKeepScroll(); };
  const favClose = $("#fav-auth-close");
  if (favClose) favClose.onclick = () => {
    state.favAuthOpen = false; state.pendingFavorite = null; state.pendingFollow = null; rerenderKeepScroll();
  };
  const favOverlay = $("#fav-auth-overlay");
  if (favOverlay) favOverlay.onclick = (e) => {
    if (e.target === favOverlay && !state.recoveryCode) {
      state.favAuthOpen = false; state.pendingFavorite = null; state.pendingFollow = null; rerenderKeepScroll();
    }
  };
  document.querySelectorAll("[data-favauthmode]").forEach((b) => b.onclick = () => {
    state.favAuthMode = b.dataset.favauthmode; rerenderKeepScroll();
  });
  const favCodeSaved = $("#fav-code-saved");
  if (favCodeSaved) favCodeSaved.onclick = () => {
    state.recoveryCode = null; state.favAuthOpen = false; rerenderKeepScroll();
  };
  const favAuthForm = $("#fav-auth-form");
  if (favAuthForm) favAuthForm.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(favAuthForm), mode = favAuthForm.dataset.mode;
    if (mode === "register" && fd.get("password") !== fd.get("password2")) {
      $("#fav-auth-err").innerHTML = `<div class="err">As senhas não são iguais. Confira e tente de novo.</div>`;
      return;
    }
    try {
      const r = await api("/api/auth/" + mode, { method: "POST", body: JSON.stringify({
        name: fd.get("name"), email: fd.get("email"), password: fd.get("password") }) });
      state.user = r.user;
      if (r.recoveryCode) state.recoveryCode = r.recoveryCode;
      await afterAuth();
      if (!state.recoveryCode) state.favAuthOpen = false;
      rerenderKeepScroll();
    } catch (err) {
      $("#fav-auth-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
    }
  };

  // Etapa 12: ações da Comunidade.
  const communityLogin = () => { state.favAuthOpen = true; rerenderKeepScroll(); };
  const comLogin = $("#community-login");
  if (comLogin) comLogin.onclick = communityLogin;
  const comLoginComments = $("#community-login-comments");
  if (comLoginComments) comLoginComments.onclick = communityLogin;
  const comBack = $("#community-back");
  if (comBack) comBack.onclick = () => openCommunity(true, null);
  document.querySelectorAll("[data-community-sort]").forEach((b) => b.onclick = async () => {
    state.communitySort = b.dataset.communitySort;
    state.communityOpen = {};
    try { await loadCommunity(); } catch (e) { toast(e.message); }
    renderPortal();
  });
  const comMore = $("#community-more");
  if (comMore) comMore.onclick = async () => {
    try { await loadCommunity(true); rerenderKeepScroll(); } catch (e) { toast(e.message); }
  };
  const comForm = $("#community-form");
  if (comForm) comForm.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await api("/api/community", { method: "POST",
        body: JSON.stringify(communityProjectPayload(comForm)) });
      state.pendingShareProject = null;
      state.communitySort = "recent";
      await loadCommunity();
      if (r.post) state.communityOpen[r.post.id] = r.post;
      toast("Publicado na Comunidade! 💬");
      renderPortal(); window.scrollTo(0, 0);
    } catch (err) {
      const box = $("#community-err");
      if (box) box.innerHTML = `<div class="err">${esc(err.message)}</div>`;
      else toast(err.message);
    }
  };
  document.querySelectorAll("[data-community-like]").forEach((b) => b.onclick = async () => {
    if (!state.community || !state.community.canPost) { communityLogin(); return; }
    const id = b.dataset.communityLike;
    const post = (state.communitySingle && state.communitySingle.id === id)
      ? state.communitySingle
      : (state.community.posts.find((x) => x.id === id) || state.communityOpen[id]);
    const want = !(post && post.likedByMe);
    try {
      const r = await api("/api/community/like", { method: "POST",
        body: JSON.stringify({ id, liked: want }) });
      for (const target of [post, state.communityOpen[id],
        state.community.posts.find((x) => x.id === id)]) {
        if (target) { target.likedByMe = r.liked; target.likes = r.likes; }
      }
      rerenderKeepScroll();
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll("[data-community-comments]").forEach((b) => b.onclick = async () => {
    const id = b.dataset.communityComments;
    if (state.communityOpen[id] && !state.communityPostId) {
      delete state.communityOpen[id];
      if (state.replyTo && state.replyTo.postId === id) state.replyTo = null;
      rerenderKeepScroll();
      return;
    }
    try {
      const r = await api("/api/community/" + encodeURIComponent(id));
      state.communityOpen[id] = r.post;
      refreshCommunityPost(r.post);
      rerenderKeepScroll();
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll(".community-comment-form").forEach((f) => f.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    const postId = f.dataset.postId;
    const parentId = state.replyTo && state.replyTo.postId === postId ? state.replyTo.parentId : "";
    try {
      const r = await api("/api/community/comment", { method: "POST",
        body: JSON.stringify({ postId, parentId, text: fd.get("text") }) });
      state.replyTo = null;
      refreshCommunityPost(r.post);
      toast(parentId ? "Resposta publicada! 💬" : "Comentário publicado! 💬");
      rerenderKeepScroll();
    } catch (err) { toast(err.message); }
  });
  document.querySelectorAll("[data-community-reply]").forEach((b) => b.onclick = async () => {
    const postId = b.dataset.communityReply;
    if (!state.communityOpen[postId]) {
      try {
        const r = await api("/api/community/" + encodeURIComponent(postId));
        state.communityOpen[postId] = r.post;
        refreshCommunityPost(r.post);
      } catch (e) { toast(e.message); return; }
    }
    state.replyTo = { postId, parentId: b.dataset.parent, name: b.dataset.name };
    rerenderKeepScroll();
    const ta = document.querySelector(".community-comment-form textarea");
    if (ta) ta.focus();
  });
  document.querySelectorAll("[data-community-reply-cancel]").forEach((b) => b.onclick = () => {
    state.replyTo = null; rerenderKeepScroll();
  });
  document.querySelectorAll("[data-community-edit]").forEach((b) => b.onclick = () => {
    state.editingPost = b.dataset.communityEdit; rerenderKeepScroll();
  });
  document.querySelectorAll("[data-community-edit-cancel]").forEach((b) => b.onclick = () => {
    state.editingPost = null; rerenderKeepScroll();
  });
  document.querySelectorAll(".community-edit-form").forEach((f) => f.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await api("/api/community/update", { method: "POST",
        body: JSON.stringify({ id: f.dataset.postId, ...communityProjectPayload(f) }) });
      state.editingPost = null;
      refreshCommunityPost(r.post);
      toast("Publicação atualizada!");
      rerenderKeepScroll();
    } catch (err) { toast(err.message); }
  });
  document.querySelectorAll("[data-community-del]").forEach((b) => b.onclick = async () => {
    if (!confirm("Excluir esta publicação da Comunidade? Curtidas e comentários dela também somem.")) return;
    try {
      await api("/api/community/delete", { method: "POST", body: JSON.stringify({ id: b.dataset.communityDel }) });
      delete state.communityOpen[b.dataset.communityDel];
      toast("Publicação excluída.");
      if (state.communityPostId === b.dataset.communityDel) openCommunity(true, null);
      else { await loadCommunity().catch(() => {}); rerenderKeepScroll(); }
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll("[data-community-edit-comment]").forEach((b) => b.onclick = () => {
    state.editingComment = b.dataset.communityEditComment; rerenderKeepScroll();
  });
  document.querySelectorAll("[data-community-edit-comment-cancel]").forEach((b) => b.onclick = () => {
    state.editingComment = null; rerenderKeepScroll();
  });
  document.querySelectorAll(".community-comment-edit").forEach((f) => f.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    try {
      const r = await api("/api/community/comment/update", { method: "POST",
        body: JSON.stringify({ postId: f.dataset.postId, commentId: f.dataset.commentId, text: fd.get("text") }) });
      state.editingComment = null;
      refreshCommunityPost(r.post);
      toast("Comentário atualizado!");
      rerenderKeepScroll();
    } catch (err) { toast(err.message); }
  });
  document.querySelectorAll("[data-community-del-comment]").forEach((b) => b.onclick = async () => {
    if (!confirm("Excluir este comentário? As respostas dele também somem.")) return;
    try {
      const r = await api("/api/community/comment/delete", { method: "POST",
        body: JSON.stringify({ postId: b.dataset.communityDelComment, commentId: b.dataset.comment }) });
      refreshCommunityPost(r.post);
      toast("Comentário excluído.");
      rerenderKeepScroll();
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll("[data-community-report]").forEach((b) => b.onclick = () => {
    state.communityReport = { postId: b.dataset.communityReport, commentId: b.dataset.comment || "" };
    rerenderKeepScroll();
  });
  document.querySelectorAll("[data-community-report-cancel]").forEach((b) => b.onclick = () => {
    state.communityReport = null; rerenderKeepScroll();
  });
  document.querySelectorAll(".community-report-form").forEach((f) => f.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    try {
      await api("/api/community/report", { method: "POST", body: JSON.stringify({
        postId: f.dataset.postId, commentId: f.dataset.commentId || undefined, reason: fd.get("reason") }) });
      state.communityReport = null;
      toast("Denúncia enviada. O Daniel vai analisar.");
      if (state.communityPostId) {
        const r = await api("/api/community/" + encodeURIComponent(state.communityPostId)).catch(() => null);
        if (r) refreshCommunityPost(r.post);
      } else await loadCommunity().catch(() => {});
      rerenderKeepScroll();
    } catch (err) { toast(err.message); }
  });
  document.querySelectorAll("[data-community-share]").forEach((b) => b.onclick = async () => {
    const link = location.origin + communityPath(b.dataset.communityShare);
    const text = "Olha esta publicação na Comunidade do MUNDO APP 💬";
    if (navigator.share) { try { await navigator.share({ title: "Comunidade — MUNDO APP", text, url: link }); return; } catch (e) {} }
    try { await navigator.clipboard.writeText(text + "\n" + link); toast("Link da publicação copiado!"); }
    catch (e) { toast(link); }
  });
  const shareCommunity = $("#share-community-btn");
  if (shareCommunity) shareCommunity.onclick = () => {
    if (!state.detail) return;
    state.pendingShareProject = state.detail.id;
    openCommunity(true, null).then(() => {
      toast(state.community && state.community.canPost
        ? "Escreva algo e publique compartilhando este projeto 💬"
        : "Entre na sua conta para compartilhar este projeto na Comunidade.");
    });
  };
  const close = $("#detail-close");
  if (close) close.onclick = () => closeProject();
  const unavBack = $("#unavailable-back");
  if (unavBack) unavBack.onclick = () => closeProject();
  document.querySelectorAll("[data-lightbox]").forEach((img) => img.onclick = () => {
    state.lightbox = img.dataset.lightbox; renderPortal();
  });
  const lb = $("#lightbox");
  if (lb) lb.onclick = () => { state.lightbox = null; renderPortal(); };
  const share = $("#share-btn");
  if (share) share.onclick = async () => {
    const it = state.detail;
    const link = location.origin + projectPath(it.id);
    const text = `${it.name} — no MUNDO APP, criado por Daniel. Descubra. Jogue. Explore.`;
    if (navigator.share) { try { await navigator.share({ title: it.name, text, url: link }); return; } catch (e) {} }
    try { await navigator.clipboard.writeText(text + "\n" + link); toast("Link copiado! É só colar onde quiser."); }
    catch (e) { toast(link); }
  };
  const detailCodeSaved = $("#detail-code-saved");
  if (detailCodeSaved) detailCodeSaved.onclick = () => { state.recoveryCode = null; rerenderDetail(); };
  document.querySelectorAll("[data-detail-authmode]").forEach((b) => b.onclick = () => {
    state.detailAuthMode = b.dataset.detailAuthmode; rerenderDetail();
  });
  const detailAuth = $("#detail-auth-form");
  if (detailAuth) detailAuth.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(detailAuth), mode = detailAuth.dataset.mode;
    if (mode === "register" && fd.get("password") !== fd.get("password2")) {
      $("#detail-auth-err").innerHTML = `<div class="err">As senhas não são iguais. Confira e tente de novo.</div>`;
      return;
    }
    try {
      const r = await api("/api/auth/" + mode, { method: "POST", body: JSON.stringify({
        name: fd.get("name"), email: fd.get("email"), password: fd.get("password") }) });
      state.user = r.user;
      await afterAuth();
      if (r.recoveryCode) {
        state.recoveryCode = r.recoveryCode;
        toast("Conta criada! Guarde seu código de recuperação em Minha área.");
      } else toast("Bem-vindo de volta! Agora é só avaliar.");
      if (state.detail) await loadReviews(state.detail.id);
      rerenderDetail();
    } catch (err) {
      $("#detail-auth-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
    }
  };
  document.querySelectorAll("[data-review-star]").forEach((b) => b.onclick = () => {
    state.reviewStars = Number(b.dataset.reviewStar);
    document.querySelectorAll("[data-review-star]").forEach((x) =>
      x.classList.toggle("on", Number(x.dataset.reviewStar) <= state.reviewStars));
    const label = $("#review-stars-label");
    if (label) label.textContent = state.reviewStars + " de 5";
  });
  const refreshAfterReview = async (msg) => {
    const id = state.detail.id;
    await loadCatalog().catch(() => {});
    const fresh = state.data.items.find((i) => i.id === id);
    if (fresh) state.detail = fresh;
    state.reviews = null;
    await loadReviews(id);
    toast(msg);
    rerenderDetail();
  };
  const reviewForm = $("#review-form");
  if (reviewForm) reviewForm.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(reviewForm);
    if (!state.reviewStars) {
      $("#review-err").innerHTML = `<div class="err">Toque nas estrelas para escolher sua nota de 1 a 5.</div>`;
      return;
    }
    try {
      await api("/api/review", { method: "POST", body: JSON.stringify({
        id: state.detail.id, stars: state.reviewStars, comment: fd.get("comment"), device: deviceId() }) });
      await refreshAfterReview("Avaliação salva. Obrigado!");
    } catch (err) {
      $("#review-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
    }
  };
  const reviewDelete = $("#review-delete");
  if (reviewDelete) reviewDelete.onclick = async () => {
    if (!state.reviews || !state.reviews.my) return;
    if (!confirm("Excluir sua avaliação e comentário deste projeto?")) return;
    try {
      await api("/api/review/delete", { method: "POST", body: JSON.stringify({ reviewId: state.reviews.my.id }) });
      state.reviewStars = 0;
      await refreshAfterReview("Sua avaliação foi excluída.");
    } catch (e) { toast(e.message); }
  };
  document.querySelectorAll("[data-report-review]").forEach((b) => b.onclick = () => {
    state.reportFor = b.dataset.reportReview; rerenderDetail();
  });
  document.querySelectorAll("[data-report-cancel]").forEach((b) => b.onclick = () => {
    state.reportFor = null; rerenderDetail();
  });
  document.querySelectorAll(".report-review-form").forEach((f) => f.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    try {
      await api("/api/review/report", { method: "POST", body: JSON.stringify({
        reviewId: f.dataset.reviewId, reason: fd.get("reason") }) });
      state.reportFor = null;
      toast("Denúncia enviada. O Daniel vai analisar o comentário.");
      if (state.detail) { state.reviews = null; await loadReviews(state.detail.id); }
      rerenderDetail();
    } catch (err) { toast(err.message); }
  });
  const reviewsMore = $("#reviews-more");
  if (reviewsMore) reviewsMore.onclick = async () => {
    if (state.detail) await loadReviews(state.detail.id, true);
  };
  const rt = $("#report-toggle");
  if (rt) rt.onclick = () => $("#report-form").classList.toggle("hidden");
  const rf = $("#report-form");
  if (rf) rf.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(rf);
    try {
      await api("/api/report", { method: "POST", body: JSON.stringify({ id: state.detail.id, reason: fd.get("reason"), contact: fd.get("contact") }) });
      toast("Reporte enviado. Obrigado por avisar!");
      rf.reset(); rf.classList.add("hidden");
    } catch (err) { toast(err.message); }
  };
  const sf = $("#send-form");
  if (sf) {
    let type = sf.dataset.type || "jogo", priceType = sf.dataset.price || "gratis", plan = sf.dataset.plan || "base";
    sf.querySelectorAll("[data-type]").forEach((b) => b.onclick = () => {
      type = b.dataset.type;
      sf.querySelectorAll("[data-type]").forEach((x) => x.classList.toggle("on", x === b));
    });
    sf.querySelectorAll("[data-price]").forEach((b) => b.onclick = () => {
      priceType = b.dataset.price;
      sf.querySelectorAll("[data-price]").forEach((x) => x.classList.toggle("on", x === b));
      $("#price-field").classList.toggle("hidden", priceType !== "pago");
    });
    sf.querySelectorAll("[data-plan]").forEach((el) => el.onclick = () => {
      plan = el.dataset.plan;
      sf.querySelectorAll("[data-plan]").forEach((x) => x.classList.toggle("on", x === el));
      $("#pix-box").classList.toggle("hidden", plan === "base");
    });
    sf.onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(sf);
      const payload = {
        type, priceType, plan,
        name: fd.get("name"), creator: fd.get("creator"), category: fd.get("category"), version: fd.get("version"),
        desc: fd.get("desc"), cover: fd.get("cover"), video: fd.get("video"),
        gallery: String(fd.get("gallery") || "").split(/\n+/).map((s) => s.trim()).filter(Boolean),
        price: fd.get("price"), link: fd.get("link"), linkType: fd.get("linkType"),
        orientation: fd.get("orientation"), requirements: fd.get("requirements"),
        contact: fd.get("contact"), pixProof: fd.get("pixProof"),
      };
      try {
        const editId = sf.dataset.editId;
        const r = await api(editId ? "/api/dev/project/update" : "/api/submit",
          { method: "POST", body: JSON.stringify(editId ? { ...payload, id: editId } : payload) });
        state.editing = null;
        await loadMyProjects().catch(() => {});
        await loadCatalog().catch(() => {});
        state.view = "conta";
        toast(editId
          ? (r.resubmitted ? "Corrigido e reenviado! O projeto voltou para Pendente, aguardando nova análise do Daniel."
            : r.backToPending ? "Alterações salvas! O projeto voltou para aprovação do Daniel." : "Alterações salvas!")
          : "Enviado! Seu projeto entrou como Pendente, aguardando aprovação.");
        window.scrollTo(0, 0);
        renderPortal();
      } catch (err) {
        $("#send-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
        window.scrollTo(0, 0);
      }
    };
  }
}

let catalogWatchStarted = false;
async function refreshCatalogIfChanged() {
  if (IS_ADM || !state.data || state._refreshing) return;
  state._refreshing = true;
  try {
    const v = await api("/api/catalog/version");
    if (!v.version || v.version === state.data.version) return;
    const fresh = await api("/api/catalog");
    state.data = fresh;
    if (state.detail) {
      const it = fresh.items.find((i) => i.id === state.detail.id);
      if (it) state.detail = it;
      return; // não interrompe quem está na página do projeto
    }
    if (state.devProfile || state.devUnavailable) return; // nem quem está no perfil
    if (state.view !== "vitrine" && state.view !== "explorar") return;
    const y = window.scrollY || 0;
    const q = $("#q");
    const searching = q && document.activeElement === q;
    const pos = searching ? q.selectionStart : null;
    renderPortal();
    window.scrollTo(0, y);
    if (searching) { const nq = $("#q"); if (nq) { nq.focus(); nq.setSelectionRange(pos, pos); } }
  } catch (e) { /* sem internet agora: tenta no próximo ciclo */ }
  finally { state._refreshing = false; }
}
function startCatalogWatch() {
  if (catalogWatchStarted || IS_ADM) return;
  catalogWatchStarted = true;
  setInterval(() => { if (!document.hidden) refreshCatalogIfChanged(); }, 45000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) refreshCatalogIfChanged();
  });
  window.addEventListener("focus", () => refreshCatalogIfChanged());
  // Etapa 10: contador do sino atualiza sozinho, sem recarregar a página.
  const refreshBell = async () => {
    if (!state.user || document.hidden) return;
    const before = state.unread;
    const beforeIds = state.notifications.map((n) => n.id).join(",");
    try { await loadNotifications(); } catch (e) { return; }
    if (state.unread !== before || state.notifications.map((n) => n.id).join(",") !== beforeIds)
      rerenderKeepScroll();
  };
  setInterval(refreshBell, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshBell(); });
  window.addEventListener("focus", refreshBell);
}
async function bootPortal() {
  state.favCats = loadFavCatsLocal();
  $("#app").innerHTML = `<div class="wrap" style="padding-top:60px;text-align:center;color:var(--mut)">Carregando o MUNDO APP...</div>`;
  try {
    await loadCatalog();
    try {
      const me = await api("/api/auth/me");
      state.user = me.user;
      if (state.user && Array.isArray(state.user.favoriteIds)) state.favoriteIds = state.user.favoriteIds.slice();
      if (state.user && state.user.notificationPreferences) state.notifPrefs = state.user.notificationPreferences;
      if (state.user && typeof state.user.unreadNotifications === "number") state.unread = state.user.unreadNotifications;
      await syncFavAfterAuth().catch(() => {});
      if (state.user) { await loadMyProjects(); await loadLibrary().catch(() => {}); await loadNotifications().catch(() => {}); }
    } catch (e) { state.user = null; }
    const itemId = routeProjectId();
    const devSlug = routeDevSlug();
    const comRoute = routeCommunity();
    renderPortal();
    startCatalogWatch();
    if (comRoute) openCommunity(false, comRoute.id);
    else if (devSlug) openDevProfile(devSlug, false);
    else if (itemId) openProject(itemId, false);
  } catch (e) {
    $("#app").innerHTML = `<div class="wrap" style="padding-top:60px"><div class="err">Não consegui carregar o MUNDO APP agora. Confira sua internet e <a href="/">toque para tentar de novo</a>.</div></div>`;
  }
}

/* ================= ADM PORTAL ================= */
const adm = { tab: "inicio", data: null, recovery: null, search: "", editing: null, ratingsFor: null, analyzing: null, profileFormOpen: false,
  statsPeriod: "30", statsGranularity: "day", statsData: null, statsLoading: false, statsError: "", statsBucket: null };
const ADM_TABS = [
  ["inicio", "Início"], ["estatisticas", "Estatísticas"], ["pendente", "Pendente"], ["correcao", "Em correção"], ["aprovado", "Aprovado"], ["destaque", "Destaque Ativo"],
  ["pausado", "Pausado"], ["rejeitados", "Rejeitados"], ["todos", "Todos"],
  ["reportes", "Reportes"], ["comentarios", "Comentários"], ["comunidade", "Comunidade"], ["comunicados", "Comunicados"], ["desenvolvedores", "Desenvolvedores"], ["ajustes", "Ajustes"],
];
function admFilter(items) {
  switch (adm.tab) {
    case "pendente": return items.filter((i) => i.status === "pending");
    case "correcao": return items.filter((i) => i.status === "changes_requested");
    case "aprovado": return items.filter((i) => i.status === "approved" && !i.paused);
    case "destaque": return items.filter((i) => i.featuredActive);
    case "pausado": return items.filter((i) => i.paused && i.status !== "rejected");
    case "rejeitados": return items.filter((i) => i.status === "rejected");
    default: return items;
  }
}
function statusBadge(it) {
  if (it.status === "pending") return '<span class="status pending">Pendente</span>';
  if (it.status === "changes_requested") return '<span class="status correction">Em correção</span>';
  if (it.status === "rejected") return '<span class="status rejected">Recusado</span>';
  if (it.paused) return '<span class="status paused">Pausado</span>';
  return '<span class="status approved">Aprovado</span>';
}
function fmtDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("pt-BR");
}
function fmtDateTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function admCard(it) {
  const planTxt = it.plan === "d7" ? "Destaque 7 dias" : it.plan === "d30" ? "Destaque 30 dias" : "Base";
  return `<div class="adm-card">
    <div class="rowcard">
      <img class="ic" src="${esc(it.cover)}" alt="" onerror="this.src='/icon-192.png'">
      <div class="tt"><b>${esc(it.name)}</b><span>${esc(it.creator)} · ${esc(it.category)} · ${ratingText(it)}</span>${badges(it)}</div>
      ${statusBadge(it)}
    </div>
    <div class="info">
      <span>Plano:</span> ${planTxt}${it.plan !== "base" ? (it.pixConfirmed ? " · Pix confirmado ✓" : " · <b>Pix ainda não confirmado</b>") : ""}
      ${it.featuredActive ? `<br><span>Destaque:</span> ${it.sponsored ? "Patrocinado até " + fmtDate(it.featuredUntil) : "Editorial (sem prazo)"}` : ""}
      <br><span>Link:</span> <a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(it.link)}</a>
      ${it.desc ? `<br><span>Descrição:</span> ${esc(it.desc)}` : ""}
      ${it.ownerName ? `<br><span>Desenvolvedor dono:</span> ${esc(it.ownerName)}${it.ownerEmail ? " · " + esc(it.ownerEmail) : ""}` : ""}
      ${it.contact ? `<br><span>Contato do criador:</span> ${esc(it.contact)}` : ""}
      ${it.pixProof ? `<br><span>Comprovante Pix:</span> ${esc(it.pixProof)}` : ""}
      <br><span>Versão:</span> ${esc(it.version || "1.0.0")} · <span>Visualizações:</span> ${it.stats ? it.stats.views : 0} · <span>Cliques:</span> ${it.stats ? it.stats.clicks : 0} · <span>Favoritos:</span> ${it.favorites || 0}
      <br><span>Enviado em:</span> ${fmtDate(it.createdAt)}
    </div>
    ${it.decision && it.decision.reason && (it.status === "changes_requested" || it.status === "rejected")
      ? `<div class="decision-box ${it.status === "rejected" ? "rejected" : ""}"><b>${it.status === "rejected" ? "Motivo da recusa" : "Alterações solicitadas"}:</b> ${esc(it.decision.reason)}</div>` : ""}
    <div class="adm-btns">
      <button class="btn small" data-analyze="${it.id}">🔎 Analisar projeto</button>
      ${it.plan !== "base" && !it.pixConfirmed ? `<button class="btn small ghost" data-act="confirmPix" data-id="${it.id}">Confirmar Pix recebido</button>` : ""}
      ${it.status === "approved" && !it.paused ? `<button class="btn small gray" data-act="pause" data-id="${it.id}">Pausar link quebrado</button>` : ""}
      ${it.paused && it.status === "approved" ? `<button class="btn small" data-act="unpause" data-id="${it.id}">Reativar</button>` : ""}
      ${it.status === "approved" ? `
        <button class="btn small ghost" data-act="feature7" data-id="${it.id}">Destaque 7 dias</button>
        <button class="btn small ghost" data-act="feature30" data-id="${it.id}">Destaque 30 dias</button>
        <button class="btn small ghost" data-act="featureEditorial" data-id="${it.id}">Destaque editorial</button>
        ${it.featuredActive ? `<button class="btn small gray" data-act="unfeature" data-id="${it.id}">Tirar destaque</button>` : ""}
        <button class="btn small ${it.tested ? "" : "gray"}" data-act="tested" data-id="${it.id}" data-v="${it.tested ? "0" : "1"}">${it.tested ? "Testado pelo MUNDO APP ✓" : "Marcar Testado pelo MUNDO APP"}</button>` : ""}
      <button class="btn small" data-edit-adm="${it.id}">Editar projeto</button>
      <button class="btn small ghost" data-ratings="${it.id}">Avaliações (${it.rating ? it.rating.count : 0})</button>
      <button class="btn small gray" data-act="price" data-id="${it.id}">Preço: ${esc(priceLabel(it))}</button>
      <button class="btn small danger" data-act="delete" data-id="${it.id}">Excluir</button>
    </div>
    ${adm.ratingsFor === it.id ? ratingsPanel(it) : ""}
  </div>`;
}
function admReviewCard(r, showProject) {
  const hidden = r.status === "hidden";
  return `<div class="adm-card">
    <div style="display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap">
      <b style="flex:1;min-width:0">${esc(r.authorName)}</b>
      ${starsRow(r.stars)}
      ${hidden ? '<span class="status rejected">Oculto</span>' : '<span class="status approved">Visível</span>'}
      ${r.reports.length ? `<span class="status pending">${r.reports.length} denúncia${r.reports.length > 1 ? "s" : ""}</span>` : ""}
    </div>
    <div class="info">
      ${showProject ? `<span>Projeto:</span> <b>${esc(r.itemName)}</b><br>` : ""}
      ${r.authorEmail ? `<span>E-mail (só você vê):</span> ${esc(r.authorEmail)}<br>` : ""}
      <span>Em:</span> ${fmtDateTime(r.createdAt)}${r.edited ? " · editado em " + fmtDateTime(r.updatedAt) : ""}
    </div>
    ${r.comment ? `<p class="desc" style="margin:10px 0 0">${esc(r.comment)}</p>` : `<p style="color:var(--mut);margin:10px 0 0">Avaliação sem comentário.</p>`}
    ${r.reports.length ? `<div class="decision-box"><b>Denúncias:</b>${r.reports.map((x) =>
      `<br>• ${esc(x.reason)}${x.userName ? " — por " + esc(x.userName) : ""} (${fmtDateTime(x.createdAt)})`).join("")}</div>` : ""}
    <div class="adm-btns">
      ${hidden
        ? `<button class="btn small" data-review-mod="show" data-review-id="${r.id}">Reexibir comentário</button>`
        : `<button class="btn small warn" data-review-mod="hide" data-review-id="${r.id}">Ocultar comentário</button>`}
      ${r.reports.length && !hidden ? `<button class="btn small ghost" data-review-mod="dismissReports" data-review-id="${r.id}">Descartar denúncias</button>` : ""}
      <button class="btn small danger" data-review-mod="remove" data-review-id="${r.id}">Remover definitivamente</button>
    </div>
  </div>`;
}

// Etapa 12: moderação da Comunidade no ADM existente (separada das
// avaliações da etapa 6). Denunciados primeiro; ocultar tira do feed e do
// link público, o autor é avisado na central.
function admCommunityCard(post) {
  const modBtns = (kind, id, status, reports) => `
    ${status === "hidden"
      ? `<button class="btn small" data-com-mod="show" data-post="${post.id}" data-comment="${id}">Reexibir</button>`
      : `<button class="btn small warn" data-com-mod="hide" data-post="${post.id}" data-comment="${id}">Ocultar</button>`}
    ${reports.length && status !== "hidden" ? `<button class="btn small ghost" data-com-mod="dismissReports" data-post="${post.id}" data-comment="${id}">Descartar denúncias</button>` : ""}
    <button class="btn small danger" data-com-mod="remove" data-post="${post.id}" data-comment="${id}">Remover definitivamente</button>`;
  const reportsHtml = (reports) => reports.length
    ? `<div class="decision-box"><b>Denúncias:</b>${reports.map((x) =>
      `<br>• ${esc(x.reason)}${x.userName ? " — por " + esc(x.userName) : ""} (${fmtDateTime(x.createdAt)})`).join("")}</div>` : "";
  return `<div class="adm-card">
    <div style="display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap">
      <b style="flex:1;min-width:0">${esc(post.author.name)}</b>
      ${post.status === "hidden" ? '<span class="status rejected">Oculta</span>' : '<span class="status approved">Visível</span>'}
      ${post.reports.length ? `<span class="status pending">${post.reports.length} denúncia${post.reports.length > 1 ? "s" : ""}</span>` : ""}
    </div>
    <div class="info">
      ${post.authorEmail ? `<span>E-mail (só você vê):</span> ${esc(post.authorEmail)}<br>` : ""}
      <span>Em:</span> ${fmtDateTime(post.createdAt)}${post.edited ? " · editado" : ""} ·
      <span>Curtidas:</span> ${post.likes || 0} · <span>Comentários:</span> ${post.commentsCount || 0}
      ${post.projectName ? `<br><span>Projeto vinculado:</span> ${esc(post.projectName)}${post.project ? "" : " (fora da vitrine agora — card oculto na publicação)"}` : ""}
      <br><span>Link:</span> <a href="/comunidade/${esc(post.id)}" target="_blank" rel="noopener">/comunidade/${esc(post.id)}</a>
    </div>
    ${post.text ? `<p class="desc" style="margin:10px 0 0">${esc(post.text)}</p>` : ""}
    ${post.image ? `<img class="com-image" src="${esc(post.image)}" alt="" loading="lazy" onerror="this.style.display='none'">` : ""}
    ${reportsHtml(post.reports)}
    <div class="adm-btns">${modBtns("post", "", post.status, post.reports)}</div>
    ${(post.comments || []).length ? `<div style="margin-top:14px;border-top:1px solid var(--line);padding-top:12px">
      <b>Comentários (${post.comments.length})</b>
      ${post.comments.map((c) => `<div class="comment" style="margin-top:10px">
        <div class="comment-head"><b>${esc(c.authorName)}</b>
          ${c.parentId ? '<span class="status paused">Resposta</span>' : ""}
          ${c.status === "hidden" ? '<span class="status rejected">Oculto</span>' : '<span class="status approved">Visível</span>'}
          ${c.reports.length ? `<span class="status pending">${c.reports.length} denúncia${c.reports.length > 1 ? "s" : ""}</span>` : ""}
        </div>
        <div class="info">${c.authorEmail ? `<span>E-mail (só você vê):</span> ${esc(c.authorEmail)}<br>` : ""}<span>Em:</span> ${fmtDateTime(c.createdAt)}${c.edited ? " · editado" : ""}</div>
        <p>${esc(c.text)}</p>
        ${reportsHtml(c.reports)}
        <div class="adm-btns">${modBtns("comment", c.id, c.status, c.reports)}</div>
      </div>`).join("")}
    </div>` : ""}
  </div>`;
}
function ratingsPanel(it) {
  const entries = (adm.data.ratingsDetail && adm.data.ratingsDetail[it.id]) || [];
  const reviews = (adm.data.reviewsDetail || []).filter((r) => r.itemId === it.id);
  if (!entries.length && !reviews.length) return `<div class="info" style="margin-top:12px">Este projeto ainda não tem avaliações.</div>`;
  const dist = it.rating && it.rating.dist
    ? [5, 4, 3, 2, 1].map((n) => `${n}★: ${it.rating.dist[n] || 0}`).join(" · ") : "";
  return `<div style="margin-top:12px;border-top:1px solid var(--line);padding-top:12px">
    <b>Avaliações reais: ${it.rating ? it.rating.count : 0}</b> <span style="color:var(--mut)">(${dist})</span>
    ${entries.length ? `<div class="info"><b>Sem conta (antigas, por aparelho):</b></div>
    ${entries.map((e) => `<div class="info">${"★".repeat(e.stars)}${"☆".repeat(5 - e.stars)} · ${esc(e.deviceLabel)}
      <button class="btn small danger" data-del-rating="${it.id}" data-device="${esc(e.device)}" style="padding:4px 12px;font-size:12.5px;margin-left:8px">Apagar</button></div>`).join("")}` : ""}
    ${reviews.length ? `<div class="info" style="margin-bottom:10px"><b>Com conta e comentário:</b></div>
    ${reviews.map((r) => admReviewCard(r, false)).join("")}` : ""}
    <div class="adm-btns"><button class="btn small danger" data-clear-ratings="${it.id}">Apagar todas as avaliações</button></div>
  </div>`;
}
function admAnalysis(it) {
  const planTxt = it.plan === "d7" ? "Destaque 7 dias" : it.plan === "d30" ? "Destaque 30 dias" : "Base";
  const linkTxt = it.linkType === "apk" ? "APK (baixar Android)" : it.linkType === "externo" ? "Externo (loja/site)" : "Web (abre no navegador)";
  const gal = (it.gallery && it.gallery.length) ? it.gallery : [it.cover];
  const kv = (label, value) => `<div><small>${label}</small><b>${value}</b></div>`;
  const pixProof = it.pixProof
    ? (/^https?:\/\//.test(it.pixProof)
      ? `<a href="${esc(it.pixProof)}" target="_blank" rel="noopener">${esc(it.pixProof)}</a>` : esc(it.pixProof))
    : "—";
  return `<div class="adm-card">
    <button class="btn small gray" id="analysis-back">← Voltar para a lista</button>
    <div style="display:flex;align-items:flex-start;gap:10px;margin-top:14px">
      <b style="font-size:20px;flex:1;min-width:0">Análise: ${esc(it.name)}</b>${statusBadge(it)}
    </div>
    <div style="margin-top:6px">${badges(it)}</div>
    <img class="analysis-cover" style="margin-top:14px" src="${esc(it.cover)}" alt="Capa de ${esc(it.name)}" onerror="this.src='/icon-512.png'">
    <div class="info"><span>Capa:</span> <a href="${esc(it.cover)}" target="_blank" rel="noopener">${esc(it.cover)}</a></div>
    <b style="display:block;margin-top:16px">Galeria (${gal.length} ${gal.length === 1 ? "imagem" : "imagens"})</b>
    <div class="analysis-gal">${gal.map((g) =>
      `<a href="${esc(g)}" target="_blank" rel="noopener"><img src="${esc(g)}" alt="" loading="lazy" onerror="this.src='/icon-512.png'"></a>`).join("")}</div>
    <div class="kv">
      ${kv("Tipo", it.type === "app" ? "Aplicativo" : "Jogo")}
      ${kv("Categoria", esc(it.category))}
      ${kv("Versão", esc(it.version || "1.0.0"))}
      ${kv("Preço", esc(priceLabel(it)))}
      ${kv("Criador", esc(it.creator))}
      ${kv("Desenvolvedor dono", esc(it.ownerName || "—") + (it.ownerEmail ? "<br>" + esc(it.ownerEmail) : ""))}
      ${kv("Contato (só você vê)", esc(it.contact || "—"))}
      ${kv("Plano", planTxt + (it.plan !== "base" ? (it.pixConfirmed ? " · Pix confirmado ✓" : " · Pix NÃO confirmado") : ""))}
      ${kv("Comprovante Pix (só você vê)", pixProof)}
      ${kv("Tipo de link", linkTxt)}
      ${kv("Orientação", esc(it.orientation || "—"))}
      ${kv("Requisitos", esc(it.requirements || "—"))}
      ${kv("Enviado em", fmtDateTime(it.createdAt))}
      ${kv("Atualizado em", it.updatedAt ? fmtDateTime(it.updatedAt) : "—")}
      ${kv("Visualizações / Cliques", `${it.stats ? it.stats.views : 0} / ${it.stats ? it.stats.clicks : 0}`)}
      ${kv("Avaliação", ratingText(it))}
    </div>
    <b>Descrição</b>
    <div class="desc" style="margin-top:6px">${esc(it.desc || "Sem descrição.")}</div>
    <div class="adm-btns">
      <a class="btn small" href="${esc(it.link)}" target="_blank" rel="noopener" style="text-decoration:none">▶ Testar link (${it.linkType === "apk" ? "baixar" : "jogar/abrir"})</a>
      <button class="btn small ghost" data-edit-adm="${it.id}">Editar projeto</button>
      ${it.plan !== "base" && !it.pixConfirmed ? `<button class="btn small ghost" data-act="confirmPix" data-id="${it.id}">Confirmar Pix recebido</button>` : ""}
    </div>
    <div class="info"><span>Link do projeto:</span> <a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(it.link)}</a></div>
    ${it.video ? `<div class="info"><span>Vídeo de apresentação:</span> <a href="${esc(it.video)}" target="_blank" rel="noopener">${esc(it.video)}</a></div>` : ""}
    ${it.decision && it.decision.reason
      ? `<div class="decision-box ${it.decision.type === "rejected" ? "rejected" : it.decision.type === "approved" ? "approved" : ""}"><b>Última decisão (${fmtDateTime(it.decision.at)}):</b><br>${esc(it.decision.reason)}</div>` : ""}
    <div class="hist">
      <b>Histórico de decisões e atualizações</b>
      ${(it.history && it.history.length) ? it.history.map((h) =>
        `<div class="hist-item"><span>${fmtDateTime(h.at)}${h.by ? " · " + esc(h.by) : ""}</span>${esc(h.label)}${h.reason ? `<br><b>Motivo:</b> ${esc(h.reason)}` : ""}</div>`).join("")
        : `<div class="hist-item">Nenhum evento registrado ainda.</div>`}
    </div>
    <div style="margin-top:18px;border-top:1px solid var(--line);padding-top:16px">
      <b style="font-size:16.5px">Sua decisão</b>
      <div class="info">Aprovado entra na vitrine na hora. Recusado ou em correção fica fora da vitrine, e o desenvolvedor recebe a notificação com o motivo para corrigir e reenviar.</div>
      <div id="decision-err" style="margin-top:12px"></div>
      <div class="field" style="margin-top:12px">
        <label class="lb">Motivo <small>(obrigatório para recusar ou solicitar alterações; na aprovação é uma observação opcional)</small></label>
        <textarea class="in" id="decision-reason" maxlength="1000" placeholder="Ex.: a capa está cortada e o link não abre no celular. Corrija e reenvie."></textarea>
      </div>
      <div class="decision-btns">
        <button class="btn" data-decision="approve" data-id="${it.id}">✓ Aprovar e publicar na vitrine</button>
        <button class="btn warn" data-decision="requestChanges" data-id="${it.id}">✏️ Solicitar alterações</button>
        <button class="btn danger" data-decision="reject" data-id="${it.id}">✕ Recusar projeto</button>
      </div>
    </div>
  </div>`;
}

/* ===== Estatísticas e desempenho (etapa 7, dentro do ADM existente) ===== */
async function loadAdmStats() {
  if (adm.statsLoading) return;
  adm.statsLoading = true;
  try {
    adm.statsData = await api(`/api/admin/statistics?period=${adm.statsPeriod}&granularity=${adm.statsGranularity}`);
    adm.statsError = "";
  } catch (e) {
    adm.statsError = e.message || "Não consegui carregar as estatísticas agora.";
  }
  adm.statsLoading = false;
  if (adm.tab === "estatisticas" && !adm.analyzing && !adm.editing) renderAdm();
}
// Atualização automática enquanto a aba Estatísticas estiver aberta.
setInterval(() => {
  if (typeof IS_ADM !== "undefined" && IS_ADM && adm.tab === "estatisticas"
    && !adm.analyzing && !adm.editing && !document.hidden) loadAdmStats();
}, 30000);
function statsBucketLabel(key, granularity) {
  if (granularity === "month") {
    const [y, m] = key.split("-");
    return `${m}/${y}`;
  }
  const [y, m, d] = key.split("-");
  return granularity === "week" ? `sem. ${d}/${m}` : `${d}/${m}`;
}
function statsChart(title, series, field, granularity, color) {
  const max = Math.max(0, ...series.map((b) => b[field] || 0));
  const total = series.reduce((a, b) => a + (b[field] || 0), 0);
  if (!series.length || !total)
    return `<div class="adm-card"><b>${title}</b>
      <div class="info">Ainda sem dados neste período.</div></div>`;
  const selected = series.find((b) => b.key === adm.statsBucket);
  return `<div class="adm-card"><b>${title}</b> <span style="color:var(--mut);font-size:13px">total no gráfico: ${total}</span>
    <div class="chart" role="img" aria-label="${title}: total ${total}">
      ${series.map((b) => {
        const v = b[field] || 0;
        const h = max ? Math.max(v ? 8 : 2, Math.round((v / max) * 100)) : 2;
        return `<button class="chart-col ${adm.statsBucket === b.key ? "on" : ""}" data-stats-bucket="${b.key}"
          title="${statsBucketLabel(b.key, granularity)}: ${v}">
          <span class="chart-val">${v || ""}</span>
          <span class="chart-bar" style="height:${h}%;background:${color}"></span>
          <span class="chart-lab">${statsBucketLabel(b.key, granularity)}</span>
        </button>`;
      }).join("")}
    </div>
    <div class="info">${selected
      ? `<b>${statsBucketLabel(selected.key, granularity)}:</b> ${selected.usuarios} usuário(s) novo(s) · ${selected.projetos} projeto(s) novo(s) · ${selected.visualizacoes} visualização(ões) · ${selected.cliques} clique(s) · ${selected.avaliacoes} avaliação(ões).`
      : "Toque numa barra para ver os números daquele período."}</div></div>`;
}
function statsRanking(title, list, format) {
  return `<div class="adm-card"><b>${title}</b>
    ${list && list.length ? list.map((r, idx) => `
      <button class="rank-row" data-analyze="${r.id}">
        <span class="rank-pos">${idx + 1}º</span>
        <img src="${esc(r.cover)}" alt="" onerror="this.src='/icon-192.png'">
        <span class="rank-name"><b>${esc(r.name)}</b><small>${r.type === "app" ? "Aplicativo" : "Jogo"}${r.paused ? " · pausado" : r.status !== "approved" ? " · fora da vitrine" : ""}</small></span>
        <span class="rank-val">${format(r)}</span>
      </button>`).join("")
      : `<div class="info">Ainda sem dados neste período.</div>`}
  </div>`;
}
function admStatistics() {
  const periodBtn = (v, label) => `<button class="chip-btn ${adm.statsPeriod === v ? "on" : ""}" data-stats-period="${v}">${label}</button>`;
  const granBtn = (v, label) => `<button class="chip-btn ${adm.statsGranularity === v ? "on" : ""}" data-stats-granularity="${v}">${label}</button>`;
  const head = `<div class="adm-card">
    <b style="font-size:17px">Estatísticas e desempenho</b>
    <div class="info">Números reais do banco do MUNDO APP — nada fictício. Atualiza sozinho a cada 30 segundos com esta aba aberta.</div>
    <div class="chip-row" style="margin-top:12px">${periodBtn("7", "7 dias")}${periodBtn("30", "30 dias")}${periodBtn("90", "90 dias")}${periodBtn("all", "Tudo")}</div>
    <div class="chip-row">${granBtn("day", "Por dia")}${granBtn("week", "Por semana")}${granBtn("month", "Por mês")}
      <button class="chip-btn" id="stats-refresh" style="margin-left:auto">↻ Atualizar agora</button></div>
    ${adm.statsLoading ? `<div class="info">Atualizando...</div>` : ""}
    ${adm.statsError ? `<div class="err" style="margin-top:10px">${esc(adm.statsError)}</div>` : ""}
  </div>`;
  const d = adm.statsData;
  if (!d) return head + `<div class="empty">${adm.statsLoading ? "Carregando os números reais..." : "Toque em Atualizar agora para carregar."}</div>`;
  const t = d.totals, pt = d.periodTotals;
  const periodLabel = d.period === "all" ? "desde o começo" : `nos últimos ${d.period} dias`;
  const card = (label, value, sub) => `<div class="stat"><b>${value}</b><span>${label}</span>${sub ? `<small class="stat-sub">${sub}</small>` : ""}</div>`;
  const compareRow = (c) => {
    const maxViews = Math.max(1, ...d.compare.map((x) => x.visualizacoes));
    const maxClicks = Math.max(1, ...d.compare.map((x) => x.cliques));
    return `<div class="compare-row">
      <b>${c.type === "app" ? "📱 Aplicativos" : "🎮 Jogos"}</b>
      <span>${c.projetos} publicado(s) · nota média ${c.notaMedia == null ? "sem avaliação" : c.notaMedia + "★ (" + c.avaliacoes + ")"} · conversão ${c.conversao == null ? "—" : c.conversao + "%"} · favoritos ${c.favoritos || 0}</span>
      <div class="compare-bar"><small>Visualizações</small><div class="dist-bar"><i style="width:${Math.round(c.visualizacoes / maxViews * 100)}%;background:var(--blue)"></i></div><b>${c.visualizacoes}</b></div>
      <div class="compare-bar"><small>Cliques</small><div class="dist-bar"><i style="width:${Math.round(c.cliques / maxClicks * 100)}%;background:var(--amber)"></i></div><b>${c.cliques}</b></div>
    </div>`;
  };
  return head + `
  <div class="stats">
    ${card("Usuários (contas)", t.usuarios, `+${pt.novosUsuarios} ${periodLabel}`)}
    ${card("Desenvolvedores com projeto", t.desenvolvedores)}
    ${card("Projetos publicados", t.projetosPublicados, `+${pt.novosProjetos} novo(s) ${periodLabel}`)}
    ${card("Pendentes de aprovação", t.pendentes)}
    ${card("Em correção", t.emCorrecao)}
    ${card("Recusados", t.recusados)}
    ${card("Pausados", t.pausados)}
    ${card("Visualizações (total)", t.visualizacoes, `${pt.visualizacoes} ${periodLabel}`)}
    ${card("Cliques em Jogar/Baixar (total)", t.cliques, `${pt.cliques} ${periodLabel}`)}
    ${card("Avaliações (total)", t.avaliacoes, `${pt.avaliacoes} ${periodLabel}`)}
    ${card("Favoritos nas bibliotecas (total)", t.favoritos || 0, `${pt.favoritos || 0} ${periodLabel}`)}
  </div>
  <div class="note" style="margin-bottom:14px">📅 O gráfico de <b>visualizações e cliques por data</b> ${d.seriesSince
    ? `começa em <b>${fmtDate(d.seriesSince + "T12:00:00")}</b>, quando o registro diário entrou no ar — antes disso os contadores guardavam só o total, então o passado não é inventado.`
    : `começa a partir de agora, quando o registro diário entrou no ar — antes os contadores guardavam só o total, então o passado não é inventado.`}
    Usuários, projetos e avaliações com conta usam as datas reais já gravadas.${d.legacyRatings ? ` Avaliações antigas sem conta (${d.legacyRatings}) contam no total e no ranking "Tudo", mas não têm data para o gráfico.` : ""}</div>
  ${statsRanking("👁️ Mais visualizados", d.rankings.visualizacoes, (r) => r.value)}
  ${statsRanking("▶️ Mais cliques em Jogar/Baixar", d.rankings.cliques, (r) => r.value)}
  ${statsRanking("⭐ Melhores avaliações", d.rankings.avaliacoes, (r) => `${r.value}★ <small>(${r.count})</small>`)}
  ${statsRanking("❤️ Mais favoritados", d.rankings.favoritos, (r) => r.value)}
  <div class="adm-card"><b>🎮 Jogos x 📱 Aplicativos</b>
    <div class="info">Só projetos publicados na vitrine. Conversão = cliques ÷ visualizações.</div>
    ${d.compare.map(compareRow).join("")}
  </div>
  ${statsChart("Novos usuários", d.series, "usuarios", d.granularity, "var(--blue)")}
  ${statsChart("Novos projetos", d.series, "projetos", d.granularity, "var(--sky)")}
  ${statsChart("Visualizações", d.series, "visualizacoes", d.granularity, "#16a34a")}
  ${statsChart("Cliques em Jogar/Baixar", d.series, "cliques", d.granularity, "var(--amber)")}
  ${statsChart("Avaliações com conta", d.series, "avaliacoes", d.granularity, "#9333ea")}
  ${statsChart("Novos favoritos", d.series, "favoritos", d.granularity, "#dc2626")}
  <div class="info" style="text-align:center;color:var(--mut)">Atualizado em ${fmtDateTime(d.generatedAt)} · toque num projeto do ranking para abrir a análise dele.</div>`;
}
function admDashboard() {
  const st = adm.data.stats || {};
  const d = adm.data;
  const card = (label, value, tab) => `<button class="stat" ${tab ? `data-goto="${tab}"` : ""}><b>${value == null ? 0 : value}</b><span>${label}</span></button>`;
  return `
  <div class="adm-card" style="background:linear-gradient(135deg,#084aab,#1293e8);color:#fff;border:0">
    <b style="font-size:17px">Controle total do MUNDO APP</b>
    <div class="info" style="color:#dbeafe">Só você, Daniel, acessa este painel. Aqui você aprova, edita, destaca, pausa e exclui qualquer projeto, gerencia desenvolvedores, avaliações, reportes, preços e Pix.</div>
    <div class="adm-btns">
      <button class="btn small" id="install-adm-top" style="background:var(--yellow);color:#4a3200">Instalar painel ADM</button>
      <button class="btn small ghost" data-goto="pendente">Ver pendentes (${st.pendentes || 0})</button>
    </div>
    <div class="info" style="color:#bfdbfe;font-size:13px">Se o botão não abrir a instalação: no Chrome, três pontinhos → <b>Adicionar à tela inicial</b>. O painel instala separado do app, direto neste endereço.</div>
  </div>
  <div class="stats">
    ${card("Projetos no total", st.total, "todos")}
    ${card("Pendentes de aprovação", st.pendentes, "pendente")}
    ${card("Em correção", st.emCorrecao, "correcao")}
    ${card("Na vitrine", st.aprovados, "aprovado")}
    ${card("Destaques ativos", st.destaques, "destaque")}
    ${card("Pausados", st.pausados, "pausado")}
    ${card("Rejeitados", st.rejeitados, "rejeitados")}
    ${card("Jogos", st.jogos, "todos")}
    ${card("Aplicativos", st.apps, "todos")}
    ${card("Desenvolvedores", st.desenvolvedores, "desenvolvedores")}
    ${card("Avaliações recebidas", st.avaliacoes, "todos")}
    ${card("Reportes abertos", st.reportesAbertos, "reportes")}
    ${card("Comentários", st.comentarios, "comentarios")}
    ${card("Denúncias de comentários", st.denunciasComentarios, "comentarios")}
    ${card("Comentários ocultos", st.comentariosOcultos, "comentarios")}
    ${card("Publicações na Comunidade", st.comunidadePublicacoes, "comunidade")}
    ${card("Denúncias na Comunidade", st.comunidadeDenuncias, "comunidade")}
    ${card("Favoritos nas bibliotecas", st.favoritos, "estatisticas")}
    ${card("Vagas de destaque livres", d.radar ? d.radar.livres + " de " + d.radar.vagas : 0, "ajustes")}
    ${card("Ver estatísticas e rankings →", "📊", "estatisticas")}
  </div>
  <div class="adm-card"><b>Atalhos rápidos</b>
    <div class="adm-btns">
      <button class="btn small ghost" data-goto="todos">Todos os projetos</button>
      <button class="btn small ghost" data-goto="desenvolvedores">Desenvolvedores</button>
      <button class="btn small ghost" data-goto="reportes">Reportes</button>
      <button class="btn small ghost" data-goto="ajustes">Preços, Pix, backup e senha</button>
    </div></div>`;
}
function admEditForm(it) {
  const cats = adm.data.categories || [];
  const sel = (a, b) => a === b ? " selected" : "";
  return `<div class="adm-card">
    <b style="font-size:17px">Editar projeto: ${esc(it.name)}</b>
    <div class="info">Você pode mudar tudo aqui. Status, destaque, Pix e selo Testado continuam nos botões do projeto.
    ${it.ownerName ? `<br><span>Desenvolvedor dono:</span> ${esc(it.ownerName)}${it.ownerEmail ? " · " + esc(it.ownerEmail) : ""}` : ""}</div>
    <div id="adm-edit-err" style="margin-top:12px"></div>
    <form id="adm-edit-form" data-id="${it.id}" style="margin-top:6px">
      <div class="field"><label class="lb">Tipo</label>
        <select class="in" name="type"><option value="jogo"${sel("jogo", it.type)}>Jogo</option><option value="app"${sel("app", it.type)}>Aplicativo</option></select></div>
      <div class="field"><label class="lb">Nome *</label><input class="in" name="name" required maxlength="80" value="${esc(it.name)}"></div>
      <div class="field"><label class="lb">Criador</label><input class="in" name="creator" maxlength="60" value="${esc(it.creator)}"></div>
      <div class="field"><label class="lb">Categoria</label>
        <select class="in" name="category">${cats.map((c) => `<option${sel(c, it.category)}>${esc(c)}</option>`).join("")}</select></div>
      <div class="field"><label class="lb">Versão</label><input class="in" name="version" maxlength="20" value="${esc(it.version || "1.0.0")}"></div>
      <div class="field"><label class="lb">Descrição</label><textarea class="in" name="desc" maxlength="1200">${esc(it.desc || "")}</textarea></div>
      <div class="field"><label class="lb">Link da capa (imagem) *</label><input class="in" name="cover" required inputmode="url" value="${esc(it.cover)}"></div>
      <div class="field"><label class="lb">Galeria <small>(links de imagens, um por linha)</small></label>
        <textarea class="in" name="gallery">${esc((it.gallery || []).join("\n"))}</textarea></div>
      <div class="field"><label class="lb">Vídeo de apresentação <small>(YouTube, Vimeo ou .mp4 — opcional)</small></label><input class="in" name="video" inputmode="url" maxlength="500" value="${esc(it.video || "")}"></div>
      <div class="field"><label class="lb">Preço</label>
        <select class="in" name="priceType"><option value="gratis"${sel("gratis", it.priceType)}>Grátis</option><option value="pago"${sel("pago", it.priceType)}>Pago</option></select></div>
      <div class="field"><label class="lb">Preço (R$) <small>se for pago</small></label><input class="in" name="price" inputmode="decimal" value="${esc(it.price || "")}"></div>
      <div class="field"><label class="lb">Link do jogo/app *</label><input class="in" name="link" required inputmode="url" value="${esc(it.link)}"></div>
      <div class="field"><label class="lb">Tipo de link</label>
        <select class="in" name="linkType"><option value="web"${sel("web", it.linkType)}>Web</option><option value="apk"${sel("apk", it.linkType)}>APK</option><option value="externo"${sel("externo", it.linkType)}>Externo</option></select></div>
      <div class="field"><label class="lb">Orientação</label>
        <select class="in" name="orientation"><option${sel("Em pé", it.orientation)}>Em pé</option><option${sel("Deitado", it.orientation)}>Deitado</option><option${sel("Deitado ou em pé", it.orientation)}>Deitado ou em pé</option></select></div>
      <div class="field"><label class="lb">Requisitos</label><input class="in" name="requirements" maxlength="200" value="${esc(it.requirements || "")}"></div>
      <div class="field"><label class="lb">Plano</label>
        <select class="in" name="plan"><option value="base"${sel("base", it.plan)}>Base</option><option value="d7"${sel("d7", it.plan)}>Destaque 7 dias</option><option value="d30"${sel("d30", it.plan)}>Destaque 30 dias</option></select></div>
      <div class="field"><label class="lb">Contato do criador <small>(só você vê)</small></label><input class="in" name="contact" maxlength="200" value="${esc(it.contact || "")}"></div>
      <div class="field"><label class="lb">Comprovante/link do Pix <small>(só você vê)</small></label><input class="in" name="pixProof" maxlength="500" value="${esc(it.pixProof || "")}"></div>
      <button class="btn" type="submit" style="width:100%;padding:15px">Salvar alterações</button>
      <button class="btn gray" type="button" id="adm-edit-cancel" style="width:100%;padding:14px;margin-top:10px">Cancelar</button>
    </form></div>`;
}
async function admAction(id, action, extra, okMsg) {
  try {
    await api("/api/admin/item", { method: "POST", body: JSON.stringify(Object.assign({ id, action }, extra || {})) });
    toast(okMsg || "Pronto!");
    await loadAdm();
    return true;
  } catch (e) {
    if (/Pix/.test(e.message) && confirm(e.message + "\n\nVocê já recebeu o Pix? Toque OK para confirmar o Pix e continuar.")) {
      return admAction(id, action, Object.assign({}, extra || {}, { pixConfirmed: true }), okMsg);
    }
    toast(e.message);
    return false;
  }
}
async function loadAdm() {
  adm.data = await api("/api/admin/state");
  renderAdm();
}
function renderAdm() {
  const d = adm.data;
  const pend = d.items.filter((i) => i.status === "pending").length;
  const corr = d.items.filter((i) => i.status === "changes_requested").length;
  const reps = d.reports.filter((r) => r.status === "aberto").length;
  const den = (d.stats && d.stats.denunciasComentarios) || 0;
  const comDen = (d.stats && d.stats.comunidadeDenuncias) || 0;
  let main = "";
  if (adm.analyzing) {
    const it = d.items.find((i) => i.id === adm.analyzing);
    main = it ? admAnalysis(it) : `<div class="empty">Projeto não encontrado.</div>`;
  } else if (adm.editing) {
    const it = d.items.find((i) => i.id === adm.editing);
    main = it ? admEditForm(it) : `<div class="empty">Projeto não encontrado.</div>`;
  } else if (adm.tab === "inicio") {
    main = admDashboard();
  } else if (adm.tab === "estatisticas") {
    main = admStatistics();
  } else if (adm.tab === "reportes") {
    main = d.reports.length ? d.reports.slice().reverse().map((r) => `
      <div class="adm-card"><b>${esc(r.itemName)}</b> <span class="status ${r.status === "aberto" ? "pending" : "approved"}">${r.status}</span>
        <div class="info">${esc(r.reason)}${r.contact ? `<br><span>Contato:</span> ${esc(r.contact)}` : ""}<br><span>Em:</span> ${fmtDate(r.createdAt)}</div>
        <div class="adm-btns"><button class="btn small ${r.status === "aberto" ? "" : "gray"}" data-report="${r.id}" data-st="${r.status === "aberto" ? "resolvido" : "aberto"}">${r.status === "aberto" ? "Marcar resolvido" : "Reabrir"}</button></div>
      </div>`).join("")
      : `<div class="empty">Nenhum reporte. Quando alguém reportar um link quebrado, aparece aqui.</div>`;
  } else if (adm.tab === "comentarios") {
    const reviews = d.reviewsDetail || [];
    const denunciados = reviews.filter((r) => r.reports.length && r.status !== "hidden");
    main = `<div class="adm-card"><b>Moderação de comentários</b>
      <div class="info">Comentários denunciados aparecem primeiro. <b>Ocultar</b> tira o comentário da página e da média (o autor é avisado e pode corrigir o texto para republicar). <b>Remover</b> apaga a avaliação de vez. Só você modera.</div></div>`
      + (denunciados.length ? `<h2 class="sec">Denunciados (${denunciados.length})</h2>` + denunciados.map((r) => admReviewCard(r, true)).join("") : "")
      + (reviews.length ? `<h2 class="sec">Todas as avaliações com conta (${reviews.length})</h2>` + reviews.map((r) => admReviewCard(r, true)).join("")
        : `<div class="empty">Nenhuma avaliação com conta ainda. Quando avaliarem os projetos, os comentários aparecem aqui para moderação.</div>`);
  } else if (adm.tab === "comunidade") {
    const posts = d.communityDetail || [];
    const denunciados = posts.filter((x) => x.reports.length || x.comments.some((c) => c.reports.length));
    const mine = d.items.filter((i) => i.ownerId === "admin" && i.status === "approved" && !i.paused);
    const share = d.items.filter((i) => i.ownerId !== "admin" && i.status === "approved" && !i.paused);
    main = `<div class="adm-card"><b>Publicar na Comunidade como Daniel 💬</b>
      <div class="info">Sua publicação aparece no feed com seu perfil público. Quem te segue é avisado no sino. Só projeto aprovado pode ser vinculado ou compartilhado.</div>
      <div id="adm-community-err" style="margin-top:12px"></div>
      <form id="adm-community-form" style="margin-top:6px">
        <div class="field"><label class="lb">Texto <small>(até 1000 caracteres)</small></label>
          <textarea class="in" name="text" maxlength="1000" placeholder="Novidade para a comunidade do MUNDO APP..."></textarea></div>
        <div class="field"><label class="lb">Imagem <small>(link https — opcional)</small></label>
          <input class="in" name="image" inputmode="url" maxlength="500" placeholder="https://.../imagem.jpg"></div>
        <div class="field"><label class="lb">Projeto <small>(opcional — só aprovado)</small></label>
          <select class="in" name="project">
            <option value="">Sem projeto vinculado</option>
            ${mine.length ? `<optgroup label="Meu projeto aprovado">${mine.map((i) =>
              `<option value="own:${esc(i.id)}">${esc(i.name)}</option>`).join("")}</optgroup>` : ""}
            ${share.length ? `<optgroup label="Compartilhar projeto aprovado">${share.map((i) =>
              `<option value="share:${esc(i.id)}">${esc(i.name)} — de ${esc(i.creator)}</option>`).join("")}</optgroup>` : ""}
          </select></div>
        <button class="btn" type="submit" style="width:100%;padding:14px">Publicar como Daniel</button>
      </form></div>
      <div class="adm-card"><b>Moderação da Comunidade</b>
      <div class="info">Publicações e comentários denunciados aparecem primeiro. <b>Ocultar</b> tira do feed e do link público (o autor é avisado e pode corrigir para republicar). <b>Remover</b> apaga de vez. Só você modera. Estes comentários são da Comunidade — os das avaliações ficam na aba Comentários.</div></div>`
      + (denunciados.length ? `<h2 class="sec">Com denúncias (${denunciados.length})</h2>` + denunciados.map(admCommunityCard).join("") : "")
      + (posts.length ? `<h2 class="sec">Todas as publicações (${posts.length})</h2>` + posts.map(admCommunityCard).join("")
        : `<div class="empty">Nenhuma publicação na Comunidade ainda. Quando publicarem, aparece aqui para moderação.</div>`);
  } else if (adm.tab === "comunicados") {
    const aud = d.announcementAudience || { todos: 0, desenvolvedores: 0, totalUsuarios: 0 };
    const history = d.announcements || [];
    main = `<div class="adm-card"><b>Enviar comunicado 📣</b>
      <div class="info">O comunicado aparece na central de notificações (sino) de quem receber. Quem desligou "Comunicados do Daniel" nas preferências não recebe — a contagem abaixo já considera isso. Só você envia.</div>
      <div id="ann-err" style="margin-top:12px"></div>
      <form id="ann-form" style="margin-top:6px">
        <div class="field"><label class="lb">Enviar para</label>
          <select class="in" name="audience" id="ann-audience">
            <option value="todos">Todos os usuários (${aud.todos} recebem)</option>
            <option value="desenvolvedores">Só desenvolvedores com projeto (${aud.desenvolvedores} recebem)</option>
          </select></div>
        <div class="field"><label class="lb">Título *</label>
          <input class="in" name="title" required maxlength="120" placeholder="Ex.: Novidade no MUNDO APP"></div>
        <div class="field"><label class="lb">Texto *</label>
          <textarea class="in" name="message" required maxlength="1000" placeholder="Escreva o comunicado para os usuários"></textarea></div>
        <div class="field"><label class="lb">Link interno <small>(opcional — ex.: /projeto/nome-do-jogo)</small></label>
          <input class="in" name="link" maxlength="300" placeholder="/projeto/..."></div>
        <button class="btn" type="submit" style="width:100%;padding:15px">Enviar comunicado</button>
      </form></div>
      <h2 class="sec">Comunicados enviados (${history.length})</h2>
      ${history.length ? history.map((a) => `
      <div class="adm-card"><b>${esc(a.title)}</b>
        <span class="status ${a.audience === "desenvolvedores" ? "correction" : "approved"}">${a.audience === "desenvolvedores" ? "Desenvolvedores" : "Todos"}</span>
        <div class="info">${esc(a.message)}<br>
        <span>Enviado em:</span> ${fmtDateTime(a.createdAt)} · <span>Receberam:</span> ${a.recipients} usuário(s)${a.link ? `<br><span>Link:</span> ${esc(a.link)}` : ""}</div>
      </div>`).join("")
      : `<div class="empty">Nenhum comunicado enviado ainda.</div>`}`;
  } else if (adm.tab === "desenvolvedores") {
    const devs = d.developers || [];
    main = (adm.recovery ? `<div class="adm-card"><b>Código de recuperação de ${esc(adm.recovery.name)}</b>
      <div class="info">Passe este código para ${esc(adm.recovery.email)} por um canal seguro. Ele aparece só agora e invalida o código antigo.</div>
      <div class="code-box">${esc(adm.recovery.code)}</div></div>` : "")
      + (devs.length ? devs.map((u) => `
      <div class="adm-card"><b>${esc(u.name)}</b> ${u.blocked ? '<span class="status rejected">Bloqueado</span>' : '<span class="status approved">Ativo</span>'}
        <div class="info"><span>E-mail:</span> ${esc(u.email)}<br>
        <span>Conta criada em:</span> ${fmtDate(u.createdAt)} · <span>Projetos:</span> ${u.projectCount}<br>
        <span>Perfil público:</span> /dev/${esc(u.profileSlug || "")} · <span>Seguidores:</span> ${u.followers || 0}${u.profileHidden ? ' · <b>oculto pela moderação</b>' : ""}</div>
        <div class="adm-btns">
          <a class="btn small ghost" href="/dev/${esc(u.profileSlug || "")}" target="_blank" rel="noopener" style="text-decoration:none">Ver perfil</a>
          <button class="btn small ${u.profileHidden ? "" : "gray"}" data-dev-profile-hide="${esc(u.profileSlug || "")}" data-v="${u.profileHidden ? "show" : "hide"}">${u.profileHidden ? "Reexibir perfil" : "Ocultar perfil"}</button>
          <button class="btn small ghost" data-dev-recovery="${u.id}">Gerar código de recuperação</button>
          <button class="btn small ${u.blocked ? "" : "danger"}" data-dev-block="${u.id}" data-v="${u.blocked ? "unblock" : "block"}">${u.blocked ? "Desbloquear conta" : "Bloquear conta"}</button>
          <button class="btn small danger" data-dev-delete="${u.id}" data-name="${esc(u.name)}" data-count="${u.projectCount}">Excluir conta</button>
        </div>
      </div>`).join("")
      : `<div class="empty">Nenhum desenvolvedor cadastrado ainda. Quando criarem contas, aparecem aqui.</div>`);
  } else if (adm.tab === "ajustes") {
    const s = d.settings;
    const myProf = d.adminProfile || { displayName: "Daniel", slug: "daniel", links: {}, followers: 0 };
    main = `
    <div class="adm-card"><b>Meu perfil público 👤</b>
      <div class="info">Sua página de desenvolvedor no MUNDO APP, com a Raposa Aventureira, a Coroa de Ouro e seus próximos projetos. Quem te seguir é avisado dos seus lançamentos. Compartilhe o link:<br>
      <b style="word-break:break-all">${esc(location.origin)}/dev/daniel</b> · ${myProf.followers || 0} seguidor(es)</div>
      <div class="adm-btns">
        <a class="btn small" href="/dev/daniel" target="_blank" rel="noopener" style="text-decoration:none">Ver meu perfil</a>
        <button class="btn small ghost" id="adm-profile-toggle">${adm.profileFormOpen ? "Fechar edição" : "Editar meu perfil"}</button>
      </div>
      ${adm.profileFormOpen ? profileFormHtml("adm-profile-form", myProf, "adm-profile-err") : ""}
    </div>
    <div class="adm-card"><b>Preços e Pix do destaque</b>
      <form id="settings-form" style="margin-top:14px">
        <div class="field"><label class="lb">Destaque 7 dias (R$) <small>— vazio mostra “valor a combinar”</small></label>
          <input class="in" name="price7" value="${esc(s.price7)}" inputmode="decimal" placeholder="Ex.: 19,90"></div>
        <div class="field"><label class="lb">Destaque 30 dias (R$)</label>
          <input class="in" name="price30" value="${esc(s.price30)}" inputmode="decimal" placeholder="Ex.: 49,90"></div>
        <div class="field"><label class="lb">Sua chave Pix</label>
          <input class="in" name="pixKey" value="${esc(s.pixKey)}" placeholder="Chave que o criador usa para pagar o destaque"></div>
        <div class="field"><label class="lb">Vagas do Radar de Destaque</label>
          <input class="in" name="vagas" type="number" min="1" max="50" value="${s.vagas}"></div>
        <button class="btn" type="submit" style="width:100%;padding:14px">Salvar ajustes</button>
      </form></div>
    <div class="adm-card"><b>Instalar ADM na tela inicial</b>
      <div class="info">Fixe o painel no celular para abrir direto, sem passar pela vitrine. Se o aparelho não oferecer instalação, ele cria um atalho — funciona do mesmo jeito.</div>
      <div class="adm-btns"><button class="btn small" id="install-adm">Instalar painel ADM</button></div>
      <div class="info"><span>Se não abrir a instalação:</span> no Chrome, toque nos <b>três pontinhos</b> → <b>Adicionar à tela inicial</b>.</div></div>
    <div class="adm-card"><b>Backup dos dados</b>
      <div class="info">Envios, contas, avaliações, reportes, ajustes e sua senha ficam salvos no <b>banco permanente</b> do MUNDO APP e não se apagam quando o servidor reinicia. O backup é uma proteção extra: baixe de vez em quando e guarde no celular.</div>
      <div class="adm-btns">
        <a class="btn small" href="/api/admin/backup" download style="text-decoration:none">Baixar backup</a>
        <label class="btn small ghost" style="display:inline-block">Restaurar backup<input type="file" id="restore-file" accept="application/json" class="hidden"></label>
      </div></div>
    <div class="adm-card"><b>Trocar senha do painel</b>
      <form id="pass-form" style="margin-top:14px">
        ${passField("Nova senha", "password", 'autocomplete="new-password" placeholder="Pelo menos 6 caracteres"')}
        ${passField("Repita a nova senha", "password2", 'autocomplete="new-password"')}
        <button class="btn gray" type="submit" style="width:100%;padding:14px">Trocar senha</button>
      </form></div>
    <div class="adm-card"><b>Sair</b>
      <div class="adm-btns"><button class="btn small danger" id="logout">Sair do painel</button></div></div>`;
  } else {
    let list = admFilter(d.items);
    if (adm.search) {
      const q = adm.search.toLowerCase();
      list = list.filter((i) => (i.name + " " + i.creator + " " + i.category + " " + (i.ownerName || "") + " " + (i.ownerEmail || "")).toLowerCase().includes(q));
    }
    main = `<div class="search" style="margin:0 0 16px">${ICONS.search}<input id="adm-q" type="search" placeholder="Buscar projeto, criador, categoria ou desenvolvedor" value="${esc(adm.search)}" autocomplete="off"></div>`
      + (list.length ? list.map(admCard).join("")
        : `<div class="empty">${adm.search ? "Nenhum projeto encontrado para essa busca." : "Nada nesta lista ainda."}</div>`);
  }

  $("#app").innerHTML = `
  <div class="adm-head"><div class="wrap">
    <div style="display:flex;align-items:center;gap:12px">
      <div style="flex:1;min-width:0">
        <h1>ADM MUNDO APP</h1>
        <p>Controle total · só você acessa · Radar: ${d.radar.livres} de ${d.radar.vagas} vagas livres</p>
      </div>
      <button class="btn small" id="install-adm-head" style="background:var(--yellow);color:#4a3200;flex:none">Instalar painel ADM</button>
    </div>
  </div></div>
  <div class="tabs">${ADM_TABS.map(([k, label]) =>
    `<button data-tab="${k}" class="${adm.tab === k ? "on" : ""}">${label}${k === "pendente" && pend ? `<span class="n">${pend}</span>` : ""}${k === "correcao" && corr ? `<span class="n">${corr}</span>` : ""}${k === "reportes" && reps ? `<span class="n">${reps}</span>` : ""}${k === "comentarios" && den ? `<span class="n">${den}</span>` : ""}${k === "comunidade" && comDen ? `<span class="n">${comDen}</span>` : ""}</button>`).join("")}</div>
  <main><section><div class="wrap">${main}</div></section></main>`;

  document.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { adm.tab = b.dataset.tab; adm.editing = null; adm.analyzing = null; renderAdm(); if (adm.tab === "estatisticas") loadAdmStats(); });
  document.querySelectorAll("[data-goto]").forEach((b) => b.onclick = () => { adm.tab = b.dataset.goto; adm.editing = null; adm.analyzing = null; window.scrollTo(0, 0); renderAdm(); if (adm.tab === "estatisticas") loadAdmStats(); });
  document.querySelectorAll("[data-stats-period]").forEach((b) => b.onclick = () => { adm.statsPeriod = b.dataset.statsPeriod; adm.statsBucket = null; loadAdmStats(); renderAdm(); });
  document.querySelectorAll("[data-stats-granularity]").forEach((b) => b.onclick = () => { adm.statsGranularity = b.dataset.statsGranularity; adm.statsBucket = null; loadAdmStats(); renderAdm(); });
  document.querySelectorAll("[data-stats-bucket]").forEach((b) => b.onclick = () => { adm.statsBucket = adm.statsBucket === b.dataset.statsBucket ? null : b.dataset.statsBucket; renderAdm(); });
  const statsRefresh = $("#stats-refresh");
  if (statsRefresh) statsRefresh.onclick = () => loadAdmStats();
  document.querySelectorAll("[data-analyze]").forEach((b) => b.onclick = () => { adm.analyzing = b.dataset.analyze; adm.editing = null; window.scrollTo(0, 0); renderAdm(); });
  const analysisBack = $("#analysis-back");
  if (analysisBack) analysisBack.onclick = () => { adm.analyzing = null; renderAdm(); };
  document.querySelectorAll("[data-decision]").forEach((b) => b.onclick = async () => {
    const action = b.dataset.decision, id = b.dataset.id;
    const reason = ($("#decision-reason") ? $("#decision-reason").value : "").trim();
    if ((action === "reject" || action === "requestChanges") && reason.length < 3) {
      $("#decision-err").innerHTML = `<div class="err">${action === "reject"
        ? "Escreva o motivo da recusa antes de recusar. O desenvolvedor precisa saber o que corrigir."
        : "Escreva o que precisa ser alterado antes de solicitar alterações. O desenvolvedor precisa saber o que corrigir."}</div>`;
      $("#decision-reason").focus();
      return;
    }
    const it = adm.data.items.find((i) => i.id === id);
    const name = it ? it.name : "este projeto";
    const ask = action === "approve" ? `Aprovar "${name}" e publicar na vitrine agora?`
      : action === "requestChanges" ? `Solicitar alterações em "${name}"? Ele fica fora da vitrine e o desenvolvedor recebe o motivo para corrigir e reenviar.`
      : `Recusar "${name}"? Ele fica fora da vitrine e o desenvolvedor recebe o motivo para corrigir e reenviar.`;
    if (!confirm(ask)) return;
    const okMsg = action === "approve" ? "Aprovado e publicado na vitrine! 🎉"
      : action === "requestChanges" ? "Alterações solicitadas. O desenvolvedor foi notificado com o motivo."
      : "Projeto recusado. O desenvolvedor foi notificado com o motivo.";
    await admAction(id, action, { reason }, okMsg);
  });
  const installHead = $("#install-adm-head"), installTop = $("#install-adm-top");
  const doInstall = () => tryInstall("No Chrome: três pontinhos → Adicionar à tela inicial. O painel instala separado, direto neste endereço.");
  if (installHead) installHead.onclick = doInstall;
  if (installTop) installTop.onclick = doInstall;
  const admQ = $("#adm-q");
  if (admQ) admQ.addEventListener("input", () => {
    adm.search = admQ.value;
    const pos = admQ.selectionStart;
    renderAdm();
    const nq = $("#adm-q"); if (nq) { nq.focus(); nq.setSelectionRange(pos, pos); }
  });
  document.querySelectorAll("[data-edit-adm]").forEach((b) => b.onclick = () => { adm.editing = b.dataset.editAdm; adm.analyzing = null; window.scrollTo(0, 0); renderAdm(); });
  const editCancel = $("#adm-edit-cancel");
  if (editCancel) editCancel.onclick = () => { adm.editing = null; renderAdm(); };
  const editForm = $("#adm-edit-form");
  if (editForm) editForm.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(editForm);
    const payload = {
      id: editForm.dataset.id, action: "edit",
      type: fd.get("type"), name: fd.get("name"), creator: fd.get("creator"), category: fd.get("category"),
      desc: fd.get("desc"), cover: fd.get("cover"), version: fd.get("version"), video: fd.get("video"),
      gallery: String(fd.get("gallery") || "").split(/\n+/).map((x) => x.trim()).filter(Boolean),
      priceType: fd.get("priceType"), price: fd.get("price"), link: fd.get("link"), linkType: fd.get("linkType"),
      orientation: fd.get("orientation"), requirements: fd.get("requirements"), plan: fd.get("plan"),
      contact: fd.get("contact"), pixProof: fd.get("pixProof"),
    };
    try {
      await api("/api/admin/item", { method: "POST", body: JSON.stringify(payload) });
      adm.analyzing = adm.editing;
      adm.editing = null;
      toast("Projeto atualizado!");
      await loadAdm();
    } catch (err) {
      $("#adm-edit-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
      window.scrollTo(0, 0);
    }
  };
  document.querySelectorAll("[data-ratings]").forEach((b) => b.onclick = () => {
    adm.ratingsFor = adm.ratingsFor === b.dataset.ratings ? null : b.dataset.ratings;
    renderAdm();
  });
  document.querySelectorAll("[data-del-rating]").forEach((b) => b.onclick = async () => {
    if (!confirm("Apagar esta avaliação?")) return;
    try {
      await api("/api/admin/item", { method: "POST", body: JSON.stringify({ id: b.dataset.delRating, action: "deleteRating", device: b.dataset.device }) });
      toast("Avaliação apagada.");
      await loadAdm();
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll("[data-clear-ratings]").forEach((b) => b.onclick = async () => {
    if (!confirm("Apagar TODAS as avaliações deste projeto?")) return;
    try {
      await api("/api/admin/item", { method: "POST", body: JSON.stringify({ id: b.dataset.clearRatings, action: "clearRatings" }) });
      toast("Avaliações apagadas.");
      await loadAdm();
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll("[data-review-mod]").forEach((b) => b.onclick = async () => {
    const action = b.dataset.reviewMod;
    const ask = action === "hide" ? "Ocultar este comentário? Ele sai da página e da média, e o autor é avisado para corrigir o texto."
      : action === "show" ? "Reexibir este comentário na página do projeto?"
      : action === "dismissReports" ? "Descartar as denúncias deste comentário? Ele continua visível."
      : "Remover esta avaliação definitivamente? Não tem volta.";
    if (!confirm(ask)) return;
    try {
      await api("/api/admin/review", { method: "POST", body: JSON.stringify({ reviewId: b.dataset.reviewId, action }) });
      toast(action === "hide" ? "Comentário ocultado." : action === "show" ? "Comentário reexibido."
        : action === "dismissReports" ? "Denúncias descartadas." : "Avaliação removida.");
      await loadAdm();
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll("[data-dev-delete]").forEach((b) => b.onclick = async () => {
    const name = b.dataset.name, count = Number(b.dataset.count || 0);
    if (!confirm(`Excluir a conta de ${name}? A pessoa perde o acesso e não consegue mais entrar.`)) return;
    let mode = "keepProjects";
    if (count > 0) {
      mode = confirm(`${name} tem ${count} projeto(s).\n\nOK = excluir também os projetos dele.\nCancelar = manter os projetos (passam para você, Daniel).`)
        ? "deleteProjects" : "keepProjects";
    }
    try {
      const r = await api("/api/admin/developer", { method: "POST", body: JSON.stringify({ id: b.dataset.devDelete, action: "delete", mode }) });
      toast(r.mode === "deleteProjects" ? "Conta e projetos excluídos." : "Conta excluída. Os projetos ficaram com você.");
      await loadAdm();
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll("[data-act]").forEach((b) => b.onclick = () => {
    const { act, id } = b.dataset;
    if (act === "delete" && !confirm("Excluir este item do MUNDO APP?")) return;
    if (act === "reject" && !confirm("Rejeitar este envio? Ele não aparece na vitrine.")) return;
    if (act === "tested") return admAction(id, act, { value: b.dataset.v === "1" });
    if (act === "price") {
      const it = adm.data.items.find((i) => i.id === id);
      const v = prompt("Preço do item (deixe vazio para Grátis). Ex.: 9,90", it.priceType === "pago" ? it.price : "");
      if (v === null) return;
      return admAction(id, act, v.trim() ? { priceType: "pago", price: v.trim() } : { priceType: "gratis", price: "" });
    }
    admAction(id, act);
  });
  document.querySelectorAll("[data-dev-recovery]").forEach((b) => b.onclick = async () => {
    if (!confirm("Gerar um código de recuperação novo? O código antigo desse desenvolvedor deixa de valer.")) return;
    try {
      const r = await api("/api/admin/developer", { method: "POST", body: JSON.stringify({ id: b.dataset.devRecovery, action: "recovery" }) });
      adm.recovery = { name: r.name, email: r.email, code: r.recoveryCode };
      renderAdm(); window.scrollTo(0, 0);
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll("[data-dev-block]").forEach((b) => b.onclick = async () => {
    const block = b.dataset.v === "block";
    if (!confirm(block ? "Bloquear esta conta? O desenvolvedor não consegue mais entrar nem gerenciar projetos." : "Desbloquear esta conta?")) return;
    try {
      await api("/api/admin/developer", { method: "POST", body: JSON.stringify({ id: b.dataset.devBlock, action: b.dataset.v }) });
      toast(block ? "Conta bloqueada." : "Conta desbloqueada.");
      await loadAdm();
    } catch (e) { toast(e.message); }
  });
  document.querySelectorAll("[data-report]").forEach((b) => b.onclick = async () => {
    try {
      await api("/api/admin/report", { method: "POST", body: JSON.stringify({ id: b.dataset.report, status: b.dataset.st }) });
      await loadAdm();
    } catch (e) { toast(e.message); }
  });

  const admComForm = $("#adm-community-form");
  if (admComForm) admComForm.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api("/api/community", { method: "POST",
        body: JSON.stringify({ asAdmin: true, ...communityProjectPayload(admComForm) }) });
      toast("Publicado na Comunidade como Daniel! 💬");
      await loadAdm();
    } catch (err) {
      $("#adm-community-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
      window.scrollTo(0, 0);
    }
  };
  document.querySelectorAll("[data-com-mod]").forEach((b) => b.onclick = async () => {
    const action = b.dataset.comMod;
    const isComment = !!b.dataset.comment;
    const what = isComment ? "este comentário" : "esta publicação";
    const ask = action === "hide" ? `Ocultar ${what}? Sai do feed e do link público, e o autor é avisado para corrigir.`
      : action === "show" ? `Reexibir ${what} na Comunidade?`
      : action === "dismissReports" ? `Descartar as denúncias de ${what}? Continua visível.`
      : `Remover ${what} definitivamente? Não tem volta.`;
    if (!confirm(ask)) return;
    try {
      await api("/api/admin/community", { method: "POST", body: JSON.stringify({
        postId: b.dataset.post, commentId: b.dataset.comment || undefined, action }) });
      toast(action === "hide" ? "Ocultado." : action === "show" ? "Reexibido."
        : action === "dismissReports" ? "Denúncias descartadas." : "Removido.");
      await loadAdm();
    } catch (e) { toast(e.message); }
  });
  const annForm = $("#ann-form");
  if (annForm) annForm.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(annForm);
    const audience = fd.get("audience") === "desenvolvedores" ? "desenvolvedores" : "todos";
    const aud = (adm.data && adm.data.announcementAudience) || {};
    const count = audience === "desenvolvedores" ? (aud.desenvolvedores || 0) : (aud.todos || 0);
    const who = audience === "desenvolvedores" ? "desenvolvedores com projeto" : "usuários";
    if (!confirm(`Enviar este comunicado para ${count} ${who}?\n\n"${fd.get("title")}"\n\nEle aparece na central de notificações de cada um.`)) return;
    try {
      const r = await api("/api/admin/announcement", { method: "POST", body: JSON.stringify({
        title: fd.get("title"), message: fd.get("message"), link: fd.get("link"), audience }) });
      toast(`Comunicado enviado para ${r.sent} usuário(s)! 📣`);
      await loadAdm();
    } catch (err) {
      $("#ann-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
      window.scrollTo(0, 0);
    }
  };
  const admProfileToggle = $("#adm-profile-toggle");
  if (admProfileToggle) admProfileToggle.onclick = () => { adm.profileFormOpen = !adm.profileFormOpen; renderAdm(); };
  const admProfileForm = $("#adm-profile-form");
  if (admProfileForm) {
    bindProfilePreview(admProfileForm);
    admProfileForm.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const r = await api("/api/admin/profile", { method: "POST",
          body: JSON.stringify({ slug: "daniel", ...profilePayloadFromForm(admProfileForm) }) });
        adm.data.adminProfile = r.profile;
        adm.profileFormOpen = false;
        toast("Seu perfil público foi salvo! 👤");
        renderAdm();
      } catch (err) {
        $("#adm-profile-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
      }
    };
  }
  document.querySelectorAll("[data-dev-profile-hide]").forEach((b) => b.onclick = async () => {
    const hide = b.dataset.v === "hide";
    if (!confirm(hide
      ? "Ocultar o perfil público deste desenvolvedor? A página /dev dele deixa de abrir para visitantes (os projetos continuam na vitrine)."
      : "Reexibir o perfil público deste desenvolvedor?")) return;
    try {
      await api("/api/admin/profile", { method: "POST",
        body: JSON.stringify({ slug: b.dataset.devProfileHide, hidden: hide }) });
      toast(hide ? "Perfil ocultado." : "Perfil reexibido.");
      await loadAdm();
    } catch (e) { toast(e.message); }
  });
  const sf = $("#settings-form");
  if (sf) sf.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(sf);
    try {
      await api("/api/admin/settings", { method: "POST", body: JSON.stringify({
        price7: fd.get("price7"), price30: fd.get("price30"), pixKey: fd.get("pixKey"), vagas: fd.get("vagas"),
      }) });
      toast("Ajustes salvos!");
      await loadAdm();
    } catch (err) { toast(err.message); }
  };
  const pf = $("#pass-form");
  if (pf) pf.onsubmit = async (e) => {
    e.preventDefault();
    const pfd = new FormData(pf);
    if (pfd.get("password") !== pfd.get("password2")) { toast("As senhas não são iguais. Confira com o olhinho."); return; }
    try {
      await api("/api/admin/password", { method: "POST", body: JSON.stringify({ password: pfd.get("password") }) });
      toast("Senha trocada!");
      pf.reset();
    } catch (err) { toast(err.message); }
  };
  const ia = $("#install-adm");
  if (ia) ia.onclick = () => tryInstall("No Chrome: três pontinhos → Adicionar à tela inicial.");
  const rf = $("#restore-file");
  if (rf) rf.onchange = async () => {
    const file = rf.files[0];
    if (!file) return;
    if (!confirm("Restaurar este backup? Os dados atuais do painel serão substituídos pelos do arquivo.")) return;
    try {
      const parsed = JSON.parse(await file.text());
      await api("/api/admin/restore", { method: "POST", body: JSON.stringify(parsed) });
      toast("Backup restaurado!");
      await loadAdm();
    } catch (e) { toast("Não consegui restaurar: arquivo inválido."); }
  };
  const lo = $("#logout");
  if (lo) lo.onclick = async () => {
    await api("/api/admin/logout", { method: "POST", body: "{}" }).catch(() => {});
    location.href = "/adm";
  };
}

function renderLock(status) {
  const setup = !status.hasPassword;
  $("#app").innerHTML = `<div class="lock">
    <img class="logo" src="/logo-mundo-app.png?v=4" alt="MUNDO APP">
    <h1>ADM MUNDO APP</h1>
    <p class="sub">${setup
      ? "Primeiro acesso: crie a senha do seu painel. Ela fica guardada só aqui dentro, nunca no chat."
      : "Entre com seu e-mail e a senha do painel para controlar o MUNDO APP."}</p>
    <div id="lock-err"></div>
    <form id="lock-form">
      <div class="field"><label class="lb">E-mail</label>
        <input class="in" name="email" type="email" autocomplete="username" placeholder="Seu e-mail" required></div>
      ${passField(setup ? "Crie sua senha" : "Senha", "password", `autocomplete="${setup ? "new-password" : "current-password"}" required placeholder="${setup ? "Pelo menos 6 caracteres" : "Sua senha do painel"}"`)}
      ${setup ? passField("Repita a senha", "password2", 'autocomplete="new-password" required') : ""}
      <p class="sub" style="margin:-6px 0 16px;font-size:13.5px">Toque no olhinho para ver a senha e conferir se está certa. Só você, Daniel, tem acesso a este painel.</p>
      <button class="btn" type="submit" style="width:100%;padding:16px;font-size:16.5px">${setup ? "Criar senha e entrar" : "Entrar no painel"}</button>
    </form>
    <p class="sub" style="margin-top:22px;font-size:13.5px">MUNDO APP · criado por Daniel</p>
  </div>`;
  $("#lock-form").onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (setup && fd.get("password") !== fd.get("password2")) {
      $("#lock-err").innerHTML = `<div class="err">As senhas não são iguais. Confira e tente de novo.</div>`;
      return;
    }
    try {
      await api(setup ? "/api/admin/setup" : "/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ email: fd.get("email"), password: fd.get("password") }),
      });
      toast(setup ? "Senha criada! Bem-vindo ao seu painel." : "Bem-vindo de volta!");
      await loadAdm();
    } catch (err) {
      $("#lock-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
    }
  };
}

async function bootAdm() {
  document.body.style.paddingBottom = "30px";
  $("#app").innerHTML = `<div class="wrap" style="padding-top:60px;text-align:center;color:var(--mut)">Abrindo o painel...</div>`;
  try {
    const status = await api("/api/admin/status");
    if (status.logged) await loadAdm();
    else renderLock(status);
  } catch (e) {
    $("#app").innerHTML = `<div class="wrap" style="padding-top:60px"><div class="err">Não consegui abrir o painel agora. Confira sua internet e <a href="/adm">toque para tentar de novo</a>.</div></div>`;
  }
}

if (IS_ADM) bootAdm(); else bootPortal();
