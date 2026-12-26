// MUNDO APP — criado por Daniel.
"use strict";
const $ = (s, el) => (el || document).querySelector(s);
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const params = new URLSearchParams(location.search);
const IS_ADM = location.pathname === "/adm/" || location.pathname === "/adm" || params.get("adm") === "1";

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

// Instalação (prompt real quando o navegador oferece). O convite é
// capturado desde o topo do index.html para o botão nunca ficar mudo.
let installPrompt = window.__installPrompt || null;
let appInstalled = false;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault(); installPrompt = e;
  if (typeof state !== "undefined" && state.data && !IS_ADM) rerenderKeepScroll();
  updateAdmInstallUi();
});
window.addEventListener("mundo-install-ready", () => {
  installPrompt = window.__installPrompt || installPrompt;
  updateAdmInstallUi();
});
window.addEventListener("appinstalled", () => {
  appInstalled = true; installPrompt = null;
  toast(IS_ADM
    ? "Painel ADM instalado! 🎉 Abra pelo ícone ADM Mundo na tela inicial."
    : "MUNDO APP instalado! 🎉 Abra pelo ícone na tela inicial.");
  if (typeof state !== "undefined" && state.data && !IS_ADM) rerenderKeepScroll();
  updateAdmInstallUi();
});
function isStandalone() {
  return appInstalled ||
    (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
    window.navigator.standalone === true;
}
function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent || "") ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
async function tryInstall(fallbackMsg) {
  if (installPrompt) {
    installPrompt.prompt();
    const choice = await installPrompt.userChoice.catch(() => null);
    if (choice && choice.outcome === "accepted") { installPrompt = null; return true; }
    return false;
  }
  if (fallbackMsg) toast(fallbackMsg);
  return false;
}
// ---- Instalação separada do painel ADM ----
// O app principal instalado ocupa o escopo raiz de mundo-app.onrender.com,
// então o Chrome não oferece instalar o ADM no mesmo endereço. A instalação
// do painel acontece no segundo endereço (mesmo servidor, mesmo banco,
// mesmos dados em tempo real) — lá o ADM é um aplicativo próprio, com
// ícone e escopo /adm/ separados, sem desinstalar nada.
const ADM_INSTALL_HOST = "portal-de-jogos-e-apps.onrender.com";
const ON_ADM_INSTALL_HOST = location.hostname === ADM_INSTALL_HOST ||
  location.hostname === "localhost" || location.hostname === "127.0.0.1";
function admInstallStatusText() {
  if (IS_ADM && isStandalone()) return "Painel ADM já instalado neste aparelho ✓";
  if (!ON_ADM_INSTALL_HOST)
    return "Toque para abrir a instalação separada do painel (mesmos dados do app).";
  if (installPrompt) return "Pronto: toque no botão e confirme a instalação.";
  return "Preparando a instalação… se o botão não abrir, use os três pontinhos do Chrome → Instalar aplicativo (ou Adicionar à tela inicial) nesta página.";
}
function updateAdmInstallUi() {
  const el = document.getElementById("adm-install-status");
  if (el) el.textContent = admInstallStatusText();
  document.querySelectorAll("[data-install-adm]").forEach((b) => {
    b.textContent = (IS_ADM && isStandalone())
      ? "Painel ADM instalado ✓" : "Instalar painel ADM";
  });
}
async function installAdm() {
  if (IS_ADM && isStandalone()) {
    toast("O painel ADM já está instalado neste aparelho ✓");
    return;
  }
  if (!ON_ADM_INSTALL_HOST) {
    toast("Abrindo a instalação separada do painel…");
    location.href = "https://" + ADM_INSTALL_HOST + "/adm/?instalar=1";
    return;
  }
  if (installPrompt) {
    const ok = await tryInstall("");
    if (!ok) toast("Instalação não confirmada. Toque de novo quando quiser.");
    updateAdmInstallUi();
    return;
  }
  // Sem convite ainda: garante o SW do painel e mostra o caminho manual real.
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.register("/adm/sw.js", { scope: "/adm/" }).catch(() => {});
  toast("Preparando… se não abrir: três pontinhos do Chrome → Instalar aplicativo.");
  updateAdmInstallUi();
  setTimeout(updateAdmInstallUi, 4000);
}
function admInstallBannerHtml() {
  if (params.get("instalar") !== "1") return "";
  return `<div class="adm-card" style="background:linear-gradient(135deg,#084aab,#1293e8);color:#fff;border:0;text-align:left">
    <b style="font-size:17px">Instalar o painel ADM separado 📲</b>
    <div class="info" style="color:#dbeafe">Ele vira um aplicativo próprio na tela inicial, com ícone ADM Mundo — sem desinstalar o MUNDO APP e com os mesmos dados: o que o criador fizer no app aparece aqui no painel.</div>
    <div class="adm-btns"><button class="btn small" data-install-adm style="background:var(--yellow);color:#4a3200;font-size:15px;padding:12px 18px">Instalar painel ADM</button></div>
    <div class="info" id="adm-install-status" style="color:#bfdbfe;font-size:13px">${admInstallStatusText()}</div>
  </div>`;
}
function bindAdmInstallButtons(root) {
  (root || document).querySelectorAll("[data-install-adm]").forEach((b) => {
    b.onclick = installAdm;
  });
  updateAdmInstallUi();
}
let swRegistration = null;
if ("serviceWorker" in navigator) {
  // Painel e app têm service workers e escopos próprios: um não cobre o outro.
  const swUrl = IS_ADM ? "/adm/sw.js" : "/sw.js";
  const swScope = IS_ADM ? "/adm/" : "/";
  navigator.serviceWorker.register(swUrl, { scope: swScope })
    .then((reg) => { swRegistration = reg; })
    .catch(() => {});
}
// Modo escuro suave salvo no aparelho (aplicado cedo no index.html).
function isDark() { return document.documentElement.getAttribute("data-theme") === "dark"; }
function setDark(on) {
  if (on) document.documentElement.setAttribute("data-theme", "dark");
  else document.documentElement.removeAttribute("data-theme");
  try { localStorage.setItem("mundo_theme", on ? "dark" : "light"); } catch (e) {}
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", on ? "#23272f" : "#0b5ed7");
}
// Push: só PWA instalado + permissão. Visitante recebe novidades públicas;
// criador logado, só avisos dos próprios projetos (separação no servidor).
function pushSupported() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
function urlBase64ToUint8Array(base64) {
  const padding = "=".repeat((4 - base64.length % 4) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}
async function currentPushSubscription() {
  if (!pushSupported()) return null;
  const reg = swRegistration || await navigator.serviceWorker.ready.catch(() => null);
  if (!reg) return null;
  swRegistration = reg;
  return reg.pushManager.getSubscription().catch(() => null);
}
async function syncPushSubscription() {
  // Revincula a assinatura existente à sessão atual (login/logout/troca).
  const sub = await currentPushSubscription();
  if (!sub) return null;
  const r = await api("/api/push/subscribe", { method: "POST",
    body: JSON.stringify({ subscription: sub.toJSON(), standalone: isStandalone() }) });
  return r.audience;
}
async function enablePush() {
  if (!isStandalone()) throw new Error("Instale o MUNDO APP na tela inicial primeiro: as notificações são só para o app instalado.");
  if (!pushSupported()) throw new Error("Este navegador não suporta notificações do MUNDO APP.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted")
    throw new Error("Permissão negada. Para liberar depois: ajustes do celular → notificações do MUNDO APP.");
  const cfg = await api("/api/push/config");
  if (!cfg.publicKey) throw new Error("Notificações ainda não estão prontas no servidor. Tente de novo mais tarde.");
  const reg = swRegistration || await navigator.serviceWorker.ready;
  swRegistration = reg;
  let sub = await reg.pushManager.getSubscription().catch(() => null);
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(cfg.publicKey),
    });
  }
  const r = await api("/api/push/subscribe", { method: "POST",
    body: JSON.stringify({ subscription: sub.toJSON(), standalone: true }) });
  return r.audience;
}
async function disablePush() {
  const sub = await currentPushSubscription();
  if (sub) {
    await api("/api/push/unsubscribe", { method: "POST",
      body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
}

const ICONS = {
  grid: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  compass: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16 8 13 13 8 16 11 11" fill="currentColor" stroke="none"/></svg>',
  plus: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>',
  search: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  pad: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9h4M8 7v4M15 10h.01M18 13h.01M7.5 5h9a5 5 0 0 1 4.9 6.2l-.7 3.4a3 3 0 0 1-5.3 1.6L14 14.5H10l-1.4 1.7a3 3 0 0 1-5.3-1.6l-.7-3.4A5 5 0 0 1 7.5 5z"/></svg>',
  phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18.5h2"/></svg>',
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
// Tela do criador (visual SaaS): campos com ícone discreto padronizado.
const AUTH_ICONS = {
  user: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>',
  mail: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>',
  lock: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  key: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.3-8.3M17 6l2.5 2.5M14 9l2 2"/></svg>',
};
function authField(label, icon, inputHtml) {
  return `<div class="field auth-field"><label class="lb">${label}</label>
    <div class="auth-input"><span class="auth-ic" aria-hidden="true">${AUTH_ICONS[icon]}</span>${inputHtml}</div></div>`;
}
function authPassField(label, name, attrs, icon) {
  return `<div class="field auth-field"><label class="lb">${label}</label>
    <div class="auth-input pass-wrap"><span class="auth-ic" aria-hidden="true">${AUTH_ICONS[icon || "lock"]}</span><input class="in" name="${name}" type="password" ${attrs || ""}>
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
  // Jogo é sempre "Jogar agora" (26/12): sem baixar/instalar.
  if (it.type !== "app") return "Jogar";
  return it.linkType === "apk" ? "Baixar" : "Abrir";
}
function priceLabel(it) {
  if (it.priceType !== "pago") return "Grátis";
  const p = String(it.price || "").trim();
  return /^r\$/i.test(p) ? p : "R$ " + p;
}
function badges(it) {
  // Selos compactos: no máximo 2 linhas limpas no celular (320px).
  const b = [];
  b.push(`<span class="badge">${it.type === "app" ? "App" : "Jogo"} · ${esc(it.linkType)}</span>`);
  b.push(it.priceType === "pago"
    ? `<span class="badge paid">${esc(it.price)}</span>`
    : `<span class="badge free">Grátis</span>`);
  if (it.sponsored && it.featuredActive) b.push(`<span class="badge paid">Patrocinado</span>`);
  else if (it.featuredActive) b.push(`<span class="badge">Destaque</span>`);
  else if (it.isNew) b.push(`<span class="badge free">Novo</span>`);
  if (it.tested) b.push(`<span class="badge tested">Testado ✓</span>`);
  return `<div class="badges">${b.join("")}</div>`;
}
function ratingText(it) {
  if (!it.rating || !it.rating.count) return "Sem avaliações";
  return `${String(it.rating.avg).replace(".", ",")} ★ (${it.rating.count})`;
}
function openExternal(it) {
  const ok = confirm(`Você vai sair do MUNDO APP para abrir "${it.name}" em outro endereço. Continuar?`);
  if (ok) window.open(it.link, "_blank", "noopener");
  return ok;
}
// Baixável/instalável (26/12/2026): botão Baixar/Instalar só na ficha de
// APP, nunca na Vitrine/listas e nunca em jogo (jogo só Jogar agora +
// Compartilhar), e só quando o criador marcou Sim com link configurado.
function hasDownload(it) {
  return !!(it && it.type === "app" && it.downloadable && /^https:\/\/[^\s]+\.[^\s]+/i.test(it.downloadLink || ""));
}
function openDownload(it) {
  const ok = confirm(`Você vai sair do MUNDO APP para baixar "${it.name}" em outro endereço. Continuar?`);
  if (ok) window.open(it.downloadLink, "_blank", "noopener");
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
const state = { devProfile: null, devProfileSlug: null, devUnavailable: false, myProfile: null, profileFormOpen: false, discoverId: null, discoverSeen: [], view: "vitrine", filter: "tudo", category: "Em alta", search: "", data: null, detail: null, detailUnavailable: false, lightbox: null, savedScroll: 0, user: null, authMode: "login", myProjects: [], dashboard: null, notifications: [], unread: 0, notifOpen: false, notifPrefs: null, notifPrefsOpen: false, historyFor: null, editing: null, recoveryCode: null, submittedClaim: null, pendingClaimCode: "", trackResult: null, trackError: "", trackCode: "", reviews: null, reviewsFor: null, reviewStars: 0, reportFor: null, creatorTab: "projetos", profileImages: {}, performance: null, featuredFor: null, boostPlan: "d7", boostProjectId: null, replyFor: null,
  menuOpen: false, modal: null, appReviews: null, appReviewStars: 0, pushOn: null, formImages: null, proofImages: {}, creatorTabsScroll: 0, mediaIndex: 0, creatorFormOpen: false };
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
  document.title = "MUNDO APP — Descubra. Jogue. Explore.";
  if (push !== false && location.pathname !== "/") history.pushState({}, "", "/");
  renderPortal();
  window.scrollTo(0, state.savedScroll || 0);
}

// ---------- Upload de imagens da galeria do celular ----------
// Tocar abre a galeria do aparelho, a foto é otimizada aqui mesmo
// (redimensiona/comprime) e só então sobe. Prévia imediata, trocar/remover.
// Nenhum campo de URL de imagem no cadastro: só o link do jogo/app é URL.
const imgEntry = (url) => url ? { url, preview: url } : null;
function ensureFormImages(it) {
  const key = it ? it.id : "novo";
  if (!state.formImages || state.formImages.key !== key) {
    state.formImages = {
      key,
      cover: imgEntry(it && it.cover),
      icon: imgEntry(it && it.icon),
      gallery: ((it && it.gallery) || []).filter(Boolean).slice(0, 5).map(imgEntry),
      video: it && it.videoUpload ? { url: it.videoUpload, preview: it.videoUpload }
        : it && it.video ? { url: "", legacy: it.video, preview: "" } : null,
    };
  }
  return state.formImages;
}
function uploadStore(scope) {
  if (scope === "form") return state.formImages;
  if (scope === "adm") return adm.images;
  if (scope === "profile" || scope === "admprofile") {
    if (!state.profileImages[scope]) state.profileImages[scope] = { avatar: null, banner: null };
    return state.profileImages[scope];
  }
  if (scope && scope.startsWith("proof:")) {
    const id = scope.slice(6);
    if (!state.proofImages[id]) state.proofImages[id] = { proof: null };
    return state.proofImages[id];
  }
  return null;
}
const UPLOAD_LABELS = {
  cover: ["Capa do projeto *", "Da galeria do celular, em qualquer formato: o sistema padroniza o enquadramento automaticamente, sem distorcer. Evite textos colados nas bordas da imagem para o nome não ficar apertado. A prévia abaixo é exatamente como ela fica nos cards e na ficha."],
  icon: ["Ícone quadrado (1:1)", "Opcional — miniatura ao lado do título. Sem ele, a miniatura usa a capa."],
  gallery: ["Galeria de imagens (opcional)", "Até 5 fotos extras da galeria para a ficha. Sem fotos extras, o envio funciona igual."],
  proof: ["Anexar comprovante (imagem ou PDF)", "Só a administração vê."],
  video: ["Vídeo curto de apresentação", "Opcional — MP4, WEBM ou MOV da galeria, até 60 segundos e 25 MB. Sem depender de YouTube."],
  avatar: ["Foto do perfil (avatar)", "Opcional — da galeria do celular, recortada em círculo. Sem foto, aparece a inicial do nome."],
  banner: ["Capa do perfil", "Opcional — imagem deitada da galeria. Sem capa, fica o degradê azul e amarelo do MUNDO APP."],
};
function uploadWidgetHtml(scope, field) {
  const store = uploadStore(scope);
  const [label, help] = UPLOAD_LABELS[field];
  const head = `<label class="lb">${label} <small>${help}</small></label>`;
  if (field === "video") {
    const e = store ? store.video : null;
    return `<div class="field upload-field" data-upload-widget="${scope}:video">${head}
      ${e && e.legacy ? `<div class="note" style="margin-bottom:10px">Vídeo atual por link: <b style="word-break:break-all">${esc(e.legacy)}</b><br>Ele continua na ficha. Para trocar, envie um vídeo da galeria; para tirar, toque em Remover.</div>
        <div class="upload-actions">
          <button type="button" class="btn small ghost" data-upload-pick>Enviar vídeo da galeria</button>
          <button type="button" class="btn small gray" data-upload-remove>Remover</button>
        </div>`
      : e ? `<div class="upload-preview is-video">
          <video src="${esc(e.preview)}"${store && store.cover ? ` poster="${esc(store.cover.preview)}"` : ""} controls preload="metadata" playsinline></video>
          ${e.busy ? `<span class="upload-busy">Enviando vídeo…</span>` : ""}
        </div>
        <div class="upload-actions">
          <button type="button" class="btn small ghost" data-upload-pick>Trocar vídeo</button>
          <button type="button" class="btn small gray" data-upload-remove>Remover</button>
        </div>`
      : `<button type="button" class="upload-drop" data-upload-pick>
          <span class="upload-drop-ic" aria-hidden="true">🎬</span>
          <b>Escolher vídeo da galeria</b><small>MP4, WEBM ou MOV · até 60 segundos · até 25 MB</small>
        </button>`}
      <input type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" hidden data-upload-input>
      <div class="upload-err"></div></div>`;
  }
  if (field === "gallery") {
    const items = (store && store.gallery) || [];
    const galHead = scope === "form" ? head
      : `<label class="lb">Galeria de imagens <small>Até 5 imagens da galeria do celular. Toque numa para remover.</small></label>`;
    const galCount = scope !== "form" ? ""
      : `<div class="gal-count${items.length ? " ok" : ""}">${items.length} de 5 fotos · opcional, até 5</div>`;
    return `<div class="field upload-field" data-upload-widget="${scope}:gallery">${galHead}${galCount}
      <div class="upload-gallery">
        ${items.map((e, i) => `<div class="upload-thumb">
          <img src="${esc(e.preview)}" alt="Imagem ${i + 1} da galeria">
          <button type="button" class="upload-remove" data-upload-remove="${i}" aria-label="Remover imagem ${i + 1}">×</button>
          ${e.busy ? `<span class="upload-busy">Enviando…</span>` : ""}
        </div>`).join("")}
        ${items.length < 5 ? `<button type="button" class="upload-add" data-upload-pick>+<span>Adicionar<br>imagem</span></button>` : ""}
      </div>
      <input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" multiple hidden data-upload-input>
      <div class="upload-err"></div></div>`;
  }
  const e = store ? store[field] : null;
  const isProof = field === "proof";
  return `<div class="field upload-field" data-upload-widget="${scope}:${field}">${head}
    ${e ? `${e.isPdf
        ? `<div class="proof-file"><span aria-hidden="true">📄</span><div><b>${esc(e.name || "comprovante.pdf")}</b><small>PDF anexado${e.busy ? " · enviando…" : ""}</small></div></div>`
        : `<div class="upload-preview ${field === "icon" || field === "avatar" ? "is-icon" : isProof ? "is-proof" : "is-cover"}">
        <img src="${esc(e.preview)}" alt="Prévia da imagem escolhida">
        ${e.busy ? `<span class="upload-busy">Otimizando e enviando…</span>` : ""}
      </div>`}
      <div class="upload-actions">
        <button type="button" class="btn small ghost" data-upload-pick>${isProof ? "Trocar comprovante" : "Trocar imagem"}</button>
        <button type="button" class="btn small gray" data-upload-remove>Remover</button>
      </div>`
    : `<button type="button" class="upload-drop" data-upload-pick>
        <span class="upload-drop-ic" aria-hidden="true">${isProof ? "🧾" : "🖼️"}</span>
        <b>${isProof ? "Escolher comprovante" : "Escolher da galeria"}</b><small>${isProof ? "Imagem ou PDF de até 5 MB" : "JPG, PNG ou WEBP · até 5 MB"}</small>
      </button>`}
    <input type="file" accept="${isProof ? "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,application/pdf,.pdf" : "image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"}" hidden data-upload-input>
    <div class="upload-err"></div></div>`;
}
function refreshUploadWidget(widget) {
  const key = widget.dataset.uploadWidget;
  const realField = key.split(":").pop();
  const fullScope = key.slice(0, key.length - realField.length - 1);
  const tmp = document.createElement("div");
  tmp.innerHTML = uploadWidgetHtml(fullScope, realField);
  const fresh = tmp.firstElementChild;
  widget.replaceWith(fresh);
  bindOneUploadWidget(fresh);
  if (fullScope === "profile" || fullScope === "admprofile") refreshProfilePreview(fresh);
}
function refreshProfilePreview(el) {
  const form = el.closest("form");
  if (!form) return;
  const scope = form.id === "adm-profile-form" ? "admprofile" : "profile";
  const store = uploadStore(scope);
  const bannerEl = form.querySelector("[data-preview-banner]");
  if (bannerEl) {
    const src = store.banner && store.banner.preview;
    bannerEl.outerHTML = src
      ? `<img class="dev-preview-banner" data-preview-banner src="${esc(src)}" alt="">`
      : `<div class="dev-preview-banner dev-banner-default" data-preview-banner></div>`;
  }
  const avatarEl = form.querySelector("[data-preview-avatar]");
  if (avatarEl) {
    const src = store.avatar && store.avatar.preview;
    const name = (form.querySelector('[name="displayName"]') || {}).value || "?";
    avatarEl.outerHTML = src
      ? `<img class="dev-avatar small" data-preview-avatar src="${esc(src)}" alt="">`
      : `<span class="dev-avatar small avatar-initial" data-preview-avatar aria-hidden="true">${esc(name.trim().charAt(0).toUpperCase() || "?")}</span>`;
  }
}
// Normalização automática de capa: qualquer formato (paisagem, quadrada,
// vertical, print de celular, panorâmica) vira capa 1200×630 preenchendo
// o quadro inteiro, sem sobra lateral/desfocada e sem cortar a arte.
// - Proporção perto da capa: preenche com corte mínimo central.
// - Quadrada/vertical: arte inteira em altura total à direita + painel
//   desenhado à esquerda nas cores amostradas da própria arte, com o nome
//   do projeto e a categoria.
// - Panorâmica: arte inteira na largura + faixa desenhada embaixo com o nome.
function sampleArtColors(bmp) {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(bmp, 0, 0, 32, 32);
  let data;
  try { data = x.getImageData(0, 0, 32, 32).data; }
  catch (e) { return { avg: [20, 32, 58], accent: [255, 196, 0] }; }
  let r = 0, g = 0, b = 0, n = 0, accent = [255, 196, 0], best = -1;
  for (let i = 0; i < data.length; i += 4) {
    const R = data[i], G = data[i + 1], B = data[i + 2];
    r += R; g += G; b += B; n++;
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
    const sat = mx ? (mx - mn) / mx : 0, lum = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255;
    const score = sat * (1 - Math.abs(lum - 0.55));
    if (score > best && lum > 0.12 && lum < 0.92) { best = score; accent = [R, G, B]; }
  }
  return { avg: [r / n, g / n, b / n], accent };
}
const rgbCss = (c, a) => `rgba(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(",")},${a == null ? 1 : a})`;
const shade = (c, f) => c.map((v) => v * f);
const lumOf = (c) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
function wrapCoverName(ctx, name, maxW, startSize) {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { lines: [], size: startSize };
  for (let size = startSize; size >= 30; size -= 4) {
    ctx.font = `800 ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    const lines = []; let line = "";
    for (const w of words) {
      const t = line ? line + " " + w : w;
      if (ctx.measureText(t).width <= maxW || !line) line = t;
      else { lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    if (lines.length <= 3 && lines.every((l) => ctx.measureText(l).width <= maxW))
      return { lines, size };
  }
  ctx.font = `800 30px system-ui, sans-serif`;
  return { lines: words.slice(0, 3), size: 30 };
}
function drawNormalizedCover(ctx, bmp, opts) {
  const W = 1200, H = 630, srcW = bmp.width, srcH = bmp.height;
  const aspect = srcW / srcH, target = W / H;
  const name = (opts && opts.name || "").trim();
  const category = (opts && opts.category || "").trim();
  if (aspect >= 1.42 && aspect <= 2.35) {
    // Perto da proporção da capa: preenche o quadro com corte mínimo.
    let sw = srcW, sh = srcH;
    if (aspect > target) sw = Math.round(srcH * target);
    else sh = Math.round(srcW / target);
    const sx = Math.round((srcW - sw) / 2), sy = Math.round((srcH - sh) * 0.38);
    ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, W, H);
    return;
  }
  const { avg, accent } = sampleArtColors(bmp);
  const darkPanel = lumOf(avg) < 0.58;
  const panelA = darkPanel ? shade(avg, 0.42) : shade(avg, 1.02);
  const panelB = darkPanel ? shade(avg, 0.85) : shade(avg, 0.82);
  const ink = darkPanel ? [255, 255, 255] : [16, 28, 48];
  const paintPanel = (x0, y0, w, h) => {
    const gr = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
    gr.addColorStop(0, rgbCss(panelA)); gr.addColorStop(1, rgbCss(panelB));
    ctx.fillStyle = gr; ctx.fillRect(x0, y0, w, h);
    // Pontinhos discretos na cor de destaque da arte.
    ctx.fillStyle = rgbCss(accent, 0.35);
    let seed = 42;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < 90; i++) {
      ctx.beginPath();
      ctx.arc(x0 + rnd() * w, y0 + rnd() * h, 1 + rnd() * 2.2, 0, 7);
      ctx.fill();
    }
  };
  const drawNameBlock = (x0, y0, w, alignCenter) => {
    let y = y0;
    if (category) {
      ctx.font = `700 25px system-ui, sans-serif`;
      const label = category.toUpperCase();
      const tw = Math.min(w, ctx.measureText(label).width + 44);
      const px = alignCenter ? x0 + (w - tw) / 2 : x0;
      ctx.strokeStyle = rgbCss(accent); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(px, y, tw, 48, 24); ctx.stroke();
      ctx.fillStyle = rgbCss(accent); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, px + tw / 2, y + 26, tw - 24);
      y += 78;
    }
    const { lines, size } = wrapCoverName(ctx, name, w, w > 560 ? 82 : 64);
    ctx.fillStyle = rgbCss(ink); ctx.textBaseline = "alphabetic";
    ctx.textAlign = alignCenter ? "center" : "left";
    ctx.font = `800 ${size}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
    for (const line of lines) { y += size * 1.08; ctx.fillText(line, alignCenter ? x0 + w / 2 : x0, y, w); }
    if (lines.length) {
      y += 26;
      ctx.fillStyle = rgbCss(accent);
      const bx = alignCenter ? x0 + w / 2 - 90 : x0 + 2;
      ctx.beginPath(); ctx.roundRect(bx, y, 180, 9, 5); ctx.fill();
    }
    ctx.textAlign = "left";
    return y;
  };
  if (aspect > 2.35) {
    // Panorâmica: arte inteira na largura, faixa desenhada embaixo.
    const artH = Math.round(W / aspect);
    paintPanel(0, artH, W, H - artH);
    ctx.drawImage(bmp, 0, 0, W, artH);
    drawNameBlock(64, artH + 34, W - 128, true);
    return;
  }
  // Quadrada/vertical/print: arte inteira em altura total à direita,
  // painel desenhado à esquerda. Nada cortado, nada de sobra.
  const artW = Math.min(895, Math.round(H * aspect));
  const panelW = W - artW;
  paintPanel(0, 0, panelW + 90, H);
  ctx.drawImage(bmp, panelW, 0, artW, H);
  // Emenda suave entre painel e arte.
  const seam = ctx.createLinearGradient(panelW, 0, panelW + 90, 0);
  seam.addColorStop(0, rgbCss(panelB, 0.95)); seam.addColorStop(1, rgbCss(panelB, 0));
  ctx.fillStyle = seam; ctx.fillRect(panelW, 0, 90, H);
  drawNameBlock(56, 120, panelW - 96, false);
}
// Validações leves de upload (cliente; o servidor confere o tipo real):
// imagem JPG/PNG/WEBP até 5 MB no arquivo original; vídeo MP4/WEBM/MOV
// até 25 MB e 60 segundos. Aviso amigável com nome, tamanho e limite,
// sem apagar o restante do formulário.
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
const VIDEO_MAX_BYTES = 25 * 1024 * 1024;
const fmtFileSize = (n) => n >= 1024 * 1024
  ? (n / (1024 * 1024)).toFixed(1).replace(".", ",") + " MB"
  : Math.max(1, Math.round(n / 1024)) + " KB";
const fileLabel = (file) => `"${(file && file.name) || "arquivo"}" (${fmtFileSize((file && file.size) || 0)})`;
function validateImageFile(file) {
  const typeOk = /^image\/(jpeg|png|webp)$/i.test((file && file.type) || "");
  const extOk = /\.(jpe?g|png|webp)$/i.test((file && file.name) || "");
  if (!file || (!typeOk && !extOk))
    throw new Error(`Esse arquivo ${fileLabel(file)} não é uma imagem JPG, PNG ou WEBP. Escolha uma foto nesses formatos — o restante do formulário continua como está.`);
  if (file.size > IMAGE_MAX_BYTES)
    throw new Error(`A imagem ${fileLabel(file)} passou do limite de 5 MB. Escolha uma foto menor — o restante do formulário continua como está.`);
}
function validateVideoFile(file) {
  const typeOk = /^video\/(mp4|webm|quicktime)$/i.test((file && file.type) || "");
  const extOk = /\.(mp4|webm|mov)$/i.test((file && file.name) || "");
  if (!file || (!typeOk && !extOk))
    throw new Error(`Esse arquivo ${fileLabel(file)} não é um vídeo MP4, WEBM ou MOV. Escolha um vídeo nesses formatos — o restante do formulário continua como está.`);
  if (file.size > VIDEO_MAX_BYTES)
    throw new Error(`O vídeo ${fileLabel(file)} passou do limite de 25 MB. Escolha um vídeo mais curto ou em qualidade menor — o restante do formulário continua como está.`);
}
async function compressImageFile(file, field, opts) {
  validateImageFile(file);
  let bmp = null;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch (e) {
    bmp = await new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Não consegui abrir essa imagem. Tente outra foto.")); };
      img.src = url;
    });
  }
  const srcW = bmp.width, srcH = bmp.height;
  const limits = { cover: [1200, 900], icon: [512, 512], gallery: [1000, 1000], proof: [1200, 1600], avatar: [512, 512], banner: [1200, 630] };
  const [maxW, maxH] = limits[field] || limits.gallery;
  let scale = Math.min(1, maxW / srcW, maxH / srcH);
  if (field === "icon" || field === "avatar") scale = Math.min(1, 512 / Math.min(srcW, srcH));
  for (let attempt = 0; attempt < 6; attempt++) {
    const canvas = document.createElement("canvas");
    let sx = 0, sy = 0, sw = srcW, sh = srcH;
    if (field === "icon" || field === "avatar") {
      const side = Math.min(srcW, srcH);
      sx = (srcW - side) / 2; sy = (srcH - side) / 2; sw = side; sh = side;
      canvas.width = canvas.height = Math.max(1, Math.round(side * scale));
    } else {
      canvas.width = Math.max(1, Math.round(srcW * scale));
      canvas.height = Math.max(1, Math.round(srcH * scale));
    }
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (field === "cover") {
      // Capa sempre 1200×630 preenchendo o quadro (ver drawNormalizedCover);
      // nas tentativas seguintes só reduz a resolução para caber no limite.
      const cs = Math.pow(0.85, attempt);
      canvas.width = Math.round(1200 * cs); canvas.height = Math.round(630 * cs);
      ctx.scale(cs, cs);
      drawNormalizedCover(ctx, bmp, opts || {});
    } else {
      ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    }
    const quality = [0.85, 0.78, 0.7, 0.62, 0.54, 0.46][attempt];
    let blob = await new Promise((r) => canvas.toBlob(r, "image/webp", quality));
    if (!blob || blob.type !== "image/webp")
      blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (blob && blob.size <= 850 * 1024) return blob;
    scale *= 0.82;
  }
  throw new Error("Essa imagem ficou grande demais mesmo otimizando. Escolha uma foto menor.");
}
const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(new Error("Não consegui ler a imagem escolhida."));
  r.readAsDataURL(blob);
});
async function uploadImageFile(file, field, kind, opts) {
  const blob = await compressImageFile(file, field, opts);
  const dataUrl = await blobToDataUrl(blob);
  const r = await api("/api/upload", { method: "POST",
    body: JSON.stringify({ kind: kind || "project", dataUrl,
      originalName: file.name || "", originalType: file.type || "",
      originalBytes: file.size || 0 }) });
  return { url: r.url, preview: dataUrl };
}
async function uploadProofPdfFile(file) {
  if (!file || !(/pdf/i.test(file.type || "") || /\.pdf$/i.test(file.name || "")))
    throw new Error(`Esse arquivo ${fileLabel(file)} não é um PDF. Envie o comprovante em imagem (JPG, PNG ou WEBP) ou PDF.`);
  if (file.size > 5 * 1024 * 1024)
    throw new Error(`O PDF ${fileLabel(file)} passou do limite de 5 MB. Envie um comprovante menor, em imagem ou PDF.`);
  const dataUrl = await blobToDataUrl(file);
  const r = await api("/api/upload", { method: "POST",
    body: JSON.stringify({ kind: "proof", name: file.name || "comprovante.pdf", dataUrl }) });
  return { url: r.url, preview: "", isPdf: true, name: file.name || "comprovante.pdf" };
}
async function uploadVideoFile(file) {
  validateVideoFile(file);
  const seconds = await new Promise((resolve) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    v.preload = "metadata";
    v.onloadedmetadata = () => { const d = v.duration; URL.revokeObjectURL(url); resolve(d); };
    v.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    v.src = url;
  });
  if (seconds && seconds > 62)
    throw new Error(`O vídeo ${fileLabel(file)} tem ${Math.round(seconds)} segundos e passa do limite de 60 segundos. Escolha um vídeo mais curto para a apresentação.`);
  const dataUrl = await blobToDataUrl(file);
  const r = await api("/api/upload-video", { method: "POST", body: JSON.stringify({ dataUrl }) });
  return { url: r.url, preview: URL.createObjectURL(file) };
}
function bindOneUploadWidget(widget) {
  if (!widget || widget.dataset.bound) return;
  widget.dataset.bound = "1";
  const key = widget.dataset.uploadWidget;
  const field = key.split(":").pop();
  const scope = key.slice(0, key.length - field.length - 1);
  const store = uploadStore(scope);
  const input = widget.querySelector("[data-upload-input]");
  const errBox = widget.querySelector(".upload-err");
  const showErr = (msg) => { if (errBox) errBox.innerHTML = msg ? `<div class="err">${esc(msg)}</div>` : ""; };
  widget.querySelectorAll("[data-upload-pick]").forEach((b) => b.onclick = () => input && input.click());
  widget.querySelectorAll("[data-upload-remove]").forEach((b) => b.onclick = () => {
    if (!store) return;
    if (field === "gallery") store.gallery.splice(Number(b.dataset.uploadRemove), 1);
    else store[field] = null;
    refreshUploadWidget(widget);
  });
  if (!input) return;
  input.onchange = async () => {
    const files = [...(input.files || [])];
    input.value = "";
    if (!files.length || !store) return;
    showErr("");
    try {
      if (field === "gallery") {
        for (const file of files) {
          if (store.gallery.length >= 5) { showErr("A galeria guarda até 5 imagens. Remova uma para trocar."); break; }
          validateImageFile(file);
          const entry = { url: "", preview: URL.createObjectURL(file), busy: true };
          store.gallery.push(entry);
          refreshUploadWidget(widget);
          try {
            const up = await uploadImageFile(file, "gallery", "project");
            Object.assign(entry, up, { busy: false });
          } catch (err) {
            store.gallery = store.gallery.filter((x) => x !== entry);
            throw err;
          } finally {
            const cur = document.querySelector(`[data-upload-widget="${key}"]`);
            if (cur) refreshUploadWidget(cur);
          }
        }
      } else {
        const before = store[field];
        const isPdf = field === "proof" && (/pdf/i.test(files[0].type || "") || /\.pdf$/i.test(files[0].name || ""));
        // Valida antes de trocar a prévia: arquivo inválido/pesado não
        // apaga a imagem/vídeo atual nem o restante do formulário.
        if (field === "video") validateVideoFile(files[0]);
        else if (!isPdf) validateImageFile(files[0]);
        store[field] = { url: "", preview: isPdf ? "" : URL.createObjectURL(files[0]),
          isPdf, name: files[0].name || "", busy: true };
        refreshUploadWidget(widget);
        try {
          const formEl = widget.closest("form");
          const coverOpts = field === "cover" && formEl ? {
            name: (formEl.querySelector('[name="name"]') || {}).value || "",
            category: (formEl.querySelector('[name="category"]') || {}).value || "",
          } : null;
          const up = field === "video" ? await uploadVideoFile(files[0])
            : isPdf ? await uploadProofPdfFile(files[0])
            : await uploadImageFile(files[0], field,
                field === "proof" ? "proof" : field === "avatar" || field === "banner" ? "profile" : "project",
                coverOpts);
          store[field] = { ...up, busy: false };
        } catch (err) {
          store[field] = before;
          throw err;
        } finally {
          const cur = document.querySelector(`[data-upload-widget="${key}"]`);
          if (cur) refreshUploadWidget(cur);
        }
      }
    } catch (err) {
      const cur = document.querySelector(`[data-upload-widget="${key}"]`);
      const box = cur && cur.querySelector(".upload-err");
      if (box) box.innerHTML = `<div class="err">${esc(err.message)}</div>`;
      else toast(err.message);
    }
  };
}
function bindImageUploads(root) {
  (root || document).querySelectorAll("[data-upload-widget]").forEach(bindOneUploadWidget);
}
function uploadsBusy(store) {
  if (!store) return false;
  return [store.cover, store.icon, store.proof, store.video, store.avatar, store.banner, ...(store.gallery || [])]
    .some((e) => e && e.busy);
}

// Rota inicial da Área do criador: login, cadastro, recuperação, menu
// Sou criador e aba Enviar (já logado) abrem sempre Meus Projetos — dados
// da conta, botão + Cadastrar Jogo ou App e Resumo dos meus projetos.
// O formulário só abre por toque explícito no botão + Cadastrar Jogo ou
// App, na aba Cadastrar Jogo ou App ou em Editar/Corrigir um projeto.
function openCreatorHome() {
  state.editing = null;
  state.submittedClaim = null;
  state.creatorFormOpen = false;
  state.creatorTab = "projetos";
  state.view = "conta";
  window.scrollTo(0, 0);
  renderPortal();
  // Atualiza projetos/resumo sem travar a abertura do painel.
  loadMyProjects().then(() => {
    if (state.user && state.view === "conta" && state.creatorTab === "projetos" && !state.recoveryCode)
      renderPortal();
  }).catch(() => {});
}
// Navegação do formulário do criador: abrir empilha um estado próprio para
// o botão Voltar do celular fechar o cadastro e voltar ao painel, sem sair
// do app nem ficar preso no envio.
function openCreatorForm(editing) {
  state.editing = editing || null;
  state.formImages = null;
  ensureFormImages(state.editing);
  state.submittedClaim = null;
  state.creatorFormOpen = true;
  state.view = "enviar";
  history.pushState({ mundo: "creator-form" }, "", "/");
  window.scrollTo(0, 0);
  renderPortal();
}
function closeCreatorForm(tab) {
  state.editing = null;
  state.submittedClaim = null;
  state.creatorFormOpen = false;
  state.creatorTab = tab || "projetos";
  state.view = "conta";
  window.scrollTo(0, 0);
  renderPortal();
}
function backFromCreatorForm(tab) {
  state.creatorTab = tab || "projetos";
  if (history.state && history.state.mundo === "creator-form") history.back();
  else closeCreatorForm(tab);
}
window.addEventListener("popstate", (e) => {
  if (IS_ADM || !state.data) return;
  if (e.state && e.state.mundo === "creator-form") {
    // Avançar no histórico nunca reabre o formulário sozinho: fora dele,
    // cai em Meus Projetos e o estado vira o do painel.
    if (state.user && !(state.view === "enviar" && state.creatorFormOpen)) {
      history.replaceState({ mundo: "creator-panel" }, "", "/");
      openCreatorHome();
    }
    return;
  }
  if (state.view === "enviar" && state.user) {
    // Inclui a confirmação pós-envio: Voltar fecha para Meus Projetos e
    // nunca reabre o formulário já enviado.
    closeCreatorForm("projetos");
    return;
  }
  const slug = routeDevSlug();
  if (slug) { openDevProfile(slug, false); return; }
  const id = routeProjectId();
  if (id) openProject(id, false);
  else if (state.detail || state.detailUnavailable) closeProject(false);
  else if (state.devProfile || state.devUnavailable) closeDevProfile(false);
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
// Catálogo completo de categorias com emoji (mesma ordem do servidor).
const CATEGORY_EMOJI = {
  "Ação": "🎮", "Aventura": "🗺️", "Quebra-cabeças": "🧩", "Corrida": "🏎️",
  "Esportes": "⚽", "RPG": "🗡️", "Estratégia": "🧠", "Simulador": "🏗️",
  "Cartas": "🃏", "Tabuleiro": "🎲", "Infantil": "🧸", "Utilidades": "🛠️",
  "Educação": "📚", "Finanças": "💰", "Saúde": "❤️", "Outros": "📦",
};
const catLabel = (c) => (CATEGORY_EMOJI[c] ? CATEGORY_EMOJI[c] + " " : "") + c;
function categoryCounts() {
  const counts = new Map();
  for (const it of (state.data && state.data.items) || [])
    counts.set(it.category, (counts.get(it.category) || 0) + 1);
  return counts;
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
    <div class="list">${list.map(storeRow).join("")}</div></div></section>`;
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
  // Catálogo completo no Explorar (uma seção só): todas as categorias com
  // emoji, cor viva e clicáveis, inclusive as que ainda têm zero itens.
  const stats = new Map(popularCategories(items).map((e) => [e.c, e]));
  const catalog = (state.data.categoryCatalog && state.data.categoryCatalog.length)
    ? state.data.categoryCatalog.map((c) => c.name) : state.data.categories;
  const entries = catalog.map((c, idx) => {
    const e = stats.get(c) || { c, n: 0, views: 0, clicks: 0 };
    return { ...e, idx, score: e.views + 2 * e.clicks };
  }).sort((a, b) => (b.n > 0) - (a.n > 0) || b.score - a.score || b.n - a.n || a.idx - b.idx);
  return `<section><div class="wrap"><h2 class="sec">Categorias</h2>
    <p class="sec-sub">Toque numa categoria para ver os projetos. As mais vistas e clicadas aparecem primeiro.</p>
    <div class="popcats">${entries.map((e) => `<button data-cat="${esc(e.c)}"><b>${esc(catLabel(e.c))}</b>
      <span>${e.n} ${e.n === 1 ? "projeto" : "projetos"}${e.views || e.clicks ? ` · ${e.views} visualizações · ${e.clicks} cliques` : ""}</span></button>`).join("")}
    </div></div></section>`;
}
function discoverSection(items) {
  if (!items.length) return "";
  const chosen = state.discoverId ? items.find((i) => i.id === state.discoverId) : null;
  return `<section><div class="wrap"><div class="disc-card discover">
    <b>Descobrir algo novo</b>
    <p>Um projeto aprovado sorteado para você conhecer.</p>
    ${chosen ? `<div class="list"><div class="rowcard disc-rowcard">
      ${thumbImg(chosen, 'loading="lazy" data-open="' + chosen.id + '"')}
      <div class="tt" data-open="${chosen.id}"><b>${esc(chosen.name)}</b>
        <span>${creatorLink(chosen)} · ${esc(catLabel(chosen.category))} · ${ratingText(chosen)}</span></div>
      ${badges(chosen)}
      <div class="disc-actions">
        <button class="btn small ghost" data-discover>Sortear outro</button>
        <button class="btn small play-btn" data-play="${chosen.id}">${actionLabel(chosen)}</button>
      </div>
    </div></div>` : `<button class="btn small" data-discover>Sortear um projeto</button>`}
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
function catalogSections(items) {
  // Padrão loja: abaixo do carrossel, o catálogo inteiro tem espaço em
  // lista. Recomendados traz todos os aprovados/ativos; Em alta e as
  // seções por categoria só entram quando há itens/métricas reais
  // suficientes, sem repetir os mesmos 2 jogos em vários blocos.
  if (!items.length) return "";
  const recomendados = items.slice().sort((a, b) =>
    (b.featuredActive ? 1 : 0) - (a.featuredActive ? 1 : 0)
    || trendTotal(b) - trendTotal(a)
    || String(a.name).localeCompare(String(b.name), "pt-BR"));
  const byTrend = (a, b) => trendRecent(b) - trendRecent(a) || trendTotal(b) - trendTotal(a)
    || ((b.rating || {}).count || 0) - ((a.rating || {}).count || 0);
  const comMetricas = items.filter((i) => trendTotal(i) > 0).sort(byTrend);
  const emAlta = items.length >= 4 && comMetricas.length >= 3 ? comMetricas.slice(0, 5) : [];
  const anyRecent = comMetricas.some((i) => trendRecent(i) > 0);
  const porCategoria = [];
  if (items.length >= 4) {
    const cats = [...new Set(items.map((i) => i.category))];
    for (const c of cats) {
      const list = items.filter((i) => i.category === c);
      if (list.length >= 2) porCategoria.push(sectionHtml(catLabel(c), "", list.slice(0, 6)));
    }
  }
  // Novos na Loja: recém-aprovados (publicação real nos últimos 30 dias,
  // isNew do servidor) ganham visibilidade gratuita sem depender do
  // carrossel pago. Com só 2 jogos a seção não entra, para não repetir
  // os mesmos itens em vários blocos; a partir de 3 aprovados ela aparece.
  const novos = items.length >= 3
    ? items.filter((i) => i.isNew)
        .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")))
        .slice(0, 6)
    : [];
  return [
    sectionHtml("Recomendados", "Todos os jogos e apps aprovados da loja, para você conhecer.", recomendados),
    sectionHtml("Novos na Loja", "Lançamentos recém-aprovados, para você conhecer primeiro.", novos),
    sectionHtml("Em alta", anyRecent
      ? "Visualizações e cliques reais, com os últimos 7 dias pesando mais."
      : "Visualizações e cliques reais dos projetos.", emAlta),
    ...porCategoria,
    items.length >= 3 ? discoverSection(items) : "",
  ].join("");
}
// Etapa 11: nome do criador leva ao perfil público do desenvolvedor.
function creatorLink(it) {
  const name = esc(it.devName || it.creator);
  return it.devSlug
    ? `<button type="button" class="creator-link" data-dev="${esc(it.devSlug)}" title="Ver perfil de ${name}">${name}</button>`
    : name;
}
// Miniatura ao lado do título: sem ícone próprio, paisagem compacta 16:10
// maior, com a capa inteira (object-contain/center sobre fundo neutro
// escuro/suave) — texto e personagem nunca cortados.
// Com ícone quadrado (1:1) enviado pelo criador, exibe quadrado limpo.
// O banner grande horizontal continua usando a capa como sempre.
function thumbSrc(it) { return (it && it.cover) || (it && it.icon) || "/icon-192.png"; } // capa é a miniatura; ícone antigo só se não houver capa
function thumbClass(it) { return it && it.cover ? "ic is-cover" : "ic has-icon"; }
// Fundo harmonizado amostrado da própria arte: a mesma imagem ampliada e
// escurecida atrás da arte inteira centralizada (object-contain). Capa
// 1200/630 preenche o quadro igual; quadrada/vertical/panorâmica aparece
// inteira, sem corte agressivo em logo/título da base e sem distorcer.
function mediaBg(src) {
  const u = String(src || "").replace(/["\\()\s]/g, "");
  return u ? ` style="background-image:linear-gradient(rgba(6,16,34,.55),rgba(6,16,34,.55)),url('${esc(u)}')"` : "";
}
function thumbImg(it, attrs) {
  const src = thumbSrc(it);
  return `<img class="${thumbClass(it)} harmonized" src="${esc(src)}" alt="" decoding="async" ${attrs || ""}${mediaBg(src)} onerror="this.src='/icon-192.png'">`;
}
function rowCard(it) {
  return `<div class="rowcard">
    ${thumbImg(it, 'loading="lazy" data-open="' + it.id + '"')}
    <div class="tt" data-open="${it.id}"><b>${esc(it.name)}</b>
      <span>${creatorLink(it)} · ${esc(catLabel(it.category))} · ${ratingText(it)}</span></div>
    <button class="btn small play-btn" data-play="${it.id}">${actionLabel(it)}</button>
    ${badges(it)}
  </div>`;
}
// Linha estilo loja (Vitrine/busca/categoria/Novos): miniatura paisagem
// 1200/630, mesma proporção da capa, sem padding/moldura e sem cortar
// nada das capas atuais; nome, descrição curta e selo discreto.
// Todas as miniaturas da lista têm o mesmo quadro paisagem compacto
// (1200/630, object-cover + object-top no CSS): a capa manda na lista e
// o ícone quadrado fica só na ficha, para nenhuma linha estourar.
function storeRow(it) {
  const desc = String(it.desc || "").replace(/\s+/g, " ").trim();
  const seal = it.sponsored && it.featuredActive ? "⭐ Patrocinado"
    : it.featuredActive ? "⭐ Destaque" : priceLabel(it);
  const hasIcon = !(it && it.cover) && !!(it && it.icon);
  const src = thumbSrc(it);
  return `<div class="store-row" data-open="${it.id}" role="button" aria-label="Abrir ${esc(it.name)}">
    <img class="store-ic harmonized ${hasIcon ? "has-icon" : "is-cover"}" src="${esc(src)}" alt="" loading="lazy" decoding="async"${mediaBg(src)} onerror="this.src='/icon-192.png'">
    <div class="store-tt"><b>${esc(it.name)}</b>
      ${desc ? `<p>${esc(desc)}</p>` : ""}
      <span class="store-meta"><span>${esc(catLabel(it.category))} · ${it.rating && it.rating.count ? "★ " + String(it.rating.avg).replace(".", ",") + " (" + it.rating.count + ")" : "sem nota"}</span><em class="store-seal">${esc(seal)}</em></span>
    </div>
  </div>`;
}
// Avisos do criador (sino só dentro da Área do criador). Os avisos antigos do
// painel do desenvolvedor são os mesmos registros — aparecem aqui e lá,
// sem cópia. Preferências ficam salvas na conta.
const NOTIF_KIND_META = {
  comunicados: { icon: "📣", label: "Comunicados do Daniel", desc: "Avisos oficiais da administração do MUNDO APP para criadores." },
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
    : `<div class="empty" style="margin-top:14px">Nenhum aviso ainda.<br>Avisos dos seus projetos e comunicados do Daniel para criadores aparecem aqui.</div>`}
  </div></div>`;
}
function openNotificationTarget(n) {
  const target = n.target || {};
  state.notifOpen = false;
  if (target.kind === "project" && target.id) { openProject(target.id); return; }
  if (target.kind === "url" && target.url) {
    const m = String(target.url).match(/^\/projeto\/([^/]+)\/?$/);
    if (m) { openProject(decodeURIComponent(m[1])); return; }
    const md = String(target.url).match(/^\/dev\/([^/]+)\/?$/);
    if (md) { openDevProfile(decodeURIComponent(md[1])); return; }
    if (/^\/comunidade(\/|$)/.test(String(target.url))) { state.view = "vitrine"; renderPortal(); window.scrollTo(0, 0); return; }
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
const SOCIAL_ICONS = {
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/>',
  youtube: '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M9 12a4 4 0 1 0 4 4V4c.6 2.5 2.4 4.4 5 5"/>',
  x: '<path d="M4 4l16 16M20 4L4 20"/>',
  site: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>',
};
function socialIconSvg(k) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SOCIAL_ICONS[k] || SOCIAL_ICONS.site}</svg>`;
}
function socialIconsHtml(links, preview) {
  const filled = SOCIAL_META.filter(([k]) => links && String(links[k] || "").trim());
  if (!filled.length) return preview ? "" : "";
  return `<div class="dev-socials">${filled.map(([k, label]) => preview
    ? `<span class="dev-social" title="${label}" aria-label="${label}">${socialIconSvg(k)}</span>`
    : `<button type="button" class="dev-social" data-social="${esc(links[k])}" data-social-name="${label}" title="${label}" aria-label="Abrir ${label}">${socialIconSvg(k)}</button>`).join("")}</div>`;
}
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
  const fmtNum = (n) => Number(n || 0).toLocaleString("pt-BR");
  const stat = (label, value) => `<div class="dev-metric"><b>${fmtNum(value)}</b><span>${label}</span></div>`;
  const editBtn = p.isMe
    ? `<button class="btn ghost" id="dev-edit-mine">Editar meu perfil</button>` : "";
  return `<div class="detail" id="dev-detail">
    <div class="back"><button id="dev-close" aria-label="Voltar">←</button><b>${esc(p.name)}</b>
      <span style="margin-left:auto;color:var(--mut);font-size:13px;font-weight:700">MUNDO APP</span></div>
    <div class="proj-wrap">
      <div class="dev-cover-wrap">
        ${p.banner
          ? `<div class="dev-banner"><img src="${esc(p.banner)}" alt="Capa de ${esc(p.name)}" onerror="this.parentElement.classList.add('dev-banner-default');this.remove()"></div>`
          : `<div class="dev-banner dev-banner-default" aria-hidden="true"></div>`}
        ${profileAvatar(p, "dev-avatar")}
      </div>
      ${p.hidden ? `<div class="note" style="margin-top:54px">Este perfil está <b>oculto</b> pela moderação e não aparece para os visitantes. Só você e a administração veem esta prévia.</div>` : ""}
      <div class="dev-head${p.hidden ? " dev-head-hidden-note" : ""}">
        <div class="dev-title">
          <h1>${esc(p.name)}</h1>
          <p class="dev-sub"><span class="dev-badge">✓ ${p.isAdminProfile ? "Criador do MUNDO APP" : "Criador"}</span>${p.memberSince ? `<span class="dev-since">No MUNDO APP desde ${fmtDate(p.memberSince)}</span>` : ""}</p>
          ${p.logo && p.photo ? `<img class="dev-logo" src="${esc(p.logo)}" alt="Logotipo de ${esc(p.name)}" onerror="this.style.display='none'">` : ""}
        </div>
      </div>
      ${p.bio ? `<p class="desc dev-bio">${esc(p.bio)}</p>` : ""}
      ${socialIconsHtml(p.links)}
      <div class="actions proj-actions">
        <button class="btn" id="dev-share">Compartilhar perfil</button>
        ${editBtn}
      </div>
      <div class="dev-metrics">
        ${stat(p.projectsCount === 1 ? "Projeto" : "Projetos", p.projectsCount)}
        ${stat("Visualizações", p.totalViews)}
        ${stat("Cliques", p.totalClicks)}
      </div>
      <h2 class="sec proj-sec">Jogos e aplicativos de ${esc(p.name)}</h2>
      ${p.projects && p.projects.length
        ? `<div class="list">${p.projects.map(rowCard).join("")}</div>`
        : `<div class="empty">Ainda sem projetos publicados por aqui.<br>${p.isMe ? "Quando a administração aprovar seu primeiro projeto, ele aparece nesta página automaticamente." : "Quando publicar o primeiro projeto aprovado, aparece aqui."}</div>`}
    </div>
  </div>`;
}
// Formulário de edição do perfil (painel do dev e ADM do Daniel).
function profileFormHtml(formId, p, errId) {
  const v = p || {};
  const links = v.links || {};
  const scope = formId === "adm-profile-form" ? "admprofile" : "profile";
  // Inicializa os uploads com o que já está salvo (sem apagar troca em andamento).
  const store = uploadStore(scope);
  const imgEntry = (url) => url ? { url, preview: url } : null;
  if (!store.initFor || store.initFor !== (v.slug || formId)) {
    store.avatar = imgEntry(v.photo);
    store.banner = imgEntry(v.banner);
    store.initFor = v.slug || formId;
  }
  const field = (label, name, value, ph) => `<div class="field"><label class="lb">${label}</label>
    <input class="in" name="${name}" inputmode="url" maxlength="500" placeholder="${ph}" value="${esc(value || "")}"></div>`;
  const avatarSrc = store.avatar && store.avatar.preview;
  const bannerSrc = store.banner && store.banner.preview;
  return `<div id="${errId}"></div>
  <form id="${formId}" style="margin-top:6px">
    <div class="dev-preview" data-profile-preview>
      <div class="dev-cover-wrap preview">
        ${bannerSrc ? `<img class="dev-preview-banner" data-preview-banner src="${esc(bannerSrc)}" alt="">`
          : `<div class="dev-preview-banner dev-banner-default" data-preview-banner></div>`}
        ${avatarSrc ? `<img class="dev-avatar small" data-preview-avatar src="${esc(avatarSrc)}" alt="">`
          : `<span class="dev-avatar small avatar-initial" data-preview-avatar aria-hidden="true">${esc((v.displayName || v.name || "?").trim().charAt(0).toUpperCase() || "?")}</span>`}
      </div>
      <div class="dev-preview-head">
        <div><b data-preview-name>${esc(v.displayName || v.name || "")}</b>
        <span data-preview-bio>${esc(v.bio || "")}</span>
        <div data-preview-socials>${socialIconsHtml(links, true)}</div></div>
      </div>
    </div>
    ${uploadWidgetHtml(scope, "avatar")}
    ${uploadWidgetHtml(scope, "banner")}
    <div class="field"><label class="lb">Nome de exibição / estúdio *</label>
      <input class="in" name="displayName" required maxlength="60" value="${esc(v.displayName || v.name || "")}" placeholder="Nome que aparece no seu perfil e nos projetos"></div>
    <div class="field"><label class="lb">Apresentação curta <small>(até 600 caracteres)</small></label>
      <textarea class="in" name="bio" maxlength="600" placeholder="Conte quem você é, o que cria e o que vem por aí...">${esc(v.bio || "")}</textarea></div>
    <input type="hidden" name="logo" value="${esc(v.logo || "")}">
    <div class="links-block">
      <b>Links / Redes</b>
      <p>Cole o link completo ou só o @usuário. Vazio não aparece no perfil. Seu e-mail nunca aparece.</p>
      ${SOCIAL_META.map(([k, label]) => field(label, "link_" + k, links[k],
        k === "site" ? "https://seusite.com.br" : "@seuusuario ou https://...")).join("")}
    </div>
    <button class="btn" type="submit" style="width:100%;padding:15px">Salvar perfil público</button>
  </form>`;
}
function profilePayloadFromForm(form) {
  const fd = new FormData(form);
  const links = {};
  for (const [k] of SOCIAL_META) links[k] = fd.get("link_" + k);
  const scope = form.id === "adm-profile-form" ? "admprofile" : "profile";
  const store = uploadStore(scope);
  return {
    displayName: fd.get("displayName"), bio: fd.get("bio"),
    photo: store.avatar ? store.avatar.url || "" : "",
    logo: fd.get("logo"),
    banner: store.banner ? store.banner.url || "" : "",
    links,
  };
}
function bindProfilePreview(form) {
  if (!form) return;
  const nameEl = form.querySelector("[data-preview-name]");
  const bioEl = form.querySelector("[data-preview-bio]");
  const socialsEl = form.querySelector("[data-preview-socials]");
  form.addEventListener("input", () => {
    const fd = new FormData(form);
    if (nameEl) nameEl.textContent = String(fd.get("displayName") || "").trim() || "Seu nome";
    if (bioEl) bioEl.textContent = String(fd.get("bio") || "").trim();
    if (socialsEl) {
      const links = {};
      for (const [k] of SOCIAL_META) links[k] = fd.get("link_" + k);
      socialsEl.innerHTML = socialIconsHtml(links, true);
    }
  });
}

/* ===== Menu ⋮ do topo: bottom sheet (compartilhar, instalar, tema, avaliar, avisos) ===== */
const MENU_ICONS = (() => {
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
  return {
    share: svg('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),
    copy: svg('<rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    install: svg('<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'),
    moon: svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
    star: svg('<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>'),
    bell: svg('<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 20a2 2 0 0 1-3.4 0"/>'),
    creator: svg('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>'),
    rules: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8.5 13h7M8.5 17h7"/>'),
  };
})();
function pushMenuState() {
  if (!isStandalone()) return ["Instale o app para receber avisos", "Instalar", false];
  if (!pushSupported()) return ["Não suportado neste navegador", "Indisponível", false];
  if (Notification.permission === "denied") return ["Bloqueadas · libere nos ajustes do celular", "Bloqueadas", false];
  if (state.pushOn) return [state.user
    ? "Ativadas · avisos dos seus projetos" : "Ativadas · novidades públicas do catálogo", "Ativadas", true];
  return [state.user
    ? "Desativadas · avisos dos seus projetos" : "Desativadas · novidades de jogos e apps", "Desativadas", false];
}
function dotsMenuHtml() {
  const inCreatorArea = state.view === "enviar" || state.view === "conta";
  const [pushSub, pushPill, pushOn] = pushMenuState();
  const dark = isDark();
  const item = (action, icon, label, sub, extra, cls) =>
    `<button type="button" class="menu-item${cls ? " " + cls : ""}" role="menuitem" data-menu="${action}"><span class="mi" aria-hidden="true">${icon}</span><span class="mt">${label}${sub ? `<small>${sub}</small>` : ""}</span>${extra || ""}</button>`;
  const group = (label, items) =>
    `<div class="menu-group"><div class="menu-group-label">${label}</div>${items}</div>`;
  return `<div class="menu-wrap">
    <button type="button" class="dots-btn" id="dots-btn" aria-label="Abrir menu do MUNDO APP"
      aria-haspopup="menu" aria-expanded="${state.menuOpen ? "true" : "false"}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>${state.user && state.unread ? `<span class="dots-badge">${state.unread > 99 ? "99+" : state.unread}</span>` : ""}</button>
    ${state.menuOpen ? `<div class="menu-overlay" id="menu-overlay">
      <div class="menu-sheet" role="menu" id="dots-menu" aria-label="Menu do MUNDO APP">
        <div class="menu-grab" id="menu-grab" aria-hidden="true"><span></span></div>
        <div class="menu-head" id="menu-head"><b>MUNDO APP</b><span>Compartilhar, instalar, tema e conta de criador</span></div>
        ${group("Ações", `
          ${item("share", MENU_ICONS.share, "Compartilhar", "Enviar para amigos e família")}
          ${item("copy", MENU_ICONS.copy, "Copiar link", "Link da loja")}
          ${isStandalone() ? "" : item("install", MENU_ICONS.install, "Instalar aplicativo", isIOS() ? "Adicionar à Tela de Início" : "Um toque, direto no celular")}
          ${item("theme", MENU_ICONS.moon, "Modo escuro suave", dark ? "Ativado · grafite confortável" : "Desativado · grafite confortável",
            `<span class="menu-switch${dark ? " on" : ""}" aria-hidden="true"></span>`)}
        `)}
        ${group("Comunidade", `
          ${(() => { const ar = (state.appReviews && state.appReviews.rating) || (state.data && state.data.appRating) || { avg: null, count: 0 };
            return item("rate", MENU_ICONS.star, "Avaliar o app",
              ar.count ? "★ " + String(ar.avg).replace(".", ",") + " · " + ar.count + (ar.count === 1 ? " avaliação aprovada" : " avaliações aprovadas") : "Aprovada após revisão",
              ar.count ? `<span class="menu-pill on">★ ${ar.count}</span>` : ""); })()}
          ${item("push", MENU_ICONS.bell, "Notificações", pushSub,
            `<span class="menu-pill${pushOn ? " on" : ""}">${pushPill}</span>`)}
        `)}
        ${group("Conta e info", `
          ${inCreatorArea ? "" : item("creator", MENU_ICONS.creator, "Sou criador",
            state.user ? "Meus projetos, status e destaque" : "Cadastrar conta e enviar jogo ou app",
            state.user && state.unread ? `<span class="menu-count">${state.unread > 99 ? "99+" : state.unread}</span>` : "", "menu-item-creator")}
          ${item("rules", MENU_ICONS.rules, "Regras e links externos", "Envio, aprovação, Pix e links de fora")}
        `)}
      </div>
    </div>` : ""}
  </div>`;
}
function closeDotsMenu() {
  if (!state.menuOpen) return;
  const overlay = document.querySelector("#menu-overlay");
  if (!overlay || overlay.classList.contains("closing")) {
    state.menuOpen = false; rerenderKeepScroll(); return;
  }
  overlay.classList.add("closing");
  setTimeout(() => { if (state.menuOpen) { state.menuOpen = false; rerenderKeepScroll(); } }, 180);
}
function sheetHtml(title, body) {
  return `<div class="sheet-overlay" id="modal-overlay"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <button class="sheet-close" id="modal-close" aria-label="Fechar">✕</button>
    <h2>${title}</h2>${body}</div></div>`;
}
function renderModal() {
  if (!state.modal) return "";
  if (state.modal === "rules") {
    return sheetHtml("Regras e links externos", `
      <ul class="rules-list">
        <li><b>Enviar jogo ou app:</b> só com conta de criador, pelo menu <b>Sou criador</b>. Todo envio entra <b>Pendente</b> e só aparece na vitrine depois da <b>aprovação manual do Daniel</b> no painel ADM.</li>
        <li><b>Destaque 7 ou 30 dias:</b> pago via <b>Pix manual</b>, sem cobrança automática. O destaque só entra depois que o Daniel confirmar o recebimento.</li>
        <li><b>Links externos:</b> ao tocar em <b>Jogar, Abrir ou Baixar</b>, você sai do MUNDO APP e abre o endereço do criador do projeto, fora da loja. O MUNDO APP avisa antes de abrir.</li>
        <li><b>Avaliações:</b> notas de projetos e do próprio MUNDO APP podem ser moderadas. Avaliação do app só aparece para o público após aprovação do Daniel.</li>
        <li><b>Visitante não tem conta:</b> navegar, buscar e jogar não pede cadastro nem biblioteca. Conta é só para quem cria.</li>
      </ul>
      <button class="btn" id="modal-ok">Entendi</button>`);
  }
  if (state.modal === "install") {
    return sheetHtml("Instalar o MUNDO APP 📲", isIOS() ? `
      <p>No iPhone é rapidinho:</p>
      <ul class="rules-list">
        <li>Toque no botão <b>Compartilhar</b> do Safari (quadrado com seta para cima).</li>
        <li>Escolha <b>Adicionar à Tela de Início</b>.</li>
        <li>Toque em <b>Adicionar</b>. Pronto: o MUNDO APP vira um ícone no celular.</li>
      </ul>
      <p>Instalado, você também pode ativar as notificações de novidades.</p>`
      : `
      <p>Toque no botão abaixo para instalar com um toque. Se o celular não oferecer a instalação agora, use o menu do navegador: <b>três pontinhos → Instalar aplicativo</b> (ou <b>Adicionar à tela inicial</b>).</p>
      <button class="btn" id="modal-install">Instalar agora</button>`);
  }
  if (state.modal === "push") {
    const standalone = isStandalone();
    const supported = pushSupported();
    const denied = supported && Notification.permission === "denied";
    const who = state.user
      ? "Como você está logado como criador, recebe só avisos privados dos <b>seus projetos</b>: aprovado, pausado, nova avaliação/comentário e destaque ativado ou perto de vencer."
      : "Como visitante, você recebe só <b>novidades públicas</b>: jogo ou app novo aprovado e novo destaque. Nada de avisos internos.";
    return sheetHtml("Notificações do MUNDO APP 🔔", `
      <p>${who}</p>
      ${!standalone ? `<div class="note">As notificações funcionam só com o <b>app instalado</b> na tela inicial e com a sua permissão no celular. Instale primeiro, abra pelo ícone e volte aqui.</div>
        <button class="btn" id="modal-go-install">Instalar aplicativo</button>`
      : !supported ? `<div class="note">Este navegador não suporta notificações do MUNDO APP. No iPhone, abra pelo ícone instalado na Tela de Início.</div>`
      : denied ? `<div class="note">As notificações estão <b>bloqueadas</b> para o MUNDO APP neste celular. Para liberar: ajustes do celular → notificações → MUNDO APP → permitir. Depois volte aqui.</div>`
      : state.pushOn ? `<div class="ok-note">Notificações <b>ativadas</b> neste aparelho ✓<br>A entrega depende da permissão e do suporte do celular — não é garantida em 100% dos aparelhos.</div>
        <button class="btn gray" id="modal-push-off">Desativar notificações</button>`
      : `<p>É opcional e você pode desativar quando quiser, aqui mesmo no menu.</p>
        <button class="btn" id="modal-push-on">Ativar notificações</button>`}
      <div id="push-err" style="margin-top:12px"></div>`);
  }
  if (state.modal === "rate") {
    const data = state.appReviews;
    const rating = (data && data.rating) || { avg: null, count: 0 };
    const mine = data && data.myReview;
    const statusText = mine ? ({
      pending: "⏳ Sua avaliação está <b>Pendente</b>: aparece para o público assim que o Daniel aprovar.",
      approved: "✅ Sua avaliação foi aprovada e já aparece para o público.",
      rejected: "Sua avaliação não foi aprovada pelo Daniel. Você pode editar e enviar de novo.",
      hidden: "Sua avaliação está oculta pela moderação. Edite o texto para enviar de novo.",
    }[mine.status] || "") : "";
    return sheetHtml("Avaliar o MUNDO APP ⭐", `
      <p>${rating.count
        ? `Nota de quem já avaliou: <b>${String(rating.avg).replace(".", ",")} de 5</b> (${rating.count} ${rating.count === 1 ? "avaliação aprovada" : "avaliações aprovadas"}).`
        : "Ainda não há avaliações aprovadas do app. A sua pode ser a primeira!"}</p>
      ${data && data.reviews && data.reviews.length ? `<h3 style="margin:16px 0 12px;font-size:16px">💬 O que estão dizendo (${data.reviews.length})</h3>
        ${data.reviews.map((r) => `<article class="app-review">
            <b>${esc(r.name)}</b> ${starsRow(r.stars)}
            ${r.comment ? `<p>${esc(r.comment)}</p>` : ""}
            <small>${fmtDate(r.createdAt)}${r.edited ? " · editada" : ""}</small>
          </article>`).join("")}
        <h3 style="margin:20px 0 4px;font-size:16px">Avalie você também</h3>` : ""}
      <div id="app-review-err"></div>
      ${statusText ? `<div class="note" style="margin-bottom:14px">${statusText}</div>` : ""}
      <form id="app-review-form">
        <div class="stars" role="radiogroup" aria-label="Sua nota de 1 a 5 estrelas">
          ${[1, 2, 3, 4, 5].map((n) =>
            `<button type="button" data-app-star="${n}" class="${state.appReviewStars >= n ? "on" : ""}" aria-label="${n} estrela${n > 1 ? "s" : ""}">★</button>`).join("")}
          <b id="app-stars-label">${state.appReviewStars ? state.appReviewStars + " de 5" : "Toque nas estrelas"}</b>
        </div>
        ${state.user ? "" : `<div class="field"><label class="lb">Seu nome <small>(opcional)</small></label>
          <input class="in" name="name" maxlength="40" placeholder="Como quer aparecer" value="${esc(mine && mine.name !== "Visitante do MUNDO APP" ? mine.name : "")}"></div>`}
        <div class="field"><label class="lb">Comentário curto <small>(opcional)</small></label>
          <textarea class="in" name="comment" maxlength="400" placeholder="O que você achou do MUNDO APP?">${esc(mine ? mine.comment : "")}</textarea></div>
        <button class="btn" type="submit" style="margin-top:0">${mine ? "Salvar avaliação" : "Enviar avaliação"}</button>
        <p>Sua avaliação entra <b>Pendente</b> e só aparece para o público depois da aprovação manual do Daniel. Uma por aparelho; editar volta para análise.</p>
      </form>
      ${mine ? `<button class="btn gray" id="app-review-delete">Excluir minha avaliação</button>` : ""}
      `);
  }
  return "";
}
async function loadAppReviews() {
  const r = await api("/api/app-reviews?device=" + encodeURIComponent(deviceId()));
  state.appReviews = r;
  state.appReviewStars = r.myReview ? r.myReview.stars : 0;
  return r;
}
async function refreshPushState() {
  if (!pushSupported() || !isStandalone() || Notification.permission !== "granted") {
    state.pushOn = false; return false;
  }
  const sub = await currentPushSubscription().catch(() => null);
  state.pushOn = !!sub;
  return state.pushOn;
}

// Prioridade do carrossel por vaga: campanha paga ativa (7/30 dias)
// sempre ocupa primeiro; havendo qualquer anunciante pago ativo, os
// editoriais/do dono não pagos saem do carrossel (ficam em Recomendados,
// Explorar e Novos). Sem pagos, o editorial ocupa como sempre. Ao
// expirar o pago, o editorial volta sozinho. Pagos ordenados pela
// ativação (estável), respeitando o limite de vagas da loja.
function carouselItems(items) {
  const vagas = Math.max(1, Number(state.data && state.data.settings && state.data.settings.vagas) || 6);
  const paid = items.filter((i) => i.sponsored && i.featuredActive).sort((a, b) =>
    String(a.featuredActivatedAt || a.featuredUntil || "").localeCompare(String(b.featuredActivatedAt || b.featuredUntil || ""))
    || String(a.featuredUntil || "").localeCompare(String(b.featuredUntil || ""))
    || String(a.name).localeCompare(String(b.name), "pt-BR"));
  if (paid.length) return paid.slice(0, vagas);
  return items.filter((i) => i.featuredActive && !i.sponsored).slice(0, vagas);
}
function renderPortal() {
  const app = $("#app");
  const items = visibleItems();
  const featured = carouselItems(items);
  const cats = ["Em alta", "Destaques", ...state.data.categories];

  let main = "";
  if (state.view === "vitrine") {
    if (state.search || state.category !== "Em alta" && state.category !== "Destaques") {
      const list = state.category !== "Em alta" && state.category !== "Destaques" && !state.search
        ? items.filter((i) => i.category === state.category) : items;
      main = `<section><div class="wrap"><h2 class="sec">${state.search ? "Resultados da busca" : esc(catLabel(state.category))}</h2>
        ${list.length ? `<div class="list">${list.map(storeRow).join("")}</div>`
          : `<div class="empty">${state.search ? "Nada encontrado para essa busca." : "Ainda não há projetos nesta categoria."}</div>`}
      </div></section>`;
    } else {
      main = `
      ${featured.length ? `<section><div class="wrap"><h2 class="sec">Jogos e apps em destaque</h2></div>
        <div class="carousel" id="feat-carousel">${featured.map((it, idx) => `
          <div class="feat" data-open="${it.id}" role="button" aria-label="Abrir ${esc(it.name)}">
            <div class="banner">
              <img class="harmonized" src="${esc(it.cover)}" alt="Capa de ${esc(it.name)}" decoding="async" ${idx === 0 ? 'fetchpriority="high"' : 'loading="lazy"'}${mediaBg(it.cover)} onerror="this.src='/capa.png'">
              ${it.sponsored && it.featuredActive ? `<span class="tag paid">⭐ Patrocinado</span>` : ""}
            </div>
            <div class="feat-info">
              <b>${esc(it.name)}</b>
              <span>${esc(catLabel(it.category))} · ${it.rating && it.rating.count ? "★ " + String(it.rating.avg).replace(".", ",") + " (" + it.rating.count + ")" : "⭐ Destaque"}</span>
            </div>
          </div>`).join("")}</div>
        ${featured.length > 1 ? `<div class="feat-dots" id="feat-dots" aria-hidden="true">${featured.map((_, i) => `<span class="${i === 0 ? "on" : ""}"></span>`).join("")}</div>` : ""}
        </section>` : ""}
      ${catalogSections(items)}
      ${!items.length ? `<section><div class="wrap"><div class="empty">Ainda não há ${state.filter === "apps" ? "aplicativos" : "itens"} por aqui.<br>Criadores podem enviar o seu na aba <b>Enviar</b>.</div></div></section>` : ""}
`;
    }
  } else if (state.view === "explorar") {
    // Só categorias com projeto aprovado aparecem (nada de "Em breve") e
    // numa seção única: Categorias populares, sem repetir grade nem deixar
    // espaço vazio. Na Vitrine ela não aparece.
    main = `${popularCatsSection(state.data.items)}
      <section><div class="wrap"><h2 class="sec">Tudo no MUNDO APP</h2>
      ${items.length ? `<div class="grid">${items.map((it) => `
        <div class="gcard" data-open="${it.id}"><img class="harmonized" src="${esc(it.cover)}" alt="" loading="lazy" decoding="async"${mediaBg(it.cover)} onerror="this.src='/capa.png'">
        <b>${esc(it.name)}</b><span>${creatorLink(it)} · ${ratingText(it)}</span>${badges(it)}</div>`).join("")}</div>`
        : `<div class="empty">Nada por aqui ainda.</div>`}
      </div></section>`;
  } else if (state.view === "enviar") {
    main = renderEnviar();
  } else if (state.view === "conta") {
    main = renderConta();
  }

  // Área do criador (Enviar/conta): sem a barra fixa de busca/filtros da
  // vitrine, que cobria o selo "Portal do Criador" ao rolar (print 25/12).
  const inCreatorArea = state.view === "enviar" || state.view === "conta";
  const headerTools = `<div class="search">${ICONS.search}<input id="q" type="search" placeholder="Pesquisar jogos e apps" value="${esc(state.search)}" autocomplete="off"></div>
    <div class="seg" role="tablist" aria-label="Filtrar por tipo">
      <button data-filter="tudo" class="${state.filter === "tudo" ? "on" : ""}">Tudo</button>
      <button data-filter="jogos" class="${state.filter === "jogos" ? "on" : ""}">${ICONS.pad} Jogos</button>
      <button data-filter="apps" class="${state.filter === "apps" ? "on" : ""}">${ICONS.phone} Apps</button>
    </div>`;
  app.innerHTML = `
  <header class="top"><div class="wrap">
    <div class="brand"><h1><img src="/logo-mundo-app.png?v=4" alt="MUNDO APP"></h1>
      <div class="brand-text"><b>MUNDO APP</b><span>Descubra. Jogue. Explore.</span></div>
      ${dotsMenuHtml()}
    </div>
  </div></header>
  ${inCreatorArea ? "" : `<div class="sticky-tools"><div class="wrap">${headerTools}</div></div>`}
  ${state.view === "vitrine" ? `<div class="chips">${cats.map((c) => {
    const n = (c === "Em alta" || c === "Destaques") ? null : (categoryCounts().get(c) || 0);
    return `<button data-chip="${esc(c)}" class="${state.category === c ? "on" : ""}">${esc(catLabel(c))}${n != null ? ` <small>${n}</small>` : ""}</button>`;
  }).join("")}</div>` : ""}
  <main${inCreatorArea ? ` class="creator-main"` : ""}>${main}</main>
  <nav class="bottom">
    <button data-view="vitrine" class="${state.view === "vitrine" ? "on" : ""}">${ICONS.grid}Vitrine</button>
    <button data-view="explorar" class="${state.view === "explorar" ? "on" : ""}">${ICONS.compass}Explorar</button>
    <button data-view="enviar" class="${state.view === "enviar" || state.view === "conta" ? "on" : ""}">${ICONS.plus}Enviar</button>
  </nav>
  ${state.devProfile ? renderDevProfile(state.devProfile) : state.devUnavailable ? renderDevUnavailable() : ""}
  ${state.detail ? renderDetail(state.detail) : state.detailUnavailable ? renderUnavailable() : ""}
  ${state.notifOpen && state.user ? renderNotifCenter() : ""}
  ${renderModal()}`;
  bindPortal();
}

// Chave Pix mascarada na tela (início + final); o botão Copiar usa a
// chave real, que só chega para criador logado.
function maskPixKey(key) {
  const k = String(key || "").trim();
  if (!k) return "";
  if (k.includes("@")) {
    const [local, domain] = k.split("@");
    return local.slice(0, 2) + "•••@" + domain;
  }
  const digits = k.replace(/\D/g, "");
  if (digits.length >= 10 && digits.length === k.replace(/[\s()+.-]/g, "").length)
    return digits.slice(0, 2) + "•••••" + digits.slice(-4);
  if (k.length > 8) return k.slice(0, 4) + "••••" + k.slice(-4);
  return k.slice(0, 2) + "••••";
}
function planPrice(plan) {
  const s = state.data.settings;
  const v = plan === "d7" ? s.price7 : plan === "d30" ? s.price30 : "";
  return v ? (/^r\$/i.test(v) ? v : "R$ " + v) : "valor a combinar";
}

function creatorTabsHtml() {
  const tabs = [
    ["projetos", "Meus Projetos"],
    ["cadastrar", "Cadastrar Jogo ou App"],
    ["planos", "🚀 Impulsione seu projeto"],
    ["desempenho", "Desempenho e Avaliações"],
    ["perfil", "Perfil público"],
    ["conta", "Conta e Segurança"],
    ["avisos", `Avisos${state.unread ? ` (${state.unread})` : ""}`],
  ];
  return `<div class="creator-tabs" role="tablist" aria-label="Painel do criador">${tabs.map(([k, label]) =>
    `<button type="button" role="tab" aria-selected="${state.creatorTab === k}" data-creator-tab="${k}" class="${state.creatorTab === k ? "on" : ""}">${label}</button>`).join("")}</div>`;
}
function featuredStatusText(it) {
  if (it.featuredActive && it.sponsored)
    return `✅ Destaque pago ativo${it.featuredUntil ? " até " + fmtDate(it.featuredUntil) : ""}.`;
  if (it.featuredRequest && it.featuredRequest.status === "aguardando_confirmacao_pix")
    return `⏳ Pedido ${it.featuredRequest.orderId ? "<b>" + esc(it.featuredRequest.orderId) + "</b> · " : ""}Destaque ${it.featuredRequest.plan === "d30" ? "30" : "7"} dias — <b>Aguardando aprovação manual</b> da administração. O destaque nunca ativa automaticamente.`;
  if (it.featuredActive && !it.sponsored) return "⭐ Destaque editorial ativo (escolhido pela administração), sem campanha paga.";
  if ((it.plan === "d7" || it.plan === "d30") && it.pixConfirmed)
    return "Pix confirmado pela administração — aguardando entrar no carrossel.";
  if (it.plan === "d7" || it.plan === "d30")
    return "⏳ Pedido enviado — <b>Aguardando aprovação manual</b> da administração. O destaque nunca ativa automaticamente.";
  return "Sem campanha paga ativa.";
}
function currentPlanText(it) {
  // Plano atual só é pago com campanha ativa de verdade; pedido aguardando
  // conferência continua Base (grátis), sem contradição na tela.
  if (it.featuredActive && it.sponsored)
    return `Destaque ${it.plan === "d30" ? "30" : "7"} dias${it.featuredUntil ? " (até " + fmtDate(it.featuredUntil) + ")" : ""}`;
  return "Base (grátis)";
}
function boostBadge(it) {
  // Badge curto de status/plano do projeto escolhido (sem parágrafo longo).
  if (it.featuredActive && it.sponsored)
    return `<span class="ck-badge paid">⭐ Patrocinado${it.featuredUntil ? " até " + fmtDate(it.featuredUntil) : ""}</span>`;
  if (it.featuredRequest && it.featuredRequest.status === "aguardando_confirmacao_pix")
    return `<span class="ck-badge wait">⏳ ${it.featuredRequest.orderId ? esc(it.featuredRequest.orderId) + " · " : ""}Aguardando aprovação</span>`;
  if (it.featuredActive && !it.sponsored)
    return `<span class="ck-badge">⭐ Destaque editorial</span>`;
  if ((it.plan === "d7" || it.plan === "d30") && it.pixConfirmed)
    return `<span class="ck-badge wait">Pix confirmado</span>`;
  if (it.plan === "d7" || it.plan === "d30")
    return `<span class="ck-badge wait">⏳ Aguardando aprovação</span>`;
  return `<span class="ck-badge base">Plano Base (grátis)</span>`;
}
function renderCreatorPlans() {
  const s = state.data.settings;
  const approved = state.myProjects.filter((i) => i.status === "approved" && !i.paused);
  if (!approved.some((i) => i.id === state.boostProjectId))
    state.boostProjectId = approved.length ? approved[0].id : null;
  const sel = approved.find((i) => i.id === state.boostProjectId) || null;
  const plan = state.boostPlan === "d30" ? "d30" : "d7";
  const planCard = (value, title) => `
    <button type="button" class="boost-plan${plan === value ? " on" : ""}" data-boost-plan="${value}"
      role="radio" aria-checked="${plan === value}">
      <span class="boost-check" aria-hidden="true">${plan === value ? "✓" : ""}</span>
      <span class="boost-plan-txt"><b>${title}</b><small>Carrossel + selo Patrocinado</small></span>
      <span class="boost-plan-price">${esc(planPrice(value))}</span>
    </button>`;
  const waDigits = String(s.whatsapp || "").replace(/\D/g, "");
  const pixCard = `<div class="ck-card">
      <h3>Pagamento Pix</h3>
      <div class="ck-total"><span>Destaque ${plan === "d30" ? "30" : "7"} dias</span><b>${esc(planPrice(plan))}</b></div>
      ${s.pixKey ? `<div class="ck-pixkey">
          <span class="ck-key" aria-label="Chave Pix mascarada">${esc(maskPixKey(s.pixKey))}</span>
          <button type="button" class="btn small" data-copy-text="${esc(s.pixKey)}">Copiar chave Pix</button>
        </div>`
      : `<p class="ck-note">Chave Pix ainda não configurada pela administração.</p>`}
      ${s.pixInstruction ? `<p class="ck-note">${esc(s.pixInstruction)}</p>` : ""}
    </div>`;
  const unpublished = state.myProjects.filter((i) => i.status !== "approved" || i.paused);
  return `<div data-creator-section="planos" class="${state.creatorTab === "planos" ? "" : "hidden"}">
    <div class="boost-banner">
      <span class="boost-badge">Divulgação paga · Pix manual</span>
      <h2>🚀 Impulsione seu projeto</h2>
      <p>Carrossel de destaques da tela inicial, com selo Patrocinado.</p>
    </div>
    <div class="ck-card">
      <h3>Plano</h3>
      <div class="boost-plan-list" role="radiogroup" aria-label="Plano de destaque">
        ${planCard("d7", "Destaque 7 dias")}
        ${planCard("d30", "Destaque 30 dias")}
      </div>
    </div>
    <div class="ck-card">
      <h3>Projeto</h3>
      ${approved.length ? `
      <select class="in ck-select" id="boost-project" aria-label="Projeto aprovado para impulsionar">
        ${approved.map((it) => `<option value="${it.id}"${sel && sel.id === it.id ? " selected" : ""}>${esc(it.name)}</option>`).join("")}
      </select>
      ${sel ? `<div class="ck-proj">
        <img class="harmonized" src="${esc(thumbSrc(sel))}" alt="" loading="lazy" decoding="async"${mediaBg(thumbSrc(sel))} onerror="this.src='/icon-192.png'">
        <div class="ck-proj-tt"><b>${esc(sel.name)}</b>${boostBadge(sel)}</div>
      </div>` : ""}`
      : `<p class="ck-note">Nenhum projeto aprovado ainda. Cadastre um jogo ou app e aguarde a aprovação para impulsionar.</p>`}
    </div>
    ${approved.length ? `
    ${pixCard}
    <form class="featured-request-form" data-project-id="${sel ? sel.id : ""}">
      <div id="featured-err-${sel ? sel.id : ""}"></div>
      ${sel ? uploadWidgetHtml("proof:" + sel.id, "proof") : ""}
      <p class="ck-phrase">Após fazer o Pix e anexar o comprovante, toque no botão abaixo para enviar a confirmação no WhatsApp da administração.</p>
      <button type="button" class="btn boost-wa" data-boost-whatsapp>Enviar comprovante no WhatsApp</button>
      ${waDigits ? "" : `<p class="ck-note ck-center">WhatsApp da administração ainda não configurado.</p>`}
      ${state.boostWaFallback ? `<p class="ck-center" style="margin:10px 0 0"><a href="${esc(state.boostWaFallback)}" target="_blank" rel="noopener" class="ck-fallback">Abrir WhatsApp com a mensagem pronta</a></p>` : ""}
      <p class="ck-note ck-center" style="margin-top:12px">O destaque é ativado manualmente após a conferência do pagamento.</p>
    </form>` : ""}
    ${unpublished.length ? `
      <div class="ck-card">
        <h3>Ainda não publicados</h3>
        ${unpublished.map((it) => `
          <div class="ck-proj ck-proj-row">
            <img class="harmonized" src="${esc(thumbSrc(it))}" alt="" loading="lazy" decoding="async"${mediaBg(thumbSrc(it))} onerror="this.src='/icon-192.png'">
            <div class="ck-proj-tt"><b>${esc(it.name)}</b><span class="ck-row-badges">${statusBadge(it)}${boostBadge(it)}</span></div>
          </div>`).join("")}
        <p class="ck-note">Impulsionar libera quando o projeto estiver aprovado e na vitrine.</p>
      </div>` : ""}
  </div>`;
}
function renderCreatorPerformance() {
  const perf = state.performance || { totals: { views: 0, clicks: 0, ratings: 0, comments: 0 }, projects: [] };
  const t = perf.totals || {};
  const stat = (label, value) => `<div class="stat"><b>${value || 0}</b><span>${label}</span></div>`;
  return `<div data-creator-section="desempenho" class="${state.creatorTab === "desempenho" ? "" : "hidden"}">
    <h2 class="sec">Desempenho e Avaliações</h2>
    <div class="stats">
      ${stat("Visualizações", t.views)}
      ${stat("Cliques em Jogar/Baixar", t.clicks)}
      ${stat("Avaliações", t.ratings)}
      ${stat("Comentários", t.comments)}
    </div>
    <p style="color:var(--mut);font-size:13.5px;line-height:1.5;margin-top:0">Números reais só dos seus projetos. O mesmo aparelho conta uma visualização e um clique por dia em cada projeto; suas próprias visitas não contam.</p>
    ${perf.projects && perf.projects.length ? perf.projects.map((project) => `
      <div class="adm-card">
        <div class="rowcard">
          ${thumbImg(project)}
          <div class="tt"><b>${esc(project.name)}</b><span>${esc(catLabel(project.category))} · ${ratingText(project)}</span></div>
          ${statusBadge(project)}
        </div>
        <div class="info"><span>Visualizações:</span> ${project.stats ? project.stats.views : 0} ·
          <span>Cliques em Jogar/Baixar:</span> ${project.stats ? project.stats.clicks : 0} ·
          <span>Nota média:</span> ${project.rating && project.rating.count ? String(project.rating.avg).replace(".", ",") + " de 5 (" + project.rating.count + ")" : "ainda sem avaliações"}</div>
        <h3 style="margin:18px 0 10px;font-size:16px">Comentários deste projeto</h3>
        ${project.comments && project.comments.length ? project.comments.map((r) => `
          <article class="comment" style="margin-bottom:12px">
            <div class="comment-head"><b>${esc(r.name)}</b>${starsRow(r.stars)}
              ${r.status === "hidden" ? '<span class="status rejected">Oculto pela moderação</span>' : ""}</div>
            ${r.comment ? `<p>${esc(r.comment)}</p>` : `<p class="no-comment">Avaliou sem comentário.</p>`}
            <div class="comment-meta">${fmtDateTime(r.createdAt)}${r.edited ? " · editado" : ""}${r.reports ? ` · ${r.reports} denúncia(s)` : ""}</div>
            ${r.reply ? `<div class="creator-reply">
              <b>Resposta do criador · ${esc(r.reply.authorName)}</b>
              ${r.reply.status === "hidden" ? ' <span class="status rejected">Oculta pela moderação</span>' : ""}
              <p>${esc(r.reply.text)}</p>
              <small>${fmtDateTime(r.reply.createdAt)}${r.reply.edited ? " · editada em " + fmtDateTime(r.reply.updatedAt) : ""}${r.reply.reports ? ` · ${r.reply.reports} denúncia(s)` : ""}</small>
            </div>` : ""}
            ${r.comment && r.status !== "hidden" ? `
              <div class="adm-btns">
                <button class="btn small ${r.reply ? "ghost" : ""}" data-reply-open="${r.id}">${state.replyFor === r.id ? "Fechar" : r.reply ? "Editar minha resposta" : "Responder comentário"}</button>
                ${r.reply ? `<button class="btn small danger" data-reply-delete="${r.id}">Excluir resposta</button>` : ""}
              </div>
              ${state.replyFor === r.id ? `
              <form class="reply-form" data-review-id="${r.id}">
                <div id="reply-err-${r.id}"></div>
                <div class="field"><label class="lb">Sua resposta como criador</label>
                  <textarea class="in" name="text" required maxlength="600" placeholder="Agradeça, explique ou conte a novidade...">${esc(r.reply ? r.reply.text : "")}</textarea></div>
                <button class="btn" type="submit" style="width:100%;padding:14px">${r.reply ? "Salvar resposta" : "Publicar resposta"}</button>
                <p style="color:var(--mut);font-size:13px;line-height:1.5">A resposta aparece na página do projeto identificada como do criador. O Daniel pode ocultar ou remover pela moderação.</p>
              </form>` : ""}` : ""}
          </article>`).join("")
          : `<div class="empty">Ainda não há avaliações ou comentários neste projeto.</div>`}
      </div>`).join("")
      : `<div class="empty">Você ainda não tem projetos. Cadastre um jogo ou app para acompanhar visualizações, cliques, notas e comentários aqui.</div>`}
  </div>`;
}
function approvalBannersHtml() {
  // Um banner por aprovação ainda não lida, só dos projetos do dono e só
  // enquanto o projeto segue aprovado/publicado. O X marca o aviso como
  // lido no servidor; o histórico continua em Avisos.
  const banners = (state.notifications || []).filter((n) => {
    if (n.read || n.type !== "aprovado" || !n.itemId) return false;
    const it = state.myProjects.find((p) => p.id === n.itemId);
    return it && it.status === "approved" && !it.paused;
  });
  return banners.map((n) => {
    const it = state.myProjects.find((p) => p.id === n.itemId);
    return `<div class="approval-banner" role="status">
      <img class="harmonized" src="${esc(it.cover || "/capa.png")}" alt="" loading="lazy" decoding="async"${mediaBg(it.cover || "/capa.png")} onerror="this.src='/capa.png'">
      <div class="approval-copy">
        <small>🎉 Projeto aprovado</small>
        <b>${esc(it.name)} já está no início do app!</b>
        <p>A administração aprovou seu projeto e ele já está disponível na vitrine do MUNDO APP.</p>
        <button type="button" class="btn small" data-approval-open="${esc(it.id)}">Abrir na Vitrine</button>
      </div>
      <button type="button" class="approval-close" data-approval-dismiss="${esc(n.id)}" aria-label="Fechar aviso de aprovação" title="Fechar">✕</button>
    </div>`;
  }).join("");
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
      <h2 class="sec">Área do criador</h2>
      ${approvalBannersHtml()}
      <div class="adm-card" style="margin-bottom:16px">
        <b>${esc(state.user.name)}</b>
        <div class="info"><span>Conta de criador:</span> ${esc(state.user.email)}</div>
        <div class="adm-btns">
          <button class="btn small" id="new-project">+ Cadastrar Jogo ou App</button>
          <button class="btn small gray" id="logout-dev">Sair</button>
        </div>
      </div>
      ${creatorTabsHtml()}
      ${renderCreatorPlans()}
      ${renderCreatorPerformance()}
      <div data-creator-section="perfil" class="${state.creatorTab === "perfil" ? "" : "hidden"}">
      <h2 class="sec">Meu perfil público</h2>
      <div class="disc-card" style="margin-bottom:18px">
        <b>👤 ${esc((state.myProfile && state.myProfile.displayName) || state.user.name)}</b>
        <p>Sua página pública no MUNDO APP: foto, apresentação, redes sociais e seus projetos aprovados. Compartilhe o link para as pessoas conhecerem seus jogos e aplicativos.${state.myProfile && state.myProfile.hidden ? "<br><b>Seu perfil está oculto pela moderação</b> e não aparece para visitantes." : ""}</p>
        <p style="word-break:break-all"><b>${esc(location.origin)}/dev/${esc((state.myProfile && state.myProfile.slug) || state.user.profileSlug || "")}</b></p>
        <div class="adm-btns">
          <button class="btn small" data-dev="${esc((state.myProfile && state.myProfile.slug) || state.user.profileSlug || "")}">Ver meu perfil</button>
          <button class="btn small ghost" id="profile-form-toggle">${state.profileFormOpen ? "Fechar edição" : "Editar perfil"}</button>
          <button class="btn small ghost" id="profile-share-mine">Compartilhar</button>
        </div>
        ${state.profileFormOpen && state.myProfile ? profileFormHtml("profile-form", state.myProfile, "profile-err") : ""}
      </div>
      </div>
      <div data-creator-section="conta" class="${state.creatorTab === "conta" ? "" : "hidden"}">
      <h2 class="sec">Conta e Segurança</h2>
      <div class="disc-card" style="margin-bottom:18px">
        <b>🔗 Associar projeto enviado sem conta</b>
        <p>Enviou um projeto antes de criar a conta? Cole o <b>código de associação</b> que apareceu no envio e ele passa a ser seu aqui na Área do criador.</p>
        <div id="claim-err"></div>
        <form id="claim-form" style="display:flex;gap:8px;flex-wrap:wrap">
          <input class="in" name="code" maxlength="30" placeholder="Ex.: MP-XXXX-XXXX-XXXX" autocomplete="off"
            value="${esc(state.pendingClaimCode || "")}" style="flex:1;min-width:200px;text-transform:uppercase">
          <button class="btn" type="submit" style="padding:13px 22px">Associar</button>
        </form>
      </div>
      <div class="disc-card" style="margin-bottom:18px">
        <b>🔒 Trocar senha da conta</b>
        <p>Use a senha atual para criar uma nova. As outras sessões abertas da sua conta são encerradas; esta continua conectada.</p>
        <div id="password-err"></div>
        <form id="password-form">
          ${passField("Senha atual *", "currentPassword", 'required autocomplete="current-password"')}
          ${passField("Nova senha *", "newPassword", 'required minlength="6" autocomplete="new-password" placeholder="Pelo menos 6 caracteres"')}
          ${passField("Confirmar nova senha *", "confirmPassword", 'required minlength="6" autocomplete="new-password"')}
          <button class="btn" type="submit" style="width:100%;padding:15px">Trocar senha</button>
        </form>
      </div>
      </div>
      <div data-creator-section="projetos" class="${state.creatorTab === "projetos" ? "" : "hidden"}">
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
      </div>
      <div data-creator-section="avisos" class="${state.creatorTab === "avisos" ? "" : "hidden"}">
      <h2 class="sec">Avisos${state.unread ? ` (${state.unread} novo${state.unread > 1 ? "s" : ""})` : ""}</h2>
      <div class="disc-card" style="margin-bottom:18px">
        <b>🔔 Avisos do criador</b>
        <p>${state.unread
          ? `Você tem <b>${state.unread} aviso${state.unread > 1 ? "s" : ""} não lido${state.unread > 1 ? "s" : ""}</b> sobre seus projetos e comunicados do Daniel.`
          : "Aprovação, recusa, pausa, destaque, Pix, moderação e comunicados do Daniel para criadores ficam aqui."}</p>
        <div class="adm-btns">
          ${bellBtn()}
          <button class="btn small" id="open-notif-center">Abrir avisos</button>
        </div>
      </div>
      </div>
      <div data-creator-section="projetos" class="${state.creatorTab === "projetos" ? "" : "hidden"}">
      <h2 class="sec">Meus Projetos</h2>
      ${list.length ? list.map((it) => `
        <div class="adm-card">
          <div class="rowcard">
            ${thumbImg(it)}
            <div class="tt"><b>${esc(it.name)}</b><span>${esc(catLabel(it.category))} · ${ratingText(it)}</span>${badges(it)}</div>
            ${statusBadge(it)}
          </div>
          <div class="info">
            ${it.status === "pending" ? "<b>⏳ Aguardando aprovação da administração</b> para aparecer na vitrine."
              : it.status === "changes_requested" ? "O Daniel pediu alterações. Corrija pelo motivo abaixo e reenvie para nova análise."
              : it.status === "rejected" ? "Foi recusado. Corrija pelo motivo abaixo e reenvie para nova análise."
              : it.paused ? "Pausado pelo Daniel (link em verificação)."
              : "Aprovado e na vitrine do MUNDO APP."}
            <br><span>Versão:</span> ${esc(it.version || "1.0.0")}
            <br><span>Visualizações:</span> ${it.stats ? it.stats.views : 0} · <span>Cliques:</span> ${it.stats ? it.stats.clicks : 0}
            <br><span>Plano:</span> ${it.plan === "d7" ? "Destaque 7 dias" : it.plan === "d30" ? "Destaque 30 dias" : "Base (grátis)"}
            ${it.plan === "d7" || it.plan === "d30" ? `<br><span>Pedido de destaque:</span> ${it.featuredActive && it.sponsored
              ? "✅ Ativo" + (it.featuredUntil ? " até " + fmtDate(it.featuredUntil) : "")
              : it.pixConfirmed ? "Pix confirmado pelo Daniel — aguardando entrar no carrossel"
              : "⏳ Aguardando confirmação manual do Pix pelo Daniel"}` : ""}
            ${it.featuredActive && !it.sponsored ? `<br><span>Destaque:</span> Editorial (escolhido pelo Daniel)` : ""}
          </div>
          ${it.decision && it.decision.reason && (it.status === "changes_requested" || it.status === "rejected")
            ? `<div class="decision-box ${it.status === "rejected" ? "rejected" : ""}"><b>${it.status === "rejected" ? "Motivo da recusa" : "O que a administração pediu para corrigir"}:</b><br>${esc(it.decision.reason)}<br><span style="font-size:12.5px">${fmtDateTime(it.decision.at)}</span></div>`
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
        : `<div class="empty">Você ainda não enviou nenhum projeto.<br>Toque em <b>Cadastrar Jogo ou App</b> para começar.</div>`}
      </div>
    </div></section>`;
  }
  const mode = state.authMode;
  const tabs = [["login", "Entrar"], ["register", "Criar conta"], ["recover", "Recuperar"]];
  let form = "";
  if (mode === "register") {
    form = `<form id="auth-form" data-mode="register">
      ${authField("Seu nome *", "user", `<input class="in" name="name" required maxlength="60" autocomplete="name" placeholder="Nome que aparece nos seus projetos">`)}
      ${authField("E-mail *", "mail", `<input class="in" name="email" type="email" required autocomplete="email" placeholder="voce@exemplo.com">`)}
      ${authPassField("Crie uma senha *", "password", 'required autocomplete="new-password" placeholder="Pelo menos 6 caracteres"')}
      ${authPassField("Repita a senha *", "password2", 'required autocomplete="new-password" placeholder="Repita a senha"')}
      <button class="btn auth-submit" type="submit">Criar minha conta grátis</button>
      <p class="auth-foot">Ao criar a conta, você recebe um <b>código de recuperação</b> para guardar: é ele que permite criar uma senha nova se esquecer.</p>
    </form>`;
  } else if (mode === "recover") {
    form = `<form id="auth-form" data-mode="recover">
      ${authField("E-mail da conta *", "mail", `<input class="in" name="email" type="email" required autocomplete="email" placeholder="voce@exemplo.com">`)}
      ${authPassField("Código de recuperação *", "recoveryCode", 'required placeholder="Ex.: MA-XXXX-XXXX-XXXX" autocomplete="off"', "key")}
      ${authPassField("Nova senha *", "password", 'required autocomplete="new-password" placeholder="Pelo menos 6 caracteres"')}
      <button class="btn auth-submit" type="submit">Criar nova senha e entrar</button>
      <p class="auth-foot">Perdeu o código também? Fale com o Daniel: ele gera um código novo para você pelo painel.</p>
    </form>`;
  } else {
    form = `<form id="auth-form" data-mode="login">
      ${authField("E-mail *", "mail", `<input class="in" name="email" type="email" required autocomplete="email" placeholder="voce@exemplo.com">`)}
      ${authPassField("Senha *", "password", 'required autocomplete="current-password" placeholder="Sua senha"')}
      <button class="btn auth-submit" type="submit">Entrar</button>
      <p class="auth-foot">Esqueceu a senha? Use a aba <b>Recuperar</b> com seu código de recuperação.</p>
    </form>`;
  }
  return `<section><div class="wrap">
    <div class="auth-card">
      <div class="auth-head">
        <span class="auth-badge">Portal do Criador</span>
        <h2>${mode === "login" ? "Entrar na minha conta" : mode === "recover" ? "Recuperar minha conta" : "Criar conta de criador"}</h2>
        <p>Cadastre projetos, peça destaque e acompanhe avaliações. Visitante não precisa de conta para usar a loja.</p>
      </div>
      <div class="auth-tabs" role="tablist" aria-label="Conta do criador">${tabs.map(([k, label]) =>
        `<button type="button" role="tab" aria-selected="${mode === k}" data-authmode="${k}" class="${mode === k ? "on" : ""}">${label}</button>`).join("")}</div>
      <div id="auth-err"></div>
      ${form}
    </div>
  </div></section>`;
}

async function loadMyProjects() {
  if (!state.user) { state.myProjects = []; state.dashboard = null; state.performance = null; state.notifications = []; state.unread = 0; return; }
  const r = await api("/api/dev/projects");
  state.myProjects = r.projects;
  state.performance = r.performance || null;
  state.myProfile = r.profile || null;
  state.dashboard = r.dashboard || null;
  state.notifications = r.notifications || [];
  state.unread = r.unread || 0;
  // Chave Pix só chega para criador logado (catálogo público não traz).
  if (r.settings && state.data) state.data.settings = { ...state.data.settings, ...r.settings };
}

function renderEnviar() {
  // Logado sem toque explícito no cadastro: a rota é Meus Projetos, nunca
  // o formulário aberto sozinho (trava defensiva de qualquer caminho).
  if (state.user && !state.submittedClaim && !state.creatorFormOpen) {
    state.creatorTab = "projetos";
    return renderConta();
  }
  // Porta de entrada do criador: visitante não vê formulário aberto.
  // O cadastro de jogo/app só existe dentro da conta do criador.
  if (!state.user && !state.editing) {
    return `<section><div class="wrap">
      <div class="creator-gate">
        <div class="gate-icon" aria-hidden="true">🎮</div>
        <h2>Você é criador de jogos ou aplicativos?</h2>
        <p>Crie sua conta de criador para cadastrar seu jogo ou aplicativo, acompanhar a aprovação, pedir destaque e responder avaliações. Visitante não precisa de conta para jogar e explorar a loja.</p>
        <div class="gate-actions">
          <button class="btn" id="go-register" type="button">Criar conta de criador</button>
          <button class="btn ghost" id="go-login" type="button">Entrar na minha conta</button>
        </div>
      </div>
      <details class="more-options" style="margin-top:26px">
        <summary>Já enviou um projeto antes e guardou o código?</summary>
        <div class="more-body">
          <p style="color:var(--mut);line-height:1.55;margin-top:0">Envios antigos sem conta continuam valendo. Consulte o andamento aqui e, depois de criar/entrar na sua conta, associe o projeto com o código no painel para não perder nada.</p>
          ${trackBoxHtml()}
        </div>
      </details>
    </div></section>`;
  }
  if (state.submittedClaim) {
    const c = state.submittedClaim;
    return `<section><div class="wrap">
      <div class="submit-card">
        <div class="submit-cover">
          <img class="harmonized" src="${esc(c.cover || "/capa.png")}" alt="Capa de ${esc(c.name)}"${mediaBg(c.cover || "/capa.png")} onerror="this.src='/capa.png'">
          <span class="submit-check" aria-hidden="true">✓</span>
        </div>
        <div class="submit-body">
          <span class="submit-badge">⏳ Status: Pendente</span>
          <h2>${c.resubmitted ? "Correção recebida!" : "Envio recebido! 🎉"}</h2>
          <p class="submit-name">${esc(c.name)}</p>
          <p>Seu projeto está <b>aguardando aprovação da administração</b>. Assim que for aprovado, ele aparece na vitrine, no início do MUNDO APP. Acompanhe o andamento em <b>Meus Projetos</b>.</p>
          <div class="submit-actions">
            <button class="btn" id="go-my-projects" type="button">Ver em Meus Projetos</button>
            <button class="btn gray" id="send-another" type="button">Cadastrar outro projeto</button>
          </div>
          ${c.code ? `<div class="submit-code">
            <p>Guarde seu <b>código privado de acompanhamento</b> — ele aparece só agora, é só seu e não deve ser compartilhado.</p>
            <div class="code-box" id="claim-code">${esc(c.code)}</div>
            <button class="btn ghost" id="copy-claim" type="button" style="width:100%;padding:14px">Copiar código de acompanhamento</button>
          </div>` : ""}
        </div>
      </div>
    </div></section>`;
  }
  return renderProjectForm(state.editing);
}
function trackBoxHtml() {
  const r = state.trackResult;
  const statusTxt = r ? ({
    pending: "⏳ Pendente — aguardando a aprovação manual do Daniel.",
    approved: r.paused ? "⏸️ Aprovado, mas pausado no momento (fora da vitrine)." : "✅ Aprovado — já está publicado na vitrine!",
    rejected: "❌ Recusado nesta análise.",
    changes_requested: "✏️ Em correção — o Daniel pediu ajustes antes de aprovar.",
  }[r.status] || esc(r.status)) : "";
  return `<div class="track-box">
    <b>Acompanhar meu envio</b>
    <p>Enviou um projeto e guardou o <b>código privado de acompanhamento</b>? Cole aqui para ver só o andamento do seu envio. Ninguém vê dados ou envios de outra pessoa.</p>
    <div id="track-err">${state.trackError ? `<div class="err">${esc(state.trackError)}</div>` : ""}</div>
    <form id="track-form" style="display:flex;gap:8px;flex-wrap:wrap">
      <input class="in" name="code" required maxlength="30" placeholder="MP-XXXX-XXXX-XXXX" autocomplete="off"
        style="flex:1;min-width:200px;text-transform:uppercase" value="${esc(state.trackCode || "")}">
      <button class="btn" type="submit" style="padding:13px 22px">Consultar</button>
    </form>
    ${r ? `<div class="ok-note" style="margin-top:14px"><b>${esc(r.name)}</b><br>${statusTxt}
      ${r.reason ? `<br><b>Motivo:</b> ${esc(r.reason)}` : ""}
      ${r.updatedAt ? `<br><small>Última atualização: ${esc(fmtDateTime(r.updatedAt))}</small>` : ""}</div>` : ""}
  </div>`;
}

function renderProjectForm(it) {
  const v = it || {};
  const sel = (a, b) => a === b ? " selected" : "";
  const type = v.type || "jogo";
  ensureFormImages(it);
  return `<section><div class="wrap">
    ${state.user ? `<nav class="form-nav" aria-label="Navegação do Portal do Criador">
      <button type="button" class="btn small ghost form-nav-back" id="form-back-panel">← Voltar ao painel do criador</button>
      <button type="button" class="btn small ghost" id="form-my-projects">Meus projetos</button>
      <button type="button" class="btn small gray" id="form-logout">Sair</button>
    </nav>` : ""}
    <h2 class="sec">${it ? "Editar projeto" : "Cadastrar Jogo ou App"}</h2>
    <p class="form-intro">${it
      ? (it.status === "approved"
        ? "Ao salvar, o projeto volta para Pendente até a aprovação da administração."
        : it.status === "changes_requested" || it.status === "rejected"
          ? "Corrija o que a administração apontou e reenvie para análise."
          : "Salve as correções; o projeto segue aguardando análise.")
      : "Preencha o essencial, envie e acompanhe em Meus Projetos."}</p>
    ${it && it.decision && it.decision.reason && (it.status === "changes_requested" || it.status === "rejected")
      ? `<div class="decision-box ${it.status === "rejected" ? "rejected" : ""}" style="margin-bottom:16px"><b>${it.status === "rejected" ? "Motivo da recusa" : "O que a administração pediu para corrigir"}:</b><br>${esc(it.decision.reason)}</div>` : ""}
    <div id="send-err"></div>
    <form id="send-form" data-edit-id="${it ? esc(it.id) : ""}" data-type="${type}">
      <div class="hp-field" aria-hidden="true"><label>Não preencha<input name="website" tabindex="-1" autocomplete="off"></label></div>
      <fieldset class="form-sec"><legend>1 · Seu projeto</legend>
      <div class="field"><label class="lb">O que você está enviando?</label>
        <div class="seg" style="margin:0">
          <button type="button" data-type="jogo" class="${type === "jogo" ? "on" : ""}">${ICONS.pad} Jogo</button>
          <button type="button" data-type="app" class="${type === "app" ? "on" : ""}">${ICONS.phone} Aplicativo</button>
        </div></div>
      <div class="field"><label class="lb">Nome *</label><input class="in" name="name" required maxlength="80" placeholder="Nome do jogo ou app" value="${esc(v.name || "")}"></div>
      <div class="field"><label class="lb">${state.user ? "Criador (sua conta)" : "Seu nome de criador/estúdio *"}</label><input class="in" name="creator" maxlength="60" ${state.user ? `value="${esc(state.user.name)}" readonly` : `required placeholder="Nome que aparece no projeto"`}></div>
      <div class="field"><label class="lb">Categoria</label>
        <select class="in" name="category">${state.data.categories.map((c) => `<option value="${esc(c)}"${sel(c, v.category)}>${esc(catLabel(c))}</option>`).join("")}</select></div>
      <div class="field"><label class="lb">Descrição</label><textarea class="in" name="desc" maxlength="1200" placeholder="Conte o que é, como joga/usa, o que tem de legal...">${esc(v.desc || "")}</textarea></div>
      </fieldset>
      <fieldset class="form-sec"><legend>2 · Mídia e link</legend>
      <div class="note" style="margin-bottom:14px">🖼️ O sistema padroniza o enquadramento de capa, imagens e vídeo automaticamente, sem distorcer. Para o nome e o logo aparecerem bem, evite textos colados nas bordas da imagem.</div>
      ${uploadWidgetHtml("form", "cover")}
      ${uploadWidgetHtml("form", "gallery")}
      ${uploadWidgetHtml("form", "video")}
      <div class="field"><label class="lb">Link do jogo/app *</label><input class="in" name="link" required inputmode="url" placeholder="https://..." value="${esc(v.link || "")}"></div>
      <div class="note" style="margin-bottom:16px">⚠️ O botão <b>Jogar/Baixar</b> abre esse endereço <b>fora do MUNDO APP</b> (link externo), e o visitante é avisado antes de sair. Confira se o link abre o seu jogo/app de verdade.</div>
      <div class="field"><label class="lb">Tipo de link</label>
        <select class="in" name="linkType"><option value="web"${sel("web", v.linkType)}>Web (abre no navegador)</option><option value="apk"${sel("apk", v.linkType)}>APK (baixar Android)</option><option value="externo"${sel("externo", v.linkType)}>Externo (loja/site)</option></select></div>
      <div id="downloadable-block"${type === "app" ? "" : " hidden"}>
      <div class="field"><label class="lb">Este aplicativo é baixável ou instalável no celular?</label>
        <div class="seg" style="margin:0" role="radiogroup" aria-label="Aplicativo baixável ou instalável">
          <button type="button" data-downloadable="nao" class="${type === "app" && v.downloadable ? "" : "on"}" aria-checked="${type === "app" && v.downloadable ? "false" : "true"}">Não</button>
          <button type="button" data-downloadable="sim" class="${type === "app" && v.downloadable ? "on" : ""}" aria-checked="${type === "app" && v.downloadable ? "true" : "false"}">Sim</button>
        </div>
        <small style="display:block;margin-top:6px;color:var(--mut)">Se for Sim, o botão <b>Baixar/Instalar</b> aparece só dentro da ficha do aplicativo — nunca na Vitrine. Jogo não tem essa opção: só Jogar agora e Compartilhar.</small></div>
      <div class="field" id="download-link-field"${type === "app" && v.downloadable ? "" : " hidden"}><label class="lb">Link de download <small>(opcional — endereço https do arquivo ou da loja)</small></label>
        <input class="in" name="downloadLink" inputmode="url" maxlength="500" placeholder="https://..." value="${esc(type === "app" ? (v.downloadLink || "") : "")}"></div>
      </div>
      </fieldset>
      <details class="more-options"${it && (v.requirements || (v.orientation && v.orientation !== "Em pé") || (v.version && v.version !== "1.0.0")) ? " open" : ""}>
        <summary>3 · Mais opções (opcional)</summary>
        <div class="more-body">
        <div class="compact-fields">
          <div class="field"><label class="lb">Versão</label><input class="in" name="version" maxlength="20" placeholder="1.0.0" value="${esc(v.version || "1.0.0")}"></div>
          <div class="field"><label class="lb">Orientação</label>
            <select class="in" name="orientation"><option${sel("Em pé", v.orientation)}>Em pé</option><option${sel("Deitado", v.orientation)}>Deitado</option><option${sel("Deitado ou em pé", v.orientation)}>Deitado ou em pé</option></select></div>
          <div class="field compact-wide"><label class="lb">Requisitos</label><input class="in" name="requirements" maxlength="200" placeholder="Ex.: Android 8+, internet" value="${esc(v.requirements || "")}"></div>
        </div>
        </div>
      </details>
      <fieldset class="form-sec"><legend>4 · Contato</legend>
      <div class="field"><label class="lb">E-mail de contato ${state.user ? "" : "*"} <small>(só para conferência interna da administração — nunca público)</small></label><input class="in" name="contact" maxlength="200" ${state.user ? "" : "required"} value="${esc(v.contact || (state.user ? state.user.email : ""))}"></div>
      </fieldset>
      <p class="form-foot-note">⏳ Entra como Pendente até a revisão da administração.</p>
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
    const r = await api(`/api/project/${encodeURIComponent(id)}/reviews?limit=10&offset=${offset}&device=${encodeURIComponent(deviceId())}`);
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
  } else {
    const my = rv.my;
    const stars = state.reviewStars || (my ? my.stars : 0);
    form = `<div class="review-box">
      ${my && my.status === "pending" ? `<div class="note" style="margin-bottom:12px">⏳ <b>Aguardando aprovação:</b> sua avaliação foi recebida e aparece aqui só depois que a administração aprovar. Ela ainda não conta na média.</div>` : ""}
      ${my && my.status === "rejected" ? `<div class="err" style="margin-bottom:12px">Sua avaliação <b>não foi aprovada</b> pela administração. Edite a nota ou o texto abaixo para enviar de novo.</div>` : ""}
      ${my && my.status === "hidden" ? `<div class="err" style="margin-bottom:12px">Seu comentário foi <b>ocultado pela moderação</b> e saiu da página e da média. Edite o texto abaixo para enviar de novo para aprovação, ou exclua sua avaliação.</div>` : ""}
      <b>${my ? "Sua avaliação" : "Avalie " + (it.type === "app" ? "o aplicativo" : "o jogo")}</b>
      <form id="review-form" style="margin-top:8px">
        ${state.user ? "" : `<div class="field"><label class="lb">Seu nome * <small>(aparece na avaliação — sem conta, sem senha)</small></label>
          <input class="in" name="name" required maxlength="40" autocomplete="name" placeholder="Como quer aparecer" value="${esc(localStorage.getItem("mundo_review_name") || "")}"></div>`}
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
        <p style="color:var(--mut);font-size:13px;margin:10px 0 0">Sua avaliação entra <b>pendente</b> e só aparece após aprovação da administração.</p>
        ${my ? `<p style="color:var(--mut);font-size:13px;margin:6px 0 0">Você avaliou em ${fmtDateTime(my.createdAt)}${my.edited ? " · editado em " + fmtDateTime(my.updatedAt) : ""}. Avaliar de novo só atualiza esta avaliação.</p>` : ""}
      </form>
    </div>`;
  }
  const list = rv && rv.list.length ? rv.list.map((r) => `
    <article class="comment">
      <div class="comment-head"><b>${esc(r.name)}</b>${r.mine ? ' <span class="status approved">Você</span>' : ""}${starsRow(r.stars)}</div>
      ${r.comment ? `<p>${esc(r.comment)}</p>` : `<p class="no-comment">Avaliou sem comentário.</p>`}
      <div class="comment-meta">${fmtDateTime(r.createdAt)}${r.edited ? " · editado" : ""}
        ${!r.mine ? (r.reportedByMe
          ? ` · <span>Denúncia enviada ✓</span>`
          : ` · <button type="button" class="link-btn" data-report-review="${r.id}">Denunciar</button>`) : ""}
      </div>
      ${r.reply ? `<div class="creator-reply">
        <b>Resposta do criador · ${esc(r.reply.authorName)}</b>
        <p>${esc(r.reply.text)}</p>
        <small>${fmtDateTime(r.reply.createdAt)}${r.reply.edited ? " · editada em " + fmtDateTime(r.reply.updatedAt) : ""}
          ${r.reply.reportedByMe ? " · Denúncia enviada ✓" : ` · <button type="button" class="link-btn" data-report-reply="${r.id}">Denunciar resposta</button>`}</small>
      </div>` : ""}
      ${state.reportFor === r.id || state.reportFor === r.id + ":reply" ? `<form class="report-review-form" data-review-id="${r.id}" data-target="${state.reportFor === r.id + ":reply" ? "reply" : "comment"}">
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
    : `<div class="empty">${rv ? "Ainda não há avaliações aqui. Seja o primeiro a avaliar — sem conta!" : "Carregando comentários..."}</div>`;
  return `<h2 class="sec proj-sec" id="reviews-sec">Avaliações e comentários${rv && rv.commentsTotal ? ` (${rv.commentsTotal})` : ""}</h2>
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
  const gal = [...new Set([it.cover, ...((it.gallery || []).filter(Boolean))])];
  const lastUpdate = it.lastUpdate || it.updatedAt || it.createdAt;
  const info = (label, value) => value ? `<div><small>${label}</small><b>${value}</b></div>` : "";
  // Carrossel de mídia adaptativo: cada slide usa a proporção real da
  // mídia (detectada ao carregar) e a altura acompanha o slide ativo —
  // sem fundo vazio, sem faixas e sem cortar a arte. Vídeo só toca ao
  // apertar o play; o poster preenche o quadro do vídeo (imagem da
  // galeria quando houver, senão a capa recortada pelo centro).
  const poster = gal[1] || gal[0];
  const playBtn = `<button type="button" class="media-play" aria-label="Assistir ao vídeo de apresentação"><i>▶</i><span>Vídeo de apresentação</span></button>`;
  const videoSlide = it.videoUpload
    ? `<div class="media-slide is-video" data-ratio="0.5625" style="--ratio:0.5625"><video src="${esc(it.videoUpload)}" preload="metadata" playsinline></video><img class="media-poster harmonized" src="${esc(poster)}" alt="" decoding="async"${mediaBg(poster)} onerror="this.remove()">${playBtn}</div>`
    : it.videoEmbed
      ? (/\.mp4($|\?)/i.test(it.videoEmbed)
        ? `<div class="media-slide is-video" data-ratio="0.5625" style="--ratio:0.5625"><video src="${esc(it.videoEmbed)}" preload="metadata" playsinline></video><img class="media-poster harmonized" src="${esc(poster)}" alt="" decoding="async"${mediaBg(poster)} onerror="this.remove()">${playBtn}</div>`
        : `<div class="media-slide is-video" data-ratio="1.7778" style="--ratio:1.7778"><iframe data-lazy-src="${esc(it.videoEmbed)}" title="Vídeo de apresentação de ${esc(it.name)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><img class="media-poster harmonized" src="${esc(poster)}" alt="" decoding="async"${mediaBg(poster)} onerror="this.remove()">${playBtn}</div>`)
      : "";
  const mediaSlides = [
    `<div class="media-slide" data-ratio="1.9048" style="--ratio:1.9048"><img class="harmonized" src="${esc(gal[0])}" alt="Capa de ${esc(it.name)}" decoding="async" fetchpriority="high" data-lightbox="${esc(gal[0])}"${mediaBg(gal[0])} onerror="this.src='/capa.png'"></div>`,
    ...(videoSlide ? [videoSlide] : []),
    ...gal.slice(1).map((g) => `<div class="media-slide" data-ratio="0.8" style="--ratio:0.8"><img class="harmonized" src="${esc(g)}" alt="Imagem de ${esc(it.name)}" loading="lazy" decoding="async" data-lightbox="${esc(g)}"${mediaBg(g)} onerror="this.src='/capa.png'"></div>`),
  ];
  const media = `<div class="media-shell" id="media-shell"><div class="media-carousel${mediaSlides.length === 1 ? " is-single" : ""}" id="media-carousel" aria-label="Imagens e vídeo de ${esc(it.name)}">${mediaSlides.join("")}</div></div>
    ${mediaSlides.length > 1 ? `<div class="media-dots" id="media-dots">${mediaSlides.map((_, i) => `<button type="button" class="${i === 0 ? "on" : ""}" aria-label="Ver mídia ${i + 1} de ${mediaSlides.length}"></button>`).join("")}</div>
    <p class="gal-hint">Deslize para ver capa${videoSlide ? ", vídeo" : ""} e imagens. Toque numa imagem para ampliar.</p>` : ""}`;
  return `<div class="detail" id="detail">
    <div class="back"><button id="detail-close" aria-label="Voltar">←</button><b>${esc(it.name)}</b>
      <span style="margin-left:auto;color:var(--mut);font-size:13px;font-weight:700">MUNDO APP</span></div>
    <div class="proj-wrap">
      <div class="proj-head">
        <img class="proj-icon harmonized ${it.icon ? "has-icon" : "is-cover"}" src="${esc(it.icon || thumbSrc(it))}" alt=""${mediaBg(it.icon || thumbSrc(it))} onerror="this.src='/icon-192.png'">
        <div class="proj-title">
          <h1>${esc(it.name)}</h1>
          <p>${creatorLink(it)} · ${esc(catLabel(it.category))} · ${ratingText(it)}${it.rating && it.rating.count ? ` · <button type="button" class="link-btn" id="goto-reviews" style="font-weight:800">💬 ver comentários</button>` : ""}</p>
          ${badges(it)}
        </div>
      </div>
      <div class="actions proj-actions${hasDownload(it) ? " has-download" : ""}">
        <button class="btn" data-play="${it.id}">${actionLabel(it)} agora</button>
        ${hasDownload(it) ? `<button class="btn dl" data-download="${it.id}">Baixar/Instalar</button>` : ""}
        <button class="btn ghost" id="share-btn">Compartilhar</button>
      </div>
      <h2 class="sec proj-sec">Mídia</h2>
      ${media}
          <h2 class="sec proj-sec">Sobre ${it.type === "app" ? "o aplicativo" : "o jogo"}</h2>
        <p class="desc">${esc(it.desc || "Sem descrição.")}</p>
          <h2 class="sec proj-sec">Informações</h2>
        <div class="meta proj-meta">
          ${info("Desenvolvedor", creatorLink(it))}
          ${info("Categoria", esc(catLabel(it.category)))}
          ${info("Tipo", `${it.type === "app" ? "Aplicativo" : "Jogo"} · ${it.linkType === "apk" ? "APK" : it.linkType === "externo" ? "Externo" : "Web"}`)}
          ${hasDownload(it) ? info("Download", "Baixável / instalável no celular") : ""}
          ${info("Preço", esc(priceLabel(it)))}
          ${info("Versão", esc(it.version || "1.0.0"))}
          ${info("Última atualização", lastUpdate ? esc(fmtDate(lastUpdate)) : "")}
          ${info("Orientação", esc(it.orientation || ""))}
          ${info("Requisitos", esc(it.requirements || ""))}
        </div>
        ${renderReviewsSection(it)}
          <div style="margin-top:26px;border-top:1px solid var(--line);padding-top:18px">
          <button type="button" class="link-btn" id="report-toggle" style="color:var(--mut);font-size:13px">Reportar link quebrado</button>
          <form id="report-form" class="hidden" style="margin-top:14px">
            <div class="field"><label class="lb">O que aconteceu?</label>
            <textarea class="in" name="reason" required maxlength="500" placeholder="Ex.: o link não abre, abre outra coisa..."></textarea></div>
            <div class="field"><label class="lb">Seu contato <small>(opcional)</small></label><input class="in" name="contact" maxlength="200"></div>
            <button class="btn small" type="submit">Enviar reporte</button>
          </form>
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
async function afterAuth() {
  // Assinatura push existente passa a ser do criador que acabou de entrar.
  if (isStandalone()) syncPushSubscription().then(() => refreshPushState()).catch(() => {});
  if (state.user && state.user.notificationPreferences) state.notifPrefs = state.user.notificationPreferences;
  if (state.user && typeof state.user.unreadNotifications === "number") state.unread = state.user.unreadNotifications;
  await loadMyProjects().catch(() => {});
  await loadNotifications().catch(() => {});
}
// Carrossel de destaques: bolinhas sincronizadas + auto-play suave de 5s.
// Pausa ao tocar/arrastar/hover/foco e retoma depois; nunca com 1 item,
// com a aba oculta ou com movimento reduzido no aparelho.
function bindFeatCarousel() {
  if (window.__featTimer) { clearInterval(window.__featTimer); window.__featTimer = null; }
  if (window.__featResume) { clearTimeout(window.__featResume); window.__featResume = null; }
  const car = $("#feat-carousel");
  if (!car) return;
  const cards = [...car.querySelectorAll(".feat")];
  const dots = [...document.querySelectorAll("#feat-dots span")];
  if (cards.length < 2) return;
  const idxNow = () => {
    let best = 0, dist = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs((c.offsetLeft - 16) - car.scrollLeft);
      if (d < dist) { dist = d; best = i; }
    });
    return best;
  };
  const syncDots = () => {
    const i = idxNow();
    dots.forEach((d, j) => d.classList.toggle("on", j === i));
  };
  car.onscroll = syncDots;
  syncDots();
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let paused = false;
  const goNext = () => {
    if (paused || document.hidden || !car.isConnected) return;
    const next = cards[(idxNow() + 1) % cards.length];
    car.scrollTo({ left: next.offsetLeft - 16, behavior: "smooth" });
  };
  window.__featTimer = setInterval(goNext, 5000);
  const pause = () => {
    paused = true;
    if (window.__featResume) clearTimeout(window.__featResume);
    window.__featResume = setTimeout(() => { paused = false; }, 8000);
  };
  ["pointerdown", "touchstart", "wheel", "mouseenter", "focusin"].forEach((ev) =>
    car.addEventListener(ev, pause, { passive: true }));
  car.addEventListener("mouseleave", () => {
    if (window.__featResume) clearTimeout(window.__featResume);
    window.__featResume = setTimeout(() => { paused = false; }, 2000);
  });
}
function bindPortal() {
  bindFeatCarousel();
  const goCreator = async () => {
    state.menuOpen = false; state.modal = null;
    state.detail = null; state.devProfile = null; state.devUnavailable = false;
    if (location.pathname !== "/") history.pushState({}, "", "/");
    if (state.user) {
      // Sou criador logado abre Meus Projetos, não o formulário nem a
      // última aba usada.
      state.editing = null; state.submittedClaim = null; state.creatorFormOpen = false;
      state.creatorTab = "projetos"; state.view = "conta";
      window.scrollTo(0, 0);
      try { await loadMyProjects(); await loadNotifications(); } catch (e) {}
      renderPortal();
      return;
    }
    state.view = "enviar";
    window.scrollTo(0, 0);
    renderPortal();
  };
  const dotsBtn = $("#dots-btn");
  if (dotsBtn) dotsBtn.onclick = async (e) => {
    e.stopPropagation();
    state.menuOpen = !state.menuOpen;
    if (state.menuOpen) {
      await refreshPushState().catch(() => {});
      // Contagem de avaliações aprovadas do app sempre fresca no menu.
      loadAppReviews().then(() => { if (state.menuOpen) rerenderKeepScroll(); }).catch(() => {});
    }
    rerenderKeepScroll();
  };
  document.body.classList.toggle("menu-lock", !!state.menuOpen);
  const menuOverlay = $("#menu-overlay");
  if (menuOverlay) {
    menuOverlay.onclick = (e) => { if (e.target === menuOverlay) closeDotsMenu(); };
    // Arrastar a alça/cabeçalho para baixo fecha a gaveta.
    const sheet = $("#dots-menu");
    ["#menu-grab", "#menu-head"].forEach((sel) => {
      const handle = $(sel);
      if (!handle || !sheet) return;
      handle.addEventListener("pointerdown", (e) => {
        const startY = e.clientY;
        let dy = 0;
        sheet.style.animation = "none";
        sheet.style.transition = "none";
        const move = (ev) => {
          dy = Math.max(0, ev.clientY - startY);
          sheet.style.transform = `translateY(${dy}px)`;
        };
        const up = () => {
          document.removeEventListener("pointermove", move);
          document.removeEventListener("pointerup", up);
          document.removeEventListener("pointercancel", up);
          if (dy > 70) {
            sheet.style.transition = "transform .18s ease";
            sheet.style.transform = "translateY(110%)";
            setTimeout(() => { state.menuOpen = false; rerenderKeepScroll(); }, 180);
          } else {
            sheet.style.transition = "transform .22s ease";
            sheet.style.transform = "translateY(0)";
            setTimeout(() => { sheet.style.transition = ""; sheet.style.transform = ""; sheet.style.animation = ""; }, 230);
          }
        };
        document.addEventListener("pointermove", move);
        document.addEventListener("pointerup", up);
        document.addEventListener("pointercancel", up);
      });
    });
  }
  if (!window.__mundoMenuBound) {
    window.__mundoMenuBound = true;
    document.addEventListener("click", (e) => {
      if (state.menuOpen && !e.target.closest(".menu-wrap")) closeDotsMenu();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (state.menuOpen) closeDotsMenu();
      else if (state.modal) { state.modal = null; rerenderKeepScroll(); }
    });
  }
  const shareApp = async () => {
    const link = location.origin + "/";
    const text = "MUNDO APP — Descubra. Jogue. Explore. Um universo de jogos e aplicativos para você se divertir! Criado por Daniel.";
    if (navigator.share) {
      try { await navigator.share({ title: "MUNDO APP", text, url: link }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text + "\n" + link); toast("Link do MUNDO APP copiado! É só colar onde quiser."); }
    catch (e) { toast(link); }
  };
  document.querySelectorAll("[data-menu]").forEach((b) => b.onclick = async () => {
    const action = b.dataset.menu;
    if (action === "theme") {
      // Alterna o tema sem fechar a gaveta: o interruptor mostra o estado.
      setDark(!isDark());
      const sw = b.querySelector(".menu-switch");
      if (sw) sw.classList.toggle("on", isDark());
      const sub = b.querySelector("small");
      if (sub) sub.textContent = isDark() ? "Ativado · grafite confortável" : "Desativado · grafite confortável";
      toast(isDark() ? "Modo escuro suave ativado 🌙" : "Modo claro ativado ☀️");
      return;
    }
    state.menuOpen = false;
    if (action === "share") { rerenderKeepScroll(); shareApp(); return; }
    if (action === "copy") {
      rerenderKeepScroll();
      try { await navigator.clipboard.writeText(location.origin + "/"); toast("Link copiado! 🔗 " + location.origin); }
      catch (e) { toast(location.origin + "/"); }
      return;
    }
    if (action === "creator") { goCreator(); return; }
    if (action === "install") {
      if (installPrompt && !isIOS()) {
        rerenderKeepScroll();
        const ok = await tryInstall("");
        if (!ok) { state.modal = "install"; rerenderKeepScroll(); }
        return;
      }
      state.modal = "install"; rerenderKeepScroll(); return;
    }
    if (action === "push") {
      await refreshPushState().catch(() => {});
      state.modal = "push"; rerenderKeepScroll(); return;
    }
    if (action === "rate") {
      state.modal = "rate"; rerenderKeepScroll();
      loadAppReviews().then(() => { if (state.modal === "rate") rerenderKeepScroll(); })
        .catch((e) => toast(e.message));
      return;
    }
    if (action === "rules") { state.modal = "rules"; rerenderKeepScroll(); return; }
  });
  const modalClose = $("#modal-close");
  if (modalClose) modalClose.onclick = () => { state.modal = null; rerenderKeepScroll(); };
  const modalOverlay = $("#modal-overlay");
  if (modalOverlay) modalOverlay.onclick = (e) => {
    if (e.target === modalOverlay) { state.modal = null; rerenderKeepScroll(); }
  };
  const modalOk = $("#modal-ok");
  if (modalOk) modalOk.onclick = () => { state.modal = null; rerenderKeepScroll(); };
  const modalInstall = $("#modal-install");
  if (modalInstall) modalInstall.onclick = async () => {
    const ok = await tryInstall("");
    if (ok) { state.modal = null; rerenderKeepScroll(); }
    else toast("Se não abriu: três pontinhos do navegador → Instalar aplicativo.");
  };
  const modalGoInstall = $("#modal-go-install");
  if (modalGoInstall) modalGoInstall.onclick = async () => {
    if (installPrompt && !isIOS()) {
      const ok = await tryInstall("");
      if (ok) { state.modal = null; rerenderKeepScroll(); return; }
    }
    state.modal = "install"; rerenderKeepScroll();
  };
  const pushOnBtn = $("#modal-push-on");
  if (pushOnBtn) pushOnBtn.onclick = async () => {
    pushOnBtn.disabled = true;
    try {
      const audience = await enablePush();
      state.pushOn = true;
      toast(audience === "creator"
        ? "Notificações ativadas! Avisos dos seus projetos 🔔"
        : "Notificações ativadas! Novidades do catálogo 🔔");
      rerenderKeepScroll();
    } catch (e) {
      const box = $("#push-err");
      if (box) box.innerHTML = `<div class="err">${esc(e.message)}</div>`;
      pushOnBtn.disabled = false;
      refreshPushState().catch(() => {});
    }
  };
  const pushOffBtn = $("#modal-push-off");
  if (pushOffBtn) pushOffBtn.onclick = async () => {
    pushOffBtn.disabled = true;
    await disablePush().catch(() => {});
    state.pushOn = false;
    toast("Notificações desativadas neste aparelho.");
    rerenderKeepScroll();
  };
  document.querySelectorAll("[data-app-star]").forEach((b) => b.onclick = () => {
    state.appReviewStars = Number(b.dataset.appStar);
    document.querySelectorAll("[data-app-star]").forEach((x) =>
      x.classList.toggle("on", Number(x.dataset.appStar) <= state.appReviewStars));
    const label = $("#app-stars-label");
    if (label) label.textContent = state.appReviewStars + " de 5";
  });
  const appReviewForm = $("#app-review-form");
  if (appReviewForm) appReviewForm.onsubmit = async (e) => {
    e.preventDefault();
    const errBox = $("#app-review-err");
    if (!state.appReviewStars) {
      if (errBox) errBox.innerHTML = `<div class="err">Toque nas estrelas para dar sua nota.</div>`;
      return;
    }
    const fd = new FormData(appReviewForm);
    const btn = appReviewForm.querySelector("button[type=submit]"); btn.disabled = true;
    try {
      const r = await api("/api/app-reviews", { method: "POST", body: JSON.stringify({
        stars: state.appReviewStars, comment: fd.get("comment"),
        name: fd.get("name"), device: deviceId(),
      }) });
      await loadAppReviews().catch(() => {});
      toast(r.pending
        ? "Avaliação enviada! Entra para o público após aprovação do Daniel ⭐"
        : "Avaliação salva! ⭐");
      rerenderKeepScroll();
    } catch (err) {
      if (errBox) errBox.innerHTML = `<div class="err">${esc(err.message)}</div>`;
      btn.disabled = false;
    }
  };
  const appReviewDelete = $("#app-review-delete");
  if (appReviewDelete) appReviewDelete.onclick = async () => {
    if (!confirm("Excluir sua avaliação do MUNDO APP?")) return;
    try {
      await api("/api/app-reviews/delete", { method: "POST",
        body: JSON.stringify({ device: deviceId() }) });
      await loadAppReviews().catch(() => {});
      toast("Avaliação excluída.");
      rerenderKeepScroll();
    } catch (e) { toast(e.message); }
  };
  const goReg = $("#go-register"), goLogin = $("#go-login");
  if (goReg) goReg.onclick = () => { state.authMode = "register"; state.view = "conta"; renderPortal(); };
  if (goLogin) goLogin.onclick = () => { state.authMode = "login"; state.view = "conta"; renderPortal(); };
  document.querySelectorAll("[data-authmode]").forEach((b) => b.onclick = () => { state.authMode = b.dataset.authmode; renderPortal(); });
  const goMyProjects = $("#go-my-projects");
  if (goMyProjects) goMyProjects.onclick = async () => {
    state.submittedClaim = null; state.creatorTab = "projetos"; state.view = "conta";
    await loadMyProjects().catch(() => {}); window.scrollTo(0, 0); renderPortal();
  };
  document.querySelectorAll("[data-approval-dismiss]").forEach((b) => b.onclick = async () => {
    const id = b.dataset.approvalDismiss;
    const n = state.notifications.find((x) => x.id === id);
    if (n && !n.read) { n.read = true; state.unread = Math.max(0, state.unread - 1); }
    rerenderKeepScroll();
    try {
      const r = await api("/api/notifications/read", { method: "POST", body: JSON.stringify({ id }) });
      state.unread = r.unread || 0;
      rerenderKeepScroll();
    } catch (e) { /* sem internet: o aviso volta na próxima abertura */ }
  });
  document.querySelectorAll("[data-approval-open]").forEach((b) => b.onclick = async () => {
    const id = b.dataset.approvalOpen;
    if (!state.data || !state.data.items.some((i) => i.id === id))
      await loadCatalog().catch(() => {});
    state.view = "vitrine";
    openProject(id);
  });
  const creatorTabs = document.querySelector(".creator-tabs");
  if (creatorTabs) {
    creatorTabs.scrollLeft = state.creatorTabsScroll || 0;
    creatorTabs.onscroll = () => { state.creatorTabsScroll = creatorTabs.scrollLeft; };
    const activeTab = creatorTabs.querySelector("button.on");
    if (activeTab) {
      const target = Math.max(0, activeTab.offsetLeft - (creatorTabs.clientWidth - activeTab.offsetWidth) / 2);
      if (Math.abs(creatorTabs.scrollLeft - target) > 4)
        creatorTabs.scrollTo({ left: target, behavior: "smooth" });
    }
  }
  document.querySelectorAll("[data-creator-tab]").forEach((b) => b.onclick = async () => {
    const tab = b.dataset.creatorTab;
    if (tab === "cadastrar") { openCreatorForm(null); return; }
    state.creatorTab = tab;
    if (tab === "desempenho" || tab === "planos" || tab === "projetos") {
      try { await loadMyProjects(); } catch (e) {}
    }
    renderPortal();
  });
  document.querySelectorAll("[data-boost-plan]").forEach((b) => b.onclick = () => {
    state.boostPlan = b.dataset.boostPlan;
    state.boostRequestKey = null; state.boostWaFallback = "";
    renderPortal();
  });
  const boostProject = document.getElementById("boost-project");
  if (boostProject) boostProject.onchange = () => {
    state.boostProjectId = boostProject.value;
    state.boostRequestKey = null; state.boostWaFallback = "";
    renderPortal();
  };
  // Salva o pedido de destaque (comprovante anexado é opcional aqui: pode
  // ir pelo WhatsApp). Chave por seleção evita duplicar em toque repetido.
  async function saveBoostRequest(form) {
    const id = form.dataset.projectId;
    const proofEntry = state.proofImages[id] && state.proofImages[id].proof;
    if (proofEntry && proofEntry.busy)
      throw new Error("Aguarde o comprovante terminar de enviar.");
    if (!state.boostRequestKey)
      state.boostRequestKey = "bk-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
    const res = await api("/api/dev/project/featured-request", { method: "POST", body: JSON.stringify({
      id, plan: state.boostPlan, clientKey: state.boostRequestKey,
      pixProofImage: proofEntry ? proofEntry.url : "",
    }) });
    await loadMyProjects().catch(() => {});
    return res;
  }
  // Botão verde: 1) salva o pedido no ADM; 2) só então abre o WhatsApp com
  // a mensagem pronta. A janela abre no toque (anti-bloqueio de popup) e
  // navega após salvar; se o navegador bloquear, fica link visível.
  document.querySelectorAll("[data-boost-whatsapp]").forEach((btn) => btn.onclick = async () => {
    if (state.boostSending) return;
    const form = btn.closest(".featured-request-form");
    if (!form) return;
    const id = form.dataset.projectId;
    const errBox = document.getElementById("featured-err-" + id);
    const knownWa = String((state.data.settings || {}).whatsapp || "").replace(/\D/g, "");
    const popup = knownWa ? window.open("", "_blank") : null;
    state.boostSending = true;
    btn.disabled = true;
    const original = btn.textContent;
    btn.textContent = "Salvando pedido…";
    try {
      const res = await saveBoostRequest(form);
      const o = res.order || {};
      const digits = String(o.whatsapp || state.data.settings.whatsapp || "").replace(/\D/g, "");
      if (!digits) throw new Error("WhatsApp da administração ainda não configurado. Seu pedido já ficou salvo aguardando aprovação manual.");
      const valor = o.price ? (/^r\$/i.test(o.price) ? o.price : "R$ " + o.price) : "valor a combinar";
      const msg = "Olá! Quero impulsionar meu projeto \"" + (o.projectName || "") + "\" no MUNDO APP.\n" +
        "Plano: Destaque " + (o.plan === "d30" ? "30" : "7") + " dias\n" +
        "Valor: " + valor + "\n" +
        "Pedido: " + (o.id || "") + "\n" +
        "E-mail da minha conta: " + (o.email || state.user.email) + "\n" +
        "Segue o comprovante do pagamento logo abaixo para conferência. Obrigado!";
      const url = "https://wa.me/" + digits + "?text=" + encodeURIComponent(msg);
      toast("Pedido " + (o.id || "") + " salvo! Abrindo o WhatsApp…");
      if (popup && !popup.closed) {
        state.boostWaFallback = "";
        try { popup.opener = null; } catch (e) {}
        popup.location.href = url;
      } else {
        // Popup bloqueado: link discreto de reserva, só neste caso.
        state.boostWaFallback = url;
      }
      renderPortal();
    } catch (err) {
      if (popup && !popup.closed) popup.close();
      state.boostWaFallback = "";
      if (errBox) errBox.innerHTML = `<div class="err">${esc(err.message)}</div>`;
      btn.disabled = false;
      btn.textContent = original;
    } finally { state.boostSending = false; }
  });
  document.querySelectorAll("[data-reply-open]").forEach((b) => b.onclick = () => {
    state.replyFor = state.replyFor === b.dataset.replyOpen ? null : b.dataset.replyOpen;
    renderPortal();
  });
  document.querySelectorAll(".reply-form").forEach((form) => form.onsubmit = async (e) => {
    e.preventDefault();
    const reviewId = form.dataset.reviewId;
    const fd = new FormData(form);
    const errBox = document.getElementById("reply-err-" + reviewId);
    const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
    try {
      await api("/api/dev/review/reply", { method: "POST", body: JSON.stringify({
        reviewId, text: fd.get("text"),
      }) });
      state.replyFor = null;
      await loadMyProjects().catch(() => {});
      toast("Resposta publicada na página do projeto.");
      renderPortal();
    } catch (err) {
      if (errBox) errBox.innerHTML = `<div class="err">${esc(err.message)}</div>`;
      btn.disabled = false;
    }
  });
  document.querySelectorAll("[data-reply-delete]").forEach((b) => b.onclick = async () => {
    if (!confirm("Excluir sua resposta a este comentário?")) return;
    try {
      await api("/api/dev/review/reply/delete", { method: "POST", body: JSON.stringify({ reviewId: b.dataset.replyDelete }) });
      state.replyFor = null;
      await loadMyProjects().catch(() => {});
      toast("Resposta excluída.");
      renderPortal();
    } catch (err) { toast(err.message); }
  });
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
      // Login, cadastro novo e recuperação caem em Meus Projetos.
      state.editing = null; state.submittedClaim = null; state.creatorFormOpen = false;
      state.creatorTab = "projetos";
      state.view = "conta";
      await afterAuth();
      if (r.recoveryCode) state.recoveryCode = r.recoveryCode;
      toast(state.pendingClaimCode
        ? "Conta pronta! Agora associe seu projeto com o código aqui na Área do criador."
        : mode === "register" ? "Conta criada! Bem-vindo ao MUNDO APP." : "Bem-vindo de volta!");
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
  if (codeSaved) codeSaved.onclick = () => {
    state.recoveryCode = null; state.editing = null; state.submittedClaim = null;
    state.creatorFormOpen = false; state.creatorTab = "projetos"; state.view = "conta";
    window.scrollTo(0, 0); renderPortal();
  };
  const trackForm = $("#track-form");
  if (trackForm) trackForm.onsubmit = async (e) => {
    e.preventDefault();
    const code = String(new FormData(trackForm).get("code") || "").trim().toUpperCase();
    state.trackCode = code;
    try {
      state.trackResult = await api("/api/submit/status", { method: "POST", body: JSON.stringify({ code }) });
      state.trackError = "";
    } catch (err) { state.trackResult = null; state.trackError = err.message; }
    renderPortal();
  };
  const copyClaim = $("#copy-claim");
  if (copyClaim) copyClaim.onclick = async () => {
    const code = state.submittedClaim ? state.submittedClaim.code : "";
    try { await navigator.clipboard.writeText(code); toast("Código copiado! Guarde num lugar seguro."); }
    catch (e) { toast(code); }
  };
  const sendAnother = $("#send-another");
  if (sendAnother) sendAnother.onclick = () => openCreatorForm(null);
  const claimForm = $("#claim-form");
  if (claimForm) claimForm.onsubmit = async (e) => {
    e.preventDefault();
    const code = String(new FormData(claimForm).get("code") || "").trim().toUpperCase();
    try {
      const r = await api("/api/dev/claim", { method: "POST", body: JSON.stringify({ code }) });
      state.pendingClaimCode = "";
      await loadMyProjects().catch(() => {});
      toast(`"${r.name}" associado à sua conta! Ele está em Meus projetos.`);
      renderPortal();
    } catch (err) {
      $("#claim-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
    }
  };
  const newProj = $("#new-project");
  if (newProj) newProj.onclick = () => openCreatorForm(null);
  const logoutCreator = async (toLogin) => {
    // Antes de sair, o aparelho volta a visitante no push (sem vazar aviso).
    const sub = await currentPushSubscription().catch(() => null);
    if (sub) await api("/api/push/unbind", { method: "POST",
      body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
    await api("/api/auth/logout", { method: "POST", body: "{}" }).catch(() => {});
    state.user = null; state.myProjects = []; state.dashboard = null; state.performance = null; state.notifications = []; state.unread = 0; state.creatorTab = "projetos"; state.notifOpen = false; state.notifPrefs = null; state.historyFor = null; state.editing = null; state.submittedClaim = null; state.creatorFormOpen = false;
    state.myProfile = null; state.profileFormOpen = false;
    if (state.data && state.data.settings) delete state.data.settings.pixKey; delete state.data.settings.whatsapp;
    // Sessão encerrada no servidor: o Voltar do celular não reabre o formulário.
    history.replaceState({ mundo: "creator-gate" }, "", "/");
    if (toLogin) { state.authMode = "login"; state.view = "conta"; }
    else state.view = "enviar";
    window.scrollTo(0, 0);
    toast("Você saiu da sua conta.");
    renderPortal();
  };
  const logoutDev = $("#logout-dev");
  if (logoutDev) logoutDev.onclick = () => logoutCreator(false);
  const formBackPanel = $("#form-back-panel");
  if (formBackPanel) formBackPanel.onclick = () => backFromCreatorForm("projetos");
  const formMyProjects = $("#form-my-projects");
  if (formMyProjects) formMyProjects.onclick = () => backFromCreatorForm("projetos");
  const formLogout = $("#form-logout");
  if (formLogout) formLogout.onclick = () => logoutCreator(true);
  document.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => {
    openCreatorForm(state.myProjects.find((i) => i.id === b.dataset.edit) || null);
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
  if (cancelEdit) cancelEdit.onclick = () => backFromCreatorForm("projetos");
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
    state.menuOpen = false; state.modal = null; state.detail = null; state.detailUnavailable = false; state.devProfile = null; state.devUnavailable = false;
    if (location.pathname !== "/") history.pushState({}, "", "/");
    if (b.dataset.view === "enviar" && state.user) {
      // Enviar já logado abre Meus Projetos; o formulário só pelo botão
      // + Cadastrar Jogo ou App ou pela aba Cadastrar Jogo ou App.
      openCreatorHome();
      return;
    }
    state.view = b.dataset.view;
    if (state.view === "enviar") { state.editing = null; state.creatorFormOpen = false; }
    window.scrollTo(0, 0); renderPortal();
  });
  document.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { state.category = b.dataset.cat; state.view = "vitrine"; window.scrollTo(0, 0); renderPortal(); });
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
  document.querySelectorAll("[data-download]").forEach((b) => b.onclick = (e) => {
    e.stopPropagation();
    const it = state.data.items.find((i) => i.id === b.dataset.download);
    if (it && hasDownload(it) && openDownload(it)) trackEvent(it, "click");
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
    const text = `${name} no MUNDO APP — jogos e aplicativos para descobrir. Descubra. Jogue. Explore.`;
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
    bindImageUploads(profileForm);
    profileForm.onsubmit = async (e) => {
      e.preventDefault();
      try {
        if (uploadsBusy(uploadStore("profile"))) throw new Error("Aguarde a foto ou a capa terminar de enviar.");
        const r = await api("/api/dev/profile", { method: "POST",
          body: JSON.stringify(profilePayloadFromForm(profileForm)) });
        state.myProfile = r.profile;
        if (state.user) { state.user.profileName = r.profile.displayName; state.user.profileSlug = r.profile.slug; }
        state.profileFormOpen = false; state.profileImages.profile = null;
        await loadCatalog().catch(() => {});
        toast("Perfil público salvo! 👤");
        rerenderKeepScroll();
      } catch (err) {
        $("#profile-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
      }
    };
  }
  const passwordForm = $("#password-form");
  if (passwordForm) passwordForm.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(passwordForm);
    const errBox = $("#password-err");
    if (fd.get("newPassword") !== fd.get("confirmPassword")) {
      errBox.innerHTML = `<div class="err">As senhas novas não são iguais. Confira com o olhinho.</div>`;
      return;
    }
    try {
      await api("/api/dev/password", { method: "POST", body: JSON.stringify({
        currentPassword: fd.get("currentPassword"), newPassword: fd.get("newPassword") }) });
      passwordForm.reset();
      errBox.innerHTML = `<div class="note">✅ Senha trocada com sucesso! Use a nova senha no próximo login.</div>`;
      toast("Senha trocada com sucesso! 🔒");
    } catch (err) {
      errBox.innerHTML = `<div class="err">${esc(err.message)}</div>`;
    }
  };
  const close = $("#detail-close");
  if (close) close.onclick = () => closeProject();
  const gotoReviews = $("#goto-reviews");
  if (gotoReviews) gotoReviews.onclick = () => {
    const sec = $("#reviews-sec");
    if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const unavBack = $("#unavailable-back");
  if (unavBack) unavBack.onclick = () => closeProject();
  document.querySelectorAll("[data-lightbox]").forEach((img) => img.onclick = () => {
    state.lightbox = img.dataset.lightbox; renderPortal();
  });
  const lb = $("#lightbox");
  if (lb) lb.onclick = () => { state.lightbox = null; renderPortal(); };
  const mediaCarousel = $("#media-carousel");
  if (mediaCarousel) {
    const shell = $("#media-shell");
    const slides = [...mediaCarousel.querySelectorAll(".media-slide")];
    const dots = [...document.querySelectorAll("#media-dots button")];
    let active = 0, raf = 0, resizeTimer = 0;
    // Sem corte em nenhuma proporção: panorâmica até 5:1 e vertical
    // extrema até 1:5 mantêm o quadro na proporção real da mídia;
    // só largura/altura máximas limitam o tamanho, nunca distorcem.
    const clampRatio = (r) => Math.min(5, Math.max(0.2, r || 1.9048));
    const ratioOf = (slide) => clampRatio(parseFloat(slide.dataset.ratio));
    const centerLeft = (slide) => slide.offsetLeft - (mediaCarousel.clientWidth - slide.offsetWidth) / 2;
    const layout = (recenter) => {
      const cw = mediaCarousel.clientWidth;
      if (!cw || !slides.length) return;
      const maxH = Math.min(window.innerHeight * 0.68, 620);
      const maxW = cw * (slides.length > 1 ? 0.88 : 1);
      slides.forEach((slide) => {
        const r = ratioOf(slide);
        const w = Math.min(maxW, maxH * r);
        slide.style.width = w + "px";
        slide.style.height = (w / r) + "px";
      });
      mediaCarousel.style.paddingLeft = Math.max(0, (cw - slides[0].offsetWidth) / 2) + "px";
      mediaCarousel.style.paddingRight = Math.max(0, (cw - slides[slides.length - 1].offsetWidth) / 2) + "px";
      if (shell) shell.style.height = (slides[active].offsetHeight + 14) + "px";
      if (recenter) mediaCarousel.scrollLeft = centerLeft(slides[active]);
    };
    const setActive = (idx) => {
      if (idx === active) return;
      active = idx;
      dots.forEach((d, i) => d.classList.toggle("on", i === active));
      if (shell) shell.style.height = (slides[active].offsetHeight + 14) + "px";
      slides.forEach((slide, i) => {
        if (i !== active) slide.querySelectorAll("video").forEach((v) => { if (!v.paused) v.pause(); });
      });
    };
    mediaCarousel.onscroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const center = mediaCarousel.scrollLeft + mediaCarousel.clientWidth / 2;
        let best = 0, bestDist = Infinity;
        slides.forEach((slide, i) => {
          const dist = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
          if (dist < bestDist) { bestDist = dist; best = i; }
        });
        setActive(best);
      });
    };
    dots.forEach((dot, i) => dot.onclick = () =>
      mediaCarousel.scrollTo({ left: centerLeft(slides[i]), behavior: "smooth" }));
    const onRatio = (slide, r) => {
      if (!r || !isFinite(r)) return;
      const wasCentered = Math.abs(mediaCarousel.scrollLeft - centerLeft(slide)) < 4;
      slide.dataset.ratio = String(clampRatio(r));
      slide.style.setProperty("--ratio", slide.dataset.ratio);
      layout(wasCentered);
    };
    slides.forEach((slide) => {
      const img = slide.querySelector(":scope > img");
      if (img) {
        const apply = () => { if (img.naturalWidth) onRatio(slide, img.naturalWidth / img.naturalHeight); };
        if (img.complete && img.naturalWidth) apply(); else img.addEventListener("load", apply);
      }
      const video = slide.querySelector("video");
      if (video) {
        const apply = () => { if (video.videoWidth) onRatio(slide, video.videoWidth / video.videoHeight); };
        if (video.readyState >= 1 && video.videoWidth) apply();
        else video.addEventListener("loadedmetadata", apply);
      }
    });
    mediaCarousel.querySelectorAll(".media-play").forEach((btn) => btn.onclick = () => {
      const slide = btn.closest(".media-slide");
      const mediaEl = slide && slide.querySelector("video, iframe");
      if (!mediaEl) return;
      if (mediaEl.tagName === "IFRAME" && !mediaEl.src) mediaEl.src = mediaEl.dataset.lazySrc;
      btn.classList.add("hidden");
      const posterEl = slide.querySelector(".media-poster");
      if (posterEl) posterEl.classList.add("hidden");
      if (mediaEl.tagName === "VIDEO") {
        mediaEl.controls = true;
        mediaEl.play().catch(() => {});
      }
    });
    if (window.__mediaResize) window.removeEventListener("resize", window.__mediaResize);
    window.__mediaResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { if (document.body.contains(mediaCarousel)) layout(true); }, 120);
    };
    window.addEventListener("resize", window.__mediaResize);
    layout(true);
  }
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
      const name = fd.get("name");
      if (name) try { localStorage.setItem("mundo_review_name", String(name).trim()); } catch (e) {}
      await api("/api/review", { method: "POST", body: JSON.stringify({
        id: state.detail.id, stars: state.reviewStars, comment: fd.get("comment"),
        name, device: deviceId() }) });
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
      await api("/api/review/delete", { method: "POST", body: JSON.stringify({ reviewId: state.reviews.my.id, device: deviceId() }) });
      state.reviewStars = 0;
      await refreshAfterReview("Sua avaliação foi excluída.");
    } catch (e) { toast(e.message); }
  };
  document.querySelectorAll("[data-report-review]").forEach((b) => b.onclick = () => {
    state.reportFor = b.dataset.reportReview; rerenderDetail();
  });
  document.querySelectorAll("[data-report-reply]").forEach((b) => b.onclick = () => {
    state.reportFor = b.dataset.reportReply + ":reply"; rerenderDetail();
  });
  document.querySelectorAll("[data-report-cancel]").forEach((b) => b.onclick = () => {
    state.reportFor = null; rerenderDetail();
  });
  document.querySelectorAll(".report-review-form").forEach((f) => f.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    try {
      await api("/api/review/report", { method: "POST", body: JSON.stringify({
        reviewId: f.dataset.reviewId, target: f.dataset.target || "comment", reason: fd.get("reason"), device: deviceId(),
        name: localStorage.getItem("mundo_review_name") || "" }) });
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
  bindImageUploads(document);
  document.querySelectorAll("[data-copy-text]").forEach((b) => b.onclick = async () => {
    try { await navigator.clipboard.writeText(b.dataset.copyText); toast("Copiado!"); }
    catch (e) { toast(b.dataset.copyText); }
  });
  const sf = $("#send-form");
  if (sf) {
    let type = sf.dataset.type || "jogo";
    let downloadable = type === "app" && !!(state.editing && state.editing.downloadable);
    const dlBlock = sf.querySelector("#downloadable-block");
    const dlField = sf.querySelector("#download-link-field");
    const syncDownloadable = () => {
      if (dlBlock) dlBlock.hidden = type !== "app";
      if (type !== "app") downloadable = false;
      sf.querySelectorAll("[data-downloadable]").forEach((x) => {
        const on = (x.dataset.downloadable === "sim") === downloadable;
        x.classList.toggle("on", on);
        x.setAttribute("aria-checked", on ? "true" : "false");
      });
      if (dlField) dlField.hidden = !(type === "app" && downloadable);
    };
    sf.querySelectorAll("[data-type]").forEach((b) => b.onclick = () => {
      type = b.dataset.type;
      sf.querySelectorAll("[data-type]").forEach((x) => x.classList.toggle("on", x === b));
      syncDownloadable();
    });
    sf.querySelectorAll("[data-downloadable]").forEach((b) => b.onclick = () => {
      downloadable = b.dataset.downloadable === "sim";
      sf.querySelectorAll("[data-downloadable]").forEach((x) => {
        x.classList.toggle("on", x === b);
        x.setAttribute("aria-checked", x === b ? "true" : "false");
      });
      if (dlField) dlField.hidden = !downloadable;
    });
    sf.onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(sf);
      const imgs = ensureFormImages(state.editing);
      if (uploadsBusy(imgs)) {
        $("#send-err").innerHTML = `<div class="err">Aguarde a imagem/vídeo terminar de enviar e toque de novo.</div>`;
        return;
      }
      if (!imgs.cover || !imgs.cover.url) {
        $("#send-err").innerHTML = `<div class="err">Escolha a imagem de capa na galeria do celular.</div>`;
        window.scrollTo(0, 0);
        return;
      }
      // Galeria opcional (0 a 5): nunca bloqueia o envio.
      const payload = {
        type,
        name: fd.get("name"), creator: fd.get("creator"), category: fd.get("category"), version: fd.get("version"),
        desc: fd.get("desc"), cover: imgs.cover.url,
        icon: imgs.icon ? imgs.icon.url : "",
        video: imgs.video && imgs.video.legacy ? imgs.video.legacy : "",
        videoUpload: imgs.video && imgs.video.url ? imgs.video.url : "",
        gallery: imgs.gallery.map((e) => e.url).filter(Boolean),
        link: fd.get("link"), linkType: fd.get("linkType"),
        downloadable: type === "app" && downloadable, downloadLink: type === "app" && downloadable ? fd.get("downloadLink") : "",
        orientation: fd.get("orientation"), requirements: fd.get("requirements"),
        contact: fd.get("contact"), website: fd.get("website"),
      };
      try {
        const editId = sf.dataset.editId;
        const r = await api(editId ? "/api/dev/project/update" : "/api/submit",
          { method: "POST", body: JSON.stringify(editId ? { ...payload, id: editId } : payload) });
        state.editing = null;
        state.creatorFormOpen = false;
        await loadMyProjects().catch(() => {});
        await loadCatalog().catch(() => {});
        // O formulário enviado sai do histórico: Voltar do celular não o reabre.
        history.replaceState({ mundo: "creator-panel" }, "", "/");
        if (!editId || r.resubmitted || r.backToPending) {
          // Confirmação pós-envio (cadastro novo, reenvio após correção ou
          // edição que voltou para análise): card com capa, nome e status
          // Pendente em destaque. Código de acompanhamento, quando existe,
          // continua aparecendo uma única vez dentro do card.
          state.submittedClaim = {
            code: !editId && r.claimCode ? r.claimCode : "",
            name: payload.name, cover: payload.cover,
            resubmitted: !!r.resubmitted,
          };
          state.creatorTab = "projetos";
          state.view = "enviar";
          window.scrollTo(0, 0); renderPortal();
          return;
        }
        state.creatorTab = "projetos";
        state.view = "conta";
        toast("Alterações salvas!");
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
  try { localStorage.removeItem("mundo_fav_cats"); } catch (e) {}
  $("#app").innerHTML = `<div class="wrap" style="padding-top:60px;text-align:center;color:var(--mut)">Carregando o MUNDO APP...</div>`;
  try {
    await loadCatalog();
    // Vitrine pinta primeiro; conta/avisos/push carregam depois, sem
    // travar a abertura para visitante nem para criador.
    const itemId = routeProjectId();
    const devSlug = routeDevSlug();
    renderPortal();
    startCatalogWatch();
    if (devSlug) openDevProfile(devSlug, false);
    else if (itemId) openProject(itemId, false);
    (async () => {
      try {
        const me = await api("/api/auth/me");
        state.user = me.user;
        if (state.user && state.user.notificationPreferences) state.notifPrefs = state.user.notificationPreferences;
        if (state.user && typeof state.user.unreadNotifications === "number") state.unread = state.user.unreadNotifications;
        if (state.user) { await loadMyProjects(); await loadNotifications().catch(() => {}); }
        if (isStandalone()) syncPushSubscription().then(() => refreshPushState()).catch(() => {});
        refreshPushState().catch(() => {});
        if (state.user && !state.detail && !state.devProfile) rerenderKeepScroll();
      } catch (e) { state.user = null; }
    })();
  } catch (e) {
    $("#app").innerHTML = `<div class="wrap" style="padding-top:60px"><div class="err">Não consegui carregar o MUNDO APP agora. Confira sua internet e <a href="/">toque para tentar de novo</a>.</div></div>`;
  }
}

/* ================= ADM PORTAL ================= */
const adm = { tab: "inicio", data: null, recovery: null, search: "", editing: null, images: null, ratingsFor: null, analyzing: null, manageFor: null, profileFormOpen: false,
  statsPeriod: "30", statsGranularity: "day", statsData: null, statsLoading: false, statsError: "", statsBucket: null, tabsScroll: 0, tabsCenter: true };
const ADM_TABS = [
  ["inicio", "Início"], ["estatisticas", "Estatísticas"], ["pendente", "Pendente"], ["correcao", "Em correção"], ["aprovado", "Aprovado"], ["destaque", "Destaque Ativo"],
  ["pausado", "Pausado"], ["rejeitados", "Rejeitados"], ["todos", "Todos"], ["pedidos-pix", "Pedidos Pix"],
  ["reportes", "Reportes"], ["comentarios", "Comentários"], ["avaliacoes-app", "Avaliações do app"], ["comunicados", "Comunicados"], ["desenvolvedores", "Desenvolvedores"], ["ajustes", "Ajustes"],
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
function fmtDateShort(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}
function featuredBadge(it) {
  if (!it.sponsored) return '<span class="status featured-editorial">⭐ Destaque Editorial</span>';
  const plan = (it.featuredRequest && it.featuredRequest.plan) || it.plan;
  const dias = plan === "d30" ? 30 : plan === "d7" ? 7 : null;
  const partes = ["⭐ Destaque Pago"];
  if (dias) partes.push(dias + " dias");
  if (it.featuredUntil) partes.push("até " + fmtDateShort(it.featuredUntil));
  return `<span class="status featured-paid">${partes.join(" · ")}</span>`;
}
function fmtDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("pt-BR");
}
function fmtDateTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
function pixProofHtml(it) {
  const parts = [];
  if (it.pixProof) parts.push(/^https?:\/\//.test(it.pixProof)
    ? `<a href="${esc(it.pixProof)}" target="_blank" rel="noopener">${esc(it.pixProof)}</a>` : esc(it.pixProof));
  if (it.pixProofImage) parts.push(/\.pdf($|\?)/i.test(it.pixProofImage)
    ? `<a href="${esc(it.pixProofImage)}" target="_blank" rel="noopener">📄 Abrir comprovante em PDF</a>`
    : `<a href="${esc(it.pixProofImage)}" target="_blank" rel="noopener"><img src="${esc(it.pixProofImage)}" alt="Comprovante do Pix" style="display:block;max-width:220px;width:100%;border-radius:12px;margin-top:8px;border:1px solid var(--line)"></a>`);
  return parts.length ? parts.join("<br>") : "—";
}
function admManageDrawer(it) {
  return `<div class="adm-drawer">
    ${it.plan !== "base" && !it.pixConfirmed ? `<button class="btn small ghost" data-act="confirmPix" data-id="${it.id}">Confirmar Pix recebido</button>` : ""}
    ${it.status === "approved" && !it.paused ? `<button class="btn small gray" data-act="pause" data-id="${it.id}">Pausar link quebrado</button>` : ""}
    ${it.paused && it.status === "approved" ? `<button class="btn small" data-act="unpause" data-id="${it.id}">Reativar</button>` : ""}
    ${it.status === "approved" ? `
      <button class="btn small ghost" data-act="feature7" data-id="${it.id}">Destaque 7 dias</button>
      <button class="btn small ghost" data-act="feature30" data-id="${it.id}">Destaque 30 dias</button>
      <button class="btn small ghost" data-act="featureEditorial" data-id="${it.id}">Destaque editorial</button>
      ${it.featuredActive ? `<button class="btn small gray" data-act="unfeature" data-id="${it.id}">Tirar destaque</button>` : ""}
      <button class="btn small ${it.tested ? "" : "gray"}" data-act="tested" data-id="${it.id}" data-v="${it.tested ? "0" : "1"}">${it.tested ? "Testado pelo MUNDO APP ✓" : "Marcar Testado pelo MUNDO APP"}</button>` : ""}
    <button class="btn small ghost" data-ratings="${it.id}">Avaliações (${it.rating ? it.rating.count : 0})</button>
    <button class="btn small danger" data-act="delete" data-id="${it.id}">Excluir</button>
  </div>`;
}
function admCard(it) {
  const pixPendente = it.featuredRequest && it.featuredRequest.status === "aguardando_confirmacao_pix";
  return `<div class="adm-card">
    <div class="rowcard">
      ${thumbImg(it)}
      <div class="tt"><b>${esc(it.name)}</b><span>${esc(it.creator)} · ${esc(catLabel(it.category))} · ${ratingText(it)}</span>${badges(it)}</div>
      ${adm.tab === "destaque" && it.featuredActive ? featuredBadge(it) : statusBadge(it)}
    </div>
    <div class="adm-meta">
      ${it.ownerName ? `<span>👤 ${esc(it.ownerName)}</span>` : ""}
      <span>v${esc(it.version || "1.0.0")}</span>
      <span>👁 ${it.stats ? it.stats.views : 0}</span>
      <span>🖱 ${it.stats ? it.stats.clicks : 0}</span>
      <span>${fmtDate(it.createdAt)}</span>
      ${it.featuredActive && adm.tab !== "destaque" ? `<span class="ck-badge paid">⭐ ${it.sponsored ? "Patrocinado até " + fmtDate(it.featuredUntil) : "Destaque editorial"}</span>` : ""}
      ${adm.tab === "destaque" && it.sponsored && it.featuredUntil ? `<span>Validade até ${fmtDate(it.featuredUntil)} · faltam ${Math.max(0, Math.ceil((new Date(it.featuredUntil) - Date.now()) / 86400000))} dia(s)</span>` : ""}
      ${pixPendente ? `<span class="ck-badge wait">⏳ Pedido Pix ${esc(it.featuredRequest.orderId || "")} aguardando</span>` : ""}
    </div>
    ${it.decision && it.decision.reason && (it.status === "changes_requested" || it.status === "rejected")
      ? `<div class="decision-box ${it.status === "rejected" ? "rejected" : ""}"><b>${it.status === "rejected" ? "Motivo da recusa" : "Alterações solicitadas"}:</b> ${esc(it.decision.reason)}</div>` : ""}
    <div class="adm-btns">
      <button class="btn small" data-analyze="${it.id}">🔎 Analisar projeto</button>
      <button class="btn small ghost" data-edit-adm="${it.id}">Editar projeto</button>
      <button class="btn small gray" data-manage="${it.id}" aria-expanded="${adm.manageFor === it.id}">${adm.manageFor === it.id ? "Fechar ▴" : "Gerenciar ▾"}</button>
    </div>
    ${adm.manageFor === it.id ? admManageDrawer(it) : ""}
    ${adm.ratingsFor === it.id ? ratingsPanel(it) : ""}
  </div>`;
}
function pixOrderStatus(it) {
  const r = it.featuredRequest;
  if (r && r.status === "aguardando_confirmacao_pix") return ["⏳ Pendente", "pending"];
  if (r && r.status === "recusado") return ["✕ Recusado", "rejected"];
  if (it.sponsored && it.featuredActive) return ["⭐ Ativo", "approved"];
  if (it.sponsored || (r && r.status === "ativo")) return ["Expirado", "paused"];
  return ["—", "paused"];
}
function pixOrders(items) {
  return items.filter((i) => i.featuredRequest || i.sponsored)
    .slice().sort((a, b) => {
      const rank = (x) => x.featuredRequest && x.featuredRequest.status === "aguardando_confirmacao_pix" ? 0
        : x.sponsored && x.featuredActive ? 1 : 2;
      return rank(a) - rank(b) ||
        String((b.featuredRequest || {}).requestedAt || b.createdAt || "").localeCompare(String((a.featuredRequest || {}).requestedAt || a.createdAt || ""));
    });
}
function pixOrderCard(it) {
  const r = it.featuredRequest || {};
  const [label, cls] = pixOrderStatus(it);
  const pendente = r.status === "aguardando_confirmacao_pix";
  const proof = r.pixProofImage || it.pixProofImage || "";
  const proofHtml = proof
    ? `<a class="btn small ghost" href="${esc(proof)}" target="_blank" rel="noopener" style="text-decoration:none">🧾 Ver comprovante</a>`
    : `<span class="ck-badge base">Sem comprovante anexado</span>`;
  return `<div class="adm-card pix-order">
    <div class="rowcard">
      ${thumbImg(it)}
      <div class="tt"><b>${esc(it.name)}</b><span>${esc(r.orderId || "Pedido antigo")} · Destaque ${(r.plan || it.plan) === "d30" ? "30" : "7"} dias · ${r.price ? "R$ " + esc(r.price) : "valor a combinar"}</span>
      <span>${esc(it.ownerName || it.creator)}${r.email || it.ownerEmail ? " · " + esc(r.email || it.ownerEmail) : ""}</span></div>
      <span class="status ${cls}">${label}</span>
    </div>
    <div class="adm-meta">
      <span>Pedido em ${fmtDateTime(r.requestedAt || it.createdAt)}</span>
      ${it.sponsored && it.featuredUntil ? `<span>Validade: ${fmtDate(it.featuredActivatedAt || r.activatedAt)} → ${fmtDate(it.featuredUntil)}</span>` : ""}
      ${r.status === "recusado" && r.rejectReason ? `<span>Motivo: ${esc(r.rejectReason)}</span>` : ""}
    </div>
    <div class="adm-btns">
      ${proofHtml}
      ${pendente ? `<button class="btn small ok" data-pix-approve="${it.id}">✓ Aprovar e Ativar</button>
      <button class="btn small danger" data-pix-reject="${it.id}">✕ Recusar</button>` : ""}
    </div>
  </div>`;
}
function admReviewCard(r, showProject) {
  const hidden = r.status === "hidden";
  const pending = r.status === "pending";
  const rejected = r.status === "rejected";
  return `<div class="adm-card">
    <div style="display:flex;align-items:flex-start;gap:10px;flex-wrap:wrap">
      <b style="flex:1;min-width:0">${esc(r.authorName)}</b>
      ${starsRow(r.stars)}
      ${pending ? '<span class="status pending">Pendente · aguardando aprovação</span>' : rejected ? '<span class="status rejected">Recusada</span>' : hidden ? '<span class="status rejected">Oculto</span>' : '<span class="status approved">Visível</span>'}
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
    ${r.reply ? `<div class="creator-reply">
      <b>Resposta do criador · ${esc(r.reply.authorName)}</b>
      ${r.reply.status === "hidden" ? ' <span class="status rejected">Oculta</span>' : ' <span class="status approved">Visível</span>'}
      ${r.reply.reports && r.reply.reports.length ? ` <span class="status pending">${r.reply.reports.length} denúncia(s)</span>` : ""}
      <p>${esc(r.reply.text)}</p>
      <small>${fmtDateTime(r.reply.createdAt)}${r.reply.edited ? " · editada em " + fmtDateTime(r.reply.updatedAt) : ""}</small>
      ${r.reply.reports && r.reply.reports.length ? `<div class="decision-box"><b>Denúncias da resposta:</b>${r.reply.reports.map((x) =>
        `<br>• ${esc(x.reason)}${x.userName ? " — por " + esc(x.userName) : ""} (${fmtDateTime(x.createdAt)})`).join("")}</div>` : ""}
      <div class="adm-btns">
        ${r.reply.status === "hidden"
          ? `<button class="btn small" data-review-mod="showReply" data-review-id="${r.id}">Reexibir resposta</button>`
          : `<button class="btn small warn" data-review-mod="hideReply" data-review-id="${r.id}">Ocultar resposta</button>`}
        ${r.reply.reports && r.reply.reports.length && r.reply.status !== "hidden" ? `<button class="btn small ghost" data-review-mod="dismissReplyReports" data-review-id="${r.id}">Descartar denúncias da resposta</button>` : ""}
        <button class="btn small danger" data-review-mod="removeReply" data-review-id="${r.id}">Remover resposta</button>
      </div>
    </div>` : ""}
    <div class="adm-btns">
      ${pending ? `<button class="btn small" data-review-mod="approve" data-review-id="${r.id}">Aprovar e publicar</button>
      <button class="btn small danger" data-review-mod="reject" data-review-id="${r.id}">Recusar</button>` : ""}
      ${hidden || rejected
        ? `<button class="btn small" data-review-mod="show" data-review-id="${r.id}">Reexibir comentário</button>`
        : pending ? "" : `<button class="btn small warn" data-review-mod="hide" data-review-id="${r.id}">Ocultar comentário</button>`}
      ${r.reports.length && !hidden ? `<button class="btn small ghost" data-review-mod="dismissReports" data-review-id="${r.id}">Descartar denúncias</button>` : ""}
      <button class="btn small danger" data-review-mod="remove" data-review-id="${r.id}">Remover definitivamente</button>
    </div>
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
  const pixProof = pixProofHtml(it);
  return `<div class="adm-card">
    <button class="btn small gray" id="analysis-back">← Voltar para a lista</button>
    <div style="display:flex;align-items:flex-start;gap:10px;margin-top:14px">
      <b style="font-size:20px;flex:1;min-width:0">Análise: ${esc(it.name)}</b>${statusBadge(it)}
    </div>
    <div style="margin-top:6px">${badges(it)}</div>
    <img class="analysis-cover" style="margin-top:14px" src="${esc(it.cover)}" alt="Capa de ${esc(it.name)}" onerror="this.src='/icon-512.png'">
    <div class="info"><span>Capa:</span> <a href="${esc(it.cover)}" target="_blank" rel="noopener">Abrir imagem da capa</a></div>
    <b style="display:block;margin-top:16px">Galeria (${gal.length} ${gal.length === 1 ? "imagem" : "imagens"})</b>
    <div class="analysis-gal">${gal.map((g) =>
      `<a href="${esc(g)}" target="_blank" rel="noopener"><img src="${esc(g)}" alt="" loading="lazy" onerror="this.src='/icon-512.png'"></a>`).join("")}</div>
    <div class="kv">
      ${kv("Tipo", it.type === "app" ? "Aplicativo" : "Jogo")}
      ${kv("Categoria", esc(catLabel(it.category)))}
      ${kv("Versão", esc(it.version || "1.0.0"))}
      ${kv("Preço", esc(priceLabel(it)))}
      ${kv("Criador", esc(it.creator))}
      ${kv("Desenvolvedor dono", esc(it.ownerName || "—") + (it.ownerEmail ? "<br>" + esc(it.ownerEmail) : ""))}
      ${kv("Contato (só você vê)", esc(it.contact || "—"))}
      ${kv("Plano", planTxt + (it.plan !== "base" ? (it.pixConfirmed ? " · Pix confirmado ✓" : " · Pix NÃO confirmado") : ""))}
      ${kv("Comprovante Pix (só você vê)", pixProof)}
      ${kv("Tipo de link", linkTxt)}
      ${it.type === "app" ? kv("Baixável / instalável", it.downloadable ? (it.downloadLink ? "Sim — com link de download" : "Sim — sem link ainda (botão Baixar/Instalar não aparece)") : "Não") : kv("Baixável / instalável", "Não se aplica — jogo só tem Jogar agora e Compartilhar")}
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
      <a class="btn small" href="${esc(it.link)}" target="_blank" rel="noopener" style="text-decoration:none">▶ Testar link (${it.type === "app" && it.linkType === "apk" ? "baixar" : "jogar/abrir"})</a>
      <button class="btn small ghost" data-edit-adm="${it.id}">Editar projeto</button>
      ${it.plan !== "base" && !it.pixConfirmed ? `<button class="btn small ghost" data-act="confirmPix" data-id="${it.id}">Confirmar Pix recebido</button>` : ""}
    </div>
    <div class="info"><span>Link do projeto:</span> <a href="${esc(it.link)}" target="_blank" rel="noopener">${esc(it.link)}</a></div>
    ${it.type === "app" && it.downloadable && it.downloadLink ? `<div class="info"><span>Link de download (botão Baixar/Instalar da ficha):</span> <a href="${esc(it.downloadLink)}" target="_blank" rel="noopener">${esc(it.downloadLink)}</a></div>` : ""}
    ${it.videoUpload ? `<div class="info"><span>Vídeo de apresentação (galeria):</span> <a href="${esc(it.videoUpload)}" target="_blank" rel="noopener">abrir vídeo enviado</a></div>` : it.video ? `<div class="info"><span>Vídeo de apresentação:</span> <a href="${esc(it.video)}" target="_blank" rel="noopener">${esc(it.video)}</a></div>` : ""}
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
        <img class="harmonized ${r.cover ? "is-cover" : "has-icon"}" src="${esc(thumbSrc(r))}" alt=""${mediaBg(thumbSrc(r))} onerror="this.src='/icon-192.png'">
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
      <span>${c.projetos} publicado(s) · nota média ${c.notaMedia == null ? "sem avaliação" : c.notaMedia + "★ (" + c.avaliacoes + ")"} · conversão ${c.conversao == null ? "—" : c.conversao + "%"}</span>
      <div class="compare-bar"><small>Visualizações</small><div class="dist-bar"><i style="width:${Math.round(c.visualizacoes / maxViews * 100)}%;background:var(--blue)"></i></div><b>${c.visualizacoes}</b></div>
      <div class="compare-bar"><small>Cliques</small><div class="dist-bar"><i style="width:${Math.round(c.cliques / maxClicks * 100)}%;background:var(--amber)"></i></div><b>${c.cliques}</b></div>
    </div>`;
  };
  return head + `
  <div class="stats">
    ${card("Criadores (contas)", t.usuarios, `+${pt.novosUsuarios} ${periodLabel}`)}
    ${card("Desenvolvedores com projeto", t.desenvolvedores)}
    ${card("Projetos publicados", t.projetosPublicados, `+${pt.novosProjetos} novo(s) ${periodLabel}`)}
    ${card("Pendentes de aprovação", t.pendentes)}
    ${card("Em correção", t.emCorrecao)}
    ${card("Recusados", t.recusados)}
    ${card("Pausados", t.pausados)}
    ${card("Visualizações (total)", t.visualizacoes, `${pt.visualizacoes} ${periodLabel}`)}
    ${card("Cliques em Jogar/Baixar (total)", t.cliques, `${pt.cliques} ${periodLabel}`)}
    ${card("Avaliações (total)", t.avaliacoes, `${pt.avaliacoes} ${periodLabel}`)}
  </div>
  <div class="note" style="margin-bottom:14px">📅 O gráfico de <b>visualizações e cliques por data</b> ${d.seriesSince
    ? `começa em <b>${fmtDate(d.seriesSince + "T12:00:00")}</b>, quando o registro diário entrou no ar — antes disso os contadores guardavam só o total, então o passado não é inventado.`
    : `começa a partir de agora, quando o registro diário entrou no ar — antes os contadores guardavam só o total, então o passado não é inventado.`}
    Criadores, projetos e avaliações usam as datas reais já gravadas.${d.legacyRatings ? ` Avaliações antigas sem conta (${d.legacyRatings}) contam no total e no ranking "Tudo", mas não têm data para o gráfico.` : ""}</div>
  ${statsRanking("👁️ Mais visualizados", d.rankings.visualizacoes, (r) => r.value)}
  ${statsRanking("▶️ Mais cliques em Jogar/Baixar", d.rankings.cliques, (r) => r.value)}
  ${statsRanking("⭐ Melhores avaliações", d.rankings.avaliacoes, (r) => `${r.value}★ <small>(${r.count})</small>`)}
  <div class="adm-card"><b>🎮 Jogos x 📱 Aplicativos</b>
    <div class="info">Só projetos publicados na vitrine. Conversão = cliques ÷ visualizações.</div>
    ${d.compare.map(compareRow).join("")}
  </div>
  ${statsChart("Novos criadores", d.series, "usuarios", d.granularity, "var(--blue)")}
  ${statsChart("Novos projetos", d.series, "projetos", d.granularity, "var(--sky)")}
  ${statsChart("Visualizações", d.series, "visualizacoes", d.granularity, "#16a34a")}
  ${statsChart("Cliques em Jogar/Baixar", d.series, "cliques", d.granularity, "var(--amber)")}
  ${statsChart("Avaliações", d.series, "avaliacoes", d.granularity, "#9333ea")}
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
      <button class="btn small" id="install-adm-top" data-install-adm style="background:var(--yellow);color:#4a3200">Instalar painel ADM</button>
      <button class="btn small ghost" data-goto="pendente">Ver pendentes (${st.pendentes || 0})</button>
    </div>
    <div class="info" style="color:#bfdbfe;font-size:13px">O painel instala como aplicativo separado do MUNDO APP, com ícone próprio e os mesmos dados em tempo real.</div>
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
    ${card("Avaliações do app pendentes", st.avaliacoesAppPendentes, "avaliacoes-app")}
    ${card("Avaliações do app aprovadas", st.avaliacoesAppAprovadas, "avaliacoes-app")}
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
  if (!adm.images || adm.images.key !== it.id) {
    adm.images = { key: it.id, cover: imgEntry(it.cover), icon: imgEntry(it.icon),
      gallery: (it.gallery || []).filter(Boolean).slice(0, 5).map(imgEntry) };
  }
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
        <select class="in" name="category">${cats.map((c) => `<option value="${esc(c)}"${sel(c, it.category)}>${esc(catLabel(c))}</option>`).join("")}</select></div>
      <div class="field"><label class="lb">Versão</label><input class="in" name="version" maxlength="20" value="${esc(it.version || "1.0.0")}"></div>
      <div class="field"><label class="lb">Descrição</label><textarea class="in" name="desc" maxlength="1200">${esc(it.desc || "")}</textarea></div>
      ${uploadWidgetHtml("adm", "cover")}
      ${uploadWidgetHtml("adm", "icon")}
      ${uploadWidgetHtml("adm", "gallery")}
      <div class="field"><label class="lb">Vídeo de apresentação <small>(YouTube, Vimeo ou .mp4 — opcional)</small></label><input class="in" name="video" inputmode="url" maxlength="500" value="${esc(it.video || "")}"></div>
      <div class="field"><label class="lb">Preço</label>
        <select class="in" name="priceType"><option value="gratis"${sel("gratis", it.priceType)}>Grátis</option><option value="pago"${sel("pago", it.priceType)}>Pago</option></select></div>
      <div class="field"><label class="lb">Preço (R$) <small>se for pago</small></label><input class="in" name="price" inputmode="decimal" value="${esc(it.price || "")}"></div>
      <div class="field"><label class="lb">Link do jogo/app *</label><input class="in" name="link" required inputmode="url" value="${esc(it.link)}"></div>
      <div class="field"><label class="lb">Tipo de link</label>
        <select class="in" name="linkType"><option value="web"${sel("web", it.linkType)}>Web</option><option value="apk"${sel("apk", it.linkType)}>APK</option><option value="externo"${sel("externo", it.linkType)}>Externo</option></select></div>
      <div id="adm-downloadable-block"${it.type === "app" ? "" : " hidden"}>
      <div class="field"><label class="lb">Este aplicativo é baixável ou instalável no celular?</label>
        <select class="in" name="downloadable" id="adm-downloadable"><option value="nao"${sel("nao", it.type === "app" && it.downloadable ? "sim" : "nao")}>Não</option><option value="sim"${sel("sim", it.type === "app" && it.downloadable ? "sim" : "nao")}>Sim</option></select></div>
      <div class="field" id="adm-download-link-field"${it.type === "app" && it.downloadable ? "" : " hidden"}><label class="lb">Link de download <small>(opcional — https; botão Baixar/Instalar só na ficha do aplicativo)</small></label>
        <input class="in" name="downloadLink" inputmode="url" maxlength="500" placeholder="https://..." value="${esc(it.type === "app" ? (it.downloadLink || "") : "")}"></div>
      </div>
      <div class="field"><label class="lb">Orientação</label>
        <select class="in" name="orientation"><option${sel("Em pé", it.orientation)}>Em pé</option><option${sel("Deitado", it.orientation)}>Deitado</option><option${sel("Deitado ou em pé", it.orientation)}>Deitado ou em pé</option></select></div>
      <div class="field"><label class="lb">Requisitos</label><input class="in" name="requirements" maxlength="200" value="${esc(it.requirements || "")}"></div>
      <div class="field"><label class="lb">Plano</label>
        <select class="in" name="plan"><option value="base"${sel("base", it.plan)}>Base</option><option value="d7"${sel("d7", it.plan)}>Destaque 7 dias</option><option value="d30"${sel("d30", it.plan)}>Destaque 30 dias</option></select></div>
      <div class="field"><label class="lb">Contato do criador <small>(só você vê)</small></label><input class="in" name="contact" maxlength="200" value="${esc(it.contact || "")}"></div>
      <div class="field"><label class="lb">Comprovante/link do Pix <small>(só você vê)</small></label><input class="in" name="pixProof" maxlength="500" value="${esc(it.pixProof || "")}">
      ${it.pixProofImage ? `<div class="info"><span>Comprovante em imagem:</span>${pixProofHtml({ pixProofImage: it.pixProofImage })}</div>` : ""}</div>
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
  const oldTabs = document.querySelector(".tabs");
  if (oldTabs) adm.tabsScroll = oldTabs.scrollLeft;
  const pend = d.items.filter((i) => i.status === "pending").length;
  const corr = d.items.filter((i) => i.status === "changes_requested").length;
  const reps = d.reports.filter((r) => r.status === "aberto").length;
  const den = ((d.stats && d.stats.denunciasComentarios) || 0) + ((d.stats && d.stats.avaliacoesPendentes) || 0);
  const appPend = (d.stats && d.stats.avaliacoesAppPendentes) || 0;
  const pixPend = d.items.filter((i) => i.featuredRequest && i.featuredRequest.status === "aguardando_confirmacao_pix").length;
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
  } else if (adm.tab === "pedidos-pix") {
    const orders = pixOrders(d.items);
    main = `<div class="adm-card"><b>Pedidos Pix 💳</b>
      <div class="info">Destaque pago só ativa quando você tocar em <b>Aprovar e Ativar</b> depois de conferir o Pix. A validade de 7/30 dias começa na aprovação.</div></div>`
      + (orders.length ? orders.map(pixOrderCard).join("")
        : `<div class="empty">Nenhum pedido de destaque pago ainda. Quando um criador enviar pelo Impulsione, aparece aqui.</div>`);
  } else if (adm.tab === "reportes") {
    main = d.reports.length ? d.reports.slice().reverse().map((r) => `
      <div class="adm-card"><b>${esc(r.itemName)}</b> <span class="status ${r.status === "aberto" ? "pending" : "approved"}">${r.status}</span>
        <div class="info">${esc(r.reason)}${r.contact ? `<br><span>Contato:</span> ${esc(r.contact)}` : ""}<br><span>Em:</span> ${fmtDate(r.createdAt)}</div>
        <div class="adm-btns"><button class="btn small ${r.status === "aberto" ? "" : "gray"}" data-report="${r.id}" data-st="${r.status === "aberto" ? "resolvido" : "aberto"}">${r.status === "aberto" ? "Marcar resolvido" : "Reabrir"}</button></div>
      </div>`).join("")
      : `<div class="empty">Nenhum reporte. Quando alguém reportar um link quebrado, aparece aqui.</div>`;
  } else if (adm.tab === "comentarios") {
    const seenReview = new Set();
    const reviews = (d.reviewsDetail || []).filter((r) => !seenReview.has(r.id) && seenReview.add(r.id));
    const pendentes = reviews.filter((r) => r.status === "pending");
    const shownReview = new Set(pendentes.map((r) => r.id));
    const denunciados = reviews.filter((r) => !shownReview.has(r.id) &&
      ((r.reports.length && r.status !== "hidden" && r.status !== "pending") || (r.reply && r.reply.reports && r.reply.reports.length && r.reply.status !== "hidden")));
    denunciados.forEach((r) => shownReview.add(r.id));
    const restantes = reviews.filter((r) => !shownReview.has(r.id));
    main = `<div class="adm-card"><b>Avaliações e comentários dos projetos</b>
      <div class="info">Avaliação nova entra <b>Pendente</b> e só aparece na ficha e na média depois que você <b>aprovar</b> aqui. <b>Recusar</b> não publica. <b>Ocultar</b> tira da página e da média. <b>Remover</b> apaga de vez. Só você modera.</div></div>`
      + (pendentes.length ? `<h2 class="sec">⏳ Aguardando aprovação (${pendentes.length})</h2>` + pendentes.map((r) => admReviewCard(r, true)).join("") : "")
      + (denunciados.length ? `<h2 class="sec">Denunciados (${denunciados.length})</h2>` + denunciados.map((r) => admReviewCard(r, true)).join("") : "")
      + (restantes.length ? `<h2 class="sec">${shownReview.size ? "Outras avaliações" : "Todas as avaliações"} (${restantes.length})</h2>` + restantes.map((r) => admReviewCard(r, true)).join("")
        : reviews.length ? ""
        : `<div class="empty">Nenhuma avaliação ainda. Quando avaliarem os projetos (sem conta), os comentários aparecem aqui para moderação.</div>`);
  } else if (adm.tab === "avaliacoes-app") {
    const seenApp = new Set();
    const list = (d.appReviewsDetail || []).filter((r) => !seenApp.has(r.id) && seenApp.add(r.id));
    const rating = d.appRating || { avg: null, count: 0 };
    const statusLabel = { pending: ["Pendente", "pending"], approved: ["Aprovada", "approved"],
      rejected: ["Recusada", "rejected"], hidden: ["Oculta", "paused"] };
    main = `<div class="adm-card"><b>Avaliações do MUNDO APP ⭐</b>
      <div class="info">Avaliação do app entra <b>Pendente</b> e só aparece para o público depois que você <b>aprovar</b> aqui. Nota pública atual: <b>${rating.count ? String(rating.avg).replace(".", ",") + " de 5 (" + rating.count + ")" : "ainda sem avaliações aprovadas"}</b>. Não mistura com avaliações dos projetos.</div></div>`
      + (list.length ? list.map((r) => {
        const [label, cls] = statusLabel[r.status] || [r.status, "pending"];
        return `<div class="adm-card">
          <b>${esc(r.name)}</b> ${starsRow(r.stars)} <span class="status ${cls}">${label}</span>
          <div class="info">${r.comment ? esc(r.comment) + "<br>" : "<span>Sem comentário.</span><br>"}
          <span>Em:</span> ${fmtDateTime(r.createdAt)}${r.edited ? " · editada" : ""}${r.authorEmail ? `<br><span>Conta:</span> ${esc(r.authorEmail)}` : ""}</div>
          <div class="adm-btns">
            ${r.status !== "approved" ? `<button class="btn small" data-app-review="${r.id}" data-action="approve">Aprovar e publicar</button>` : ""}
            ${r.status === "pending" ? `<button class="btn small danger" data-app-review="${r.id}" data-action="reject">Recusar</button>` : ""}
            ${r.status === "approved" ? `<button class="btn small gray" data-app-review="${r.id}" data-action="hide">Ocultar</button>` : ""}
            ${r.status === "hidden" ? `<button class="btn small" data-app-review="${r.id}" data-action="show">Reexibir</button>` : ""}
            <button class="btn small danger" data-app-review="${r.id}" data-action="delete">Excluir</button>
          </div>
        </div>`;
      }).join("")
      : `<div class="empty">Nenhuma avaliação do app ainda. Quando avaliarem pelo menu ⋮, aparece aqui para você aprovar.</div>`);
  } else if (adm.tab === "comunicados") {
    const aud = d.announcementAudience || { criadores: 0, totalCriadores: 0 };
    const history = d.announcements || [];
    main = `<div class="adm-card"><b>Enviar comunicado 📣</b>
      <div class="info">O comunicado aparece nos avisos da <b>Área do criador</b> de quem receber. Visitante não tem conta nem sino. Quem desligou "Comunicados do Daniel" nas preferências não recebe — a contagem abaixo já considera isso. Só você envia.</div>
      <div id="ann-err" style="margin-top:12px"></div>
      <form id="ann-form" style="margin-top:6px">
        <div class="field"><label class="lb">Enviar para</label><div class="info" style="margin:0">Criadores com conta (${aud.criadores} recebem)</div></div>
        <div class="field"><label class="lb">Título *</label>
          <input class="in" name="title" required maxlength="120" placeholder="Ex.: Novidade no MUNDO APP"></div>
        <div class="field"><label class="lb">Texto *</label>
          <textarea class="in" name="message" required maxlength="1000" placeholder="Escreva o comunicado para os criadores"></textarea></div>
        <div class="field"><label class="lb">Link interno <small>(opcional — ex.: /projeto/nome-do-jogo)</small></label>
          <input class="in" name="link" maxlength="300" placeholder="/projeto/..."></div>
        <button class="btn" type="submit" style="width:100%;padding:15px">Enviar comunicado</button>
      </form></div>
      <h2 class="sec">Comunicados enviados (${history.length})</h2>
      ${history.length ? history.map((a) => `
      <div class="adm-card"><b>${esc(a.title)}</b>
        <span class="status ${a.audience === "desenvolvedores" ? "correction" : "approved"}">Criadores</span>
        <div class="info">${esc(a.message)}<br>
        <span>Enviado em:</span> ${fmtDateTime(a.createdAt)} · <span>Receberam:</span> ${a.recipients} criador(es)${a.link ? `<br><span>Link:</span> ${esc(a.link)}` : ""}</div>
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
        <span>Perfil público:</span> /dev/${esc(u.profileSlug || "")}${u.profileHidden ? ' · <b>oculto pela moderação</b>' : ""}</div>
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
    const myProf = d.adminProfile || { displayName: "Daniel", slug: "daniel", links: {} };
    main = `
    <div class="adm-card"><b>Meu perfil público 👤</b>
      <div class="info">Sua página de criador no MUNDO APP, com a Raposa Aventureira, a Coroa de Ouro e seus próximos projetos. Compartilhe o link:<br>
      <b style="word-break:break-all">${esc(location.origin)}/dev/daniel</b></div>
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
        <div class="field"><label class="lb">Chave PIX para o criador pagar o destaque</label>
          <input class="in" name="pixKey" value="${esc(s.pixKey)}" placeholder="Chave que aparece em Impulsione seu projeto"></div>
        <div class="field"><label class="lb">Número do WhatsApp (com DDD)</label>
          <input class="in" name="whatsapp" value="${esc(s.whatsapp || "")}" inputmode="tel" placeholder="Ex.: 11 99999-9999 — botão do criador em Impulsione"></div>
        <div class="field"><label class="lb">Instrução de conferência manual</label>
          <textarea class="in" name="pixInstruction" maxlength="500" placeholder="Ex.: Pague, envie o comprovante em Impulsione e aguarde a conferência. O destaque só ativa depois da confirmação.">${esc(s.pixInstruction || "")}</textarea></div>
        <div class="field"><label class="lb">Vagas do Radar de Destaque</label>
          <input class="in" name="vagas" type="number" min="1" max="50" value="${s.vagas}"></div>
        <button class="btn" type="submit" style="width:100%;padding:14px">Salvar ajustes</button>
      </form></div>
    <div class="adm-card"><b>Instalar ADM na tela inicial</b>
      <div class="info">Fixe o painel no celular como aplicativo separado, com ícone ADM Mundo, sem desinstalar o MUNDO APP. Mesmos dados: o que o criador fizer no app aparece aqui.</div>
      <div class="adm-btns"><button class="btn small" id="install-adm" data-install-adm>Instalar painel ADM</button></div>
      <div class="info" id="adm-install-status">${admInstallStatusText()}</div></div>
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
      <button class="btn small" id="install-adm-head" data-install-adm style="background:var(--yellow);color:#4a3200;flex:none">Instalar painel ADM</button>
    </div>
  </div></div>
  <div class="tabs">${ADM_TABS.map(([k, label]) =>
    `<button data-tab="${k}" class="${adm.tab === k ? "on" : ""}" aria-selected="${adm.tab === k}">${label}${k === "pendente" && pend ? `<span class="n">${pend}</span>` : ""}${k === "correcao" && corr ? `<span class="n">${corr}</span>` : ""}${k === "reportes" && reps ? `<span class="n">${reps}</span>` : ""}${k === "comentarios" && den ? `<span class="n">${den}</span>` : ""}${k === "avaliacoes-app" && appPend ? `<span class="n">${appPend}</span>` : ""}${k === "pedidos-pix" && pixPend ? `<span class="n">${pixPend}</span>` : ""}</button>`).join("")}</div>
  <main><section><div class="wrap">${admInstallBannerHtml()}${main}</div></section></main>`;

  const admTabs = document.querySelector(".tabs");
  if (admTabs) {
    admTabs.scrollLeft = adm.tabsScroll || 0;
    admTabs.onscroll = () => { adm.tabsScroll = admTabs.scrollLeft; };
    const activeTab = admTabs.querySelector("button.on");
    if (activeTab) {
      const target = Math.max(0, activeTab.offsetLeft - (admTabs.clientWidth - activeTab.offsetWidth) / 2);
      const fullyVisible = activeTab.offsetLeft >= admTabs.scrollLeft &&
        activeTab.offsetLeft + activeTab.offsetWidth <= admTabs.scrollLeft + admTabs.clientWidth;
      if ((adm.tabsCenter || !fullyVisible) && Math.abs(admTabs.scrollLeft - target) > 4)
        admTabs.scrollTo({ left: target, behavior: "smooth" });
    }
    adm.tabsCenter = false;
  }
  document.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { adm.tab = b.dataset.tab; adm.editing = null; adm.analyzing = null; adm.tabsCenter = true; renderAdm(); if (adm.tab === "estatisticas") loadAdmStats(); });
  document.querySelectorAll("[data-goto]").forEach((b) => b.onclick = () => { adm.tab = b.dataset.goto; adm.editing = null; adm.analyzing = null; adm.tabsCenter = true; window.scrollTo(0, 0); renderAdm(); if (adm.tab === "estatisticas") loadAdmStats(); });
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
  bindAdmInstallButtons(document);
  const admQ = $("#adm-q");
  if (admQ) admQ.addEventListener("input", () => {
    adm.search = admQ.value;
    const pos = admQ.selectionStart;
    renderAdm();
    const nq = $("#adm-q"); if (nq) { nq.focus(); nq.setSelectionRange(pos, pos); }
  });
  bindImageUploads(document);
  document.querySelectorAll("[data-edit-adm]").forEach((b) => b.onclick = () => { adm.editing = b.dataset.editAdm; adm.images = null; adm.analyzing = null; window.scrollTo(0, 0); renderAdm(); });
  const editCancel = $("#adm-edit-cancel");
  if (editCancel) editCancel.onclick = () => { adm.editing = null; renderAdm(); };
  const editForm = $("#adm-edit-form");
  const admDlSel = $("#adm-downloadable");
  const admTypeSel = editForm ? editForm.querySelector('select[name="type"]') : null;
  const syncAdmDownloadable = () => {
    const isApp = admTypeSel && admTypeSel.value === "app";
    const block = $("#adm-downloadable-block");
    if (block) block.hidden = !isApp;
    if (!isApp && admDlSel) admDlSel.value = "nao";
    const f = $("#adm-download-link-field");
    if (f) f.hidden = !(isApp && admDlSel && admDlSel.value === "sim");
  };
  if (admDlSel) admDlSel.onchange = syncAdmDownloadable;
  if (admTypeSel) admTypeSel.onchange = syncAdmDownloadable;
  if (editForm) editForm.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(editForm);
    if (uploadsBusy(adm.images)) {
      $("#adm-edit-err").innerHTML = `<div class="err">Aguarde a imagem terminar de enviar.</div>`;
      return;
    }
    if (!adm.images || !adm.images.cover || !adm.images.cover.url) {
      $("#adm-edit-err").innerHTML = `<div class="err">Escolha a imagem de capa na galeria do celular.</div>`;
      return;
    }
    const payload = {
      id: editForm.dataset.id, action: "edit",
      type: fd.get("type"), name: fd.get("name"), creator: fd.get("creator"), category: fd.get("category"),
      desc: fd.get("desc"), cover: adm.images.cover.url,
      icon: adm.images.icon ? adm.images.icon.url : "",
      version: fd.get("version"), video: fd.get("video"),
      gallery: adm.images.gallery.map((e) => e.url).filter(Boolean),
      priceType: fd.get("priceType"), price: fd.get("price"), link: fd.get("link"), linkType: fd.get("linkType"),
      downloadable: fd.get("type") === "app" && fd.get("downloadable") === "sim",
      downloadLink: fd.get("type") === "app" && fd.get("downloadable") === "sim" ? fd.get("downloadLink") : "",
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
  document.querySelectorAll("[data-manage]").forEach((b) => b.onclick = () => {
    adm.manageFor = adm.manageFor === b.dataset.manage ? null : b.dataset.manage;
    renderAdm();
  });
  document.querySelectorAll("[data-pix-approve]").forEach((b) => b.onclick = async () => {
    const it = adm.data.items.find((i) => i.id === b.dataset.pixApprove);
    const dias = it && it.featuredRequest && it.featuredRequest.plan === "d30" ? 30 : 7;
    if (!confirm(`Aprovar o Pix e ativar o destaque de "${it ? it.name : ""}" por ${dias} dias a partir de agora?`)) return;
    await admAction(b.dataset.pixApprove, "approvePixOrder", {}, "Destaque ativado! ⭐ Já está no carrossel.");
  });
  document.querySelectorAll("[data-pix-reject]").forEach((b) => b.onclick = async () => {
    const it = adm.data.items.find((i) => i.id === b.dataset.pixReject);
    const reason = prompt(`Recusar o pedido de destaque de "${it ? it.name : ""}"? O destaque não ativa.\n\nMotivo (opcional, o criador recebe):`, "");
    if (reason === null) return;
    await admAction(b.dataset.pixReject, "rejectPixOrder", { reason: reason.trim() }, "Pedido recusado. O criador foi avisado.");
  });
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
  document.querySelectorAll("[data-app-review]").forEach((b) => b.onclick = async () => {
    const action = b.dataset.action;
    if (action === "delete" && !confirm("Excluir esta avaliação do app de vez?")) return;
    if (action === "reject" && !confirm("Recusar esta avaliação? Ela não aparece para o público.")) return;
    try {
      await api("/api/admin/app-review", { method: "POST",
        body: JSON.stringify({ id: b.dataset.appReview, action }) });
      toast(action === "approve" || action === "show" ? "Avaliação publicada! ⭐"
        : action === "delete" ? "Avaliação excluída."
        : action === "hide" ? "Avaliação ocultada." : "Avaliação recusada.");
      await loadAdm();
    } catch (e) { toast(e.message); }
  });

  const annForm = $("#ann-form");
  if (annForm) annForm.onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(annForm);
    const aud = (adm.data && adm.data.announcementAudience) || {};
    const count = aud.criadores || 0;
    if (!confirm(`Enviar este comunicado para ${count} criador(es)?\n\n"${fd.get("title")}"\n\nEle aparece nos avisos da Área do criador de cada um.`)) return;
    try {
      const r = await api("/api/admin/announcement", { method: "POST", body: JSON.stringify({
        title: fd.get("title"), message: fd.get("message"), link: fd.get("link") }) });
      toast(`Comunicado enviado para ${r.sent} criador(es)! 📣`);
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
    bindImageUploads(admProfileForm);
    admProfileForm.onsubmit = async (e) => {
      e.preventDefault();
      try {
        if (uploadsBusy(uploadStore("admprofile"))) throw new Error("Aguarde a foto ou a capa terminar de enviar.");
        const r = await api("/api/admin/profile", { method: "POST",
          body: JSON.stringify({ slug: "daniel", ...profilePayloadFromForm(admProfileForm) }) });
        adm.data.adminProfile = r.profile;
        adm.profileFormOpen = false; state.profileImages.admprofile = null;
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
        price7: fd.get("price7"), price30: fd.get("price30"), pixKey: fd.get("pixKey"), pixInstruction: fd.get("pixInstruction"), whatsapp: fd.get("whatsapp"), vagas: fd.get("vagas"),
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
  bindAdmInstallButtons(document);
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
    location.href = "/adm/";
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
    ${admInstallBannerHtml()}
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
  bindAdmInstallButtons(document);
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
    $("#app").innerHTML = `<div class="wrap" style="padding-top:60px"><div class="err">Não consegui abrir o painel agora. Confira sua internet e <a href="/adm/">toque para tentar de novo</a>.</div></div>`;
  }
}

if (IS_ADM) bootAdm(); else bootPortal();
