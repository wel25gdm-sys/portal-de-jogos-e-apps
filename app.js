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
if ("serviceWorker" in navigator && !IS_ADM) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}

const ICONS = {
  grid: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
  compass: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polygon points="16 8 13 13 8 16 11 11" fill="currentColor" stroke="none"/></svg>',
  plus: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>',
  search: '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>',
  pad: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9h4M8 7v4M15 10h.01M18 13h.01M7.5 5h9a5 5 0 0 1 4.9 6.2l-.7 3.4a3 3 0 0 1-5.3 1.6L14 14.5H10l-1.4 1.7a3 3 0 0 1-5.3-1.6l-.7-3.4A5 5 0 0 1 7.5 5z"/></svg>',
  phone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18.5h2"/></svg>',
};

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
  if (it.featuredActive) b.push(`<span class="badge paid">${it.sponsored ? "Patrocinado" : "Destaque"}</span>`);
  if (it.tested) b.push(`<span class="badge tested">Testado pelo MUNDO APP</span>`);
  return `<div class="badges">${b.join("")}</div>`;
}
function ratingText(it) {
  if (!it.rating || !it.rating.count) return "Novo";
  return `${String(it.rating.avg).replace(".", ",")} ★ (${it.rating.count})`;
}
function openExternal(it) {
  const ok = confirm(`Você vai sair do MUNDO APP para abrir "${it.name}" em outro endereço. Continuar?`);
  if (ok) window.open(it.link, "_blank", "noopener");
}

/* ================= PORTAL PÚBLICO ================= */
const state = { view: "vitrine", filter: "tudo", category: "Em alta", search: "", data: null, detail: null };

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
function rowCard(it) {
  return `<div class="rowcard">
    <img class="ic" src="${esc(it.cover)}" alt="" loading="lazy" data-open="${it.id}" onerror="this.src='/icon-192.png'">
    <div class="tt" data-open="${it.id}"><b>${esc(it.name)}</b>
      <span>${esc(it.creator)} · ${esc(it.category)} · ${ratingText(it)}</span>${badges(it)}</div>
    <button class="btn small" data-play="${it.id}">${actionLabel(it)}</button>
  </div>`;
}
function renderPortal() {
  const app = $("#app");
  const items = visibleItems();
  const featured = items.filter((i) => i.featuredActive);
  const sponsored = items.filter((i) => i.sponsored && i.featuredActive);
  const featuredIds = new Set(featured.map((i) => i.id));
  const emAlta = items.filter((i) => !featuredIds.has(i.id))
    .sort((a, b) => (b.rating.count - a.rating.count) || (b.rating.avg || 0) - (a.rating.avg || 0));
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
      ${emAlta.length ? `<section><div class="wrap"><h2 class="sec">Em alta</h2>
        <div class="list">${emAlta.map(rowCard).join("")}</div></div></section>` : ""}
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
    main = `<section><div class="wrap"><h2 class="sec">Explorar categorias</h2>
      <div class="catgrid">${byCat.map(({ c, n }) =>
        `<button data-cat="${esc(c)}">${esc(c)}<span>${n ? n + (n === 1 ? " item" : " itens") : "Em breve"}</span></button>`).join("")}
      </div></div></section>
      <section><div class="wrap"><h2 class="sec">Tudo no MUNDO APP</h2>
      ${items.length ? `<div class="grid">${items.map((it) => `
        <div class="gcard" data-open="${it.id}"><img src="${esc(it.cover)}" alt="" loading="lazy" onerror="this.src='/capa.png'">
        <b>${esc(it.name)}</b><span>${esc(it.creator)} · ${ratingText(it)}</span>${badges(it)}</div>`).join("")}</div>`
        : `<div class="empty">Nada por aqui ainda.</div>`}
      </div></section>`;
  } else if (state.view === "enviar") {
    main = renderEnviar();
  }

  app.innerHTML = `
  <header class="top"><div class="wrap">
    <div class="brand"><img src="/icon-192.png" alt="">
      <div><h1><span class="w-mundo">MUNDO</span> <span class="w-app">APP</span></h1><p><b>Descubra. Jogue. Explore.</b> · por Daniel</p></div>
    </div>
    <div class="search">${ICONS.search}<input id="q" type="search" placeholder="Pesquisar jogos e apps" value="${esc(state.search)}" autocomplete="off"></div>
    <div class="seg">
      <button data-filter="tudo" class="${state.filter === "tudo" ? "on" : ""}">Tudo</button>
      <button data-filter="jogos" class="${state.filter === "jogos" ? "on" : ""}">${ICONS.pad} Jogos</button>
      <button data-filter="apps" class="${state.filter === "apps" ? "on" : ""}">${ICONS.phone} Apps</button>
    </div>
  </div>
  ${state.view === "vitrine" ? `<div class="chips">${cats.map((c) =>
    `<button data-chip="${esc(c)}" class="${state.category === c ? "on" : ""}">${esc(c)}</button>`).join("")}</div>` : ""}
  </header>
  <main>${main}</main>
  <nav class="bottom">
    <button data-view="vitrine" class="${state.view === "vitrine" ? "on" : ""}">${ICONS.grid}Vitrine</button>
    <button data-view="explorar" class="${state.view === "explorar" ? "on" : ""}">${ICONS.compass}Explorar</button>
    <button data-view="enviar" class="${state.view === "enviar" ? "on" : ""}">${ICONS.plus}Enviar</button>
  </nav>
  ${state.detail ? renderDetail(state.detail) : ""}`;
  bindPortal();
}

function planPrice(plan) {
  const s = state.data.settings;
  const v = plan === "d7" ? s.price7 : plan === "d30" ? s.price30 : "";
  return v ? (/^r\$/i.test(v) ? v : "R$ " + v) : "valor a combinar";
}
function renderEnviar() {
  const s = state.data.settings;
  return `<section><div class="wrap">
    <h2 class="sec">Enviar jogo ou aplicativo</h2>
    <p style="color:var(--mut);line-height:1.55;margin-top:0">Preencha e envie. Seu item entra como <b>Pendente</b> e aparece na vitrine depois da aprovação do Daniel. Contato e comprovante ficam só no painel dele, nunca públicos.</p>
    <div id="send-err"></div>
    <form id="send-form">
      <div class="field"><label class="lb">O que você está enviando?</label>
        <div class="seg" style="margin:0">
          <button type="button" data-type="jogo" class="on">${ICONS.pad} Jogo</button>
          <button type="button" data-type="app">${ICONS.phone} Aplicativo</button>
        </div></div>
      <div class="field"><label class="lb">Nome *</label><input class="in" name="name" required maxlength="80" placeholder="Nome do jogo ou app"></div>
      <div class="field"><label class="lb">Seu nome (criador) *</label><input class="in" name="creator" required maxlength="60"></div>
      <div class="field"><label class="lb">Categoria</label>
        <select class="in" name="category">${state.data.categories.map((c) => `<option>${esc(c)}</option>`).join("")}</select></div>
      <div class="field"><label class="lb">Descrição</label><textarea class="in" name="desc" maxlength="1200" placeholder="Conte o que é, como joga/usa, o que tem de legal..."></textarea></div>
      <div class="field"><label class="lb">Link da capa (imagem) *</label><input class="in" name="cover" required inputmode="url" placeholder="https://.../capa.jpg"></div>
      <div class="field"><label class="lb">Galeria <small>(links de imagens, um por linha — opcional)</small></label>
        <textarea class="in" name="gallery" placeholder="https://.../foto1.jpg&#10;https://.../foto2.jpg"></textarea></div>
      <div class="field"><label class="lb">Preço</label>
        <div class="seg" style="margin:0">
          <button type="button" data-price="gratis" class="on">Grátis</button>
          <button type="button" data-price="pago">Pago</button>
        </div></div>
      <div class="field hidden" id="price-field"><label class="lb">Preço (R$)</label><input class="in" name="price" inputmode="decimal" placeholder="Ex.: 9,90"></div>
      <div class="field"><label class="lb">Link do jogo/app *</label><input class="in" name="link" required inputmode="url" placeholder="https://..."></div>
      <div class="field"><label class="lb">Tipo de link</label>
        <select class="in" name="linkType"><option value="web">Web (abre no navegador)</option><option value="apk">APK (baixar Android)</option><option value="externo">Externo (loja/site)</option></select></div>
      <div class="field"><label class="lb">Orientação</label>
        <select class="in" name="orientation"><option>Em pé</option><option>Deitado</option><option>Deitado ou em pé</option></select></div>
      <div class="field"><label class="lb">Requisitos <small>(opcional)</small></label><input class="in" name="requirements" maxlength="200" placeholder="Ex.: Android 8+, internet"></div>
      <div class="field"><label class="lb">Plano de divulgação</label>
        <div class="planos">
          <div class="plano on" data-plan="base"><div><b>Base</b><p>Entra na vitrine após aprovação.</p></div><span class="pr">Grátis</span></div>
          <div class="plano" data-plan="d7"><div><b>Destaque 7 dias</b><p>Carrossel de destaques + selo Patrocinado por 7 dias, após confirmação do Pix.</p></div><span class="pr">${esc(planPrice("d7"))}</span></div>
          <div class="plano" data-plan="d30"><div><b>Destaque 30 dias</b><p>Carrossel de destaques + selo Patrocinado por 30 dias, após confirmação do Pix.</p></div><span class="pr">${esc(planPrice("d30"))}</span></div>
        </div></div>
      <div class="field hidden" id="pix-box">
        <div class="note">${s.pixKey
          ? `Para o destaque, faça o Pix para a chave <b>${esc(s.pixKey)}</b> e cole abaixo o link/ID do comprovante. O destaque só entra depois que o Daniel confirmar o recebimento.`
          : "Para o destaque, o Daniel confirma o valor e a chave Pix com você pelo contato abaixo. O destaque só entra depois da confirmação do pagamento."}</div>
      </div>
      <div class="field"><label class="lb">Seu contato <small>(WhatsApp ou e-mail — só o Daniel vê)</small></label><input class="in" name="contact" maxlength="200"></div>
      <div class="field"><label class="lb">Comprovante/link do Pix <small>(se escolheu destaque — só o Daniel vê)</small></label><input class="in" name="pixProof" maxlength="500"></div>
      <button class="btn" style="width:100%;padding:16px;font-size:16.5px" type="submit">Enviar para aprovação</button>
    </form>
  </div></section>`;
}

function renderDetail(it) {
  const myStars = Number(localStorage.getItem("portal_stars_" + it.id) || 0);
  return `<div class="detail" id="detail">
    <div class="back"><button id="detail-close" aria-label="Voltar">←</button><b>${esc(it.name)}</b></div>
    <div class="gal">${(it.gallery && it.gallery.length ? it.gallery : [it.cover]).map((g) =>
      `<img src="${esc(g)}" alt="Imagem de ${esc(it.name)}" onerror="this.src='/capa.png'">`).join("")}</div>
    <div class="wrap">
      ${rowCard(it)}
      <div class="actions">
        <button class="btn" data-play="${it.id}">${actionLabel(it)} agora</button>
        <button class="btn ghost" id="share-btn">Compartilhar</button>
      </div>
      <p class="desc">${esc(it.desc || "")}</p>
      <div class="meta">
        <div><small>Criador</small><b>${esc(it.creator)}</b></div>
        <div><small>Categoria</small><b>${esc(it.category)}</b></div>
        <div><small>Tipo</small><b>${it.type === "app" ? "Aplicativo" : "Jogo"} · ${it.linkType === "apk" ? "APK" : it.linkType === "externo" ? "Externo" : "Web"}</b></div>
        <div><small>Preço</small><b>${esc(priceLabel(it))}</b></div>
        ${it.orientation ? `<div><small>Orientação</small><b>${esc(it.orientation)}</b></div>` : ""}
        ${it.requirements ? `<div><small>Requisitos</small><b>${esc(it.requirements)}</b></div>` : ""}
        <div><small>Avaliação</small><b>${it.rating.count ? ratingText(it) : "Ainda sem avaliações"}</b></div>
      </div>
      <h2 class="sec" style="font-size:17px">Avalie ${it.type === "app" ? "o aplicativo" : "o jogo"}</h2>
      <div class="stars" id="stars">${[1, 2, 3, 4, 5].map((n) =>
        `<button data-star="${n}" class="${n <= myStars ? "on" : ""}" aria-label="${n} estrelas">★</button>`).join("")}
        <span style="color:var(--mut);font-size:14px">${myStars ? "Sua avaliação: " + myStars : "Toque nas estrelas"}</span></div>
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
  </div>`;
}

function bindPortal() {
  const q = $("#q");
  if (q) q.addEventListener("input", () => {
    state.search = q.value;
    const pos = q.selectionStart;
    renderPortal();
    const nq = $("#q"); nq.focus(); nq.setSelectionRange(pos, pos);
  });
  document.querySelectorAll("[data-filter]").forEach((b) => b.onclick = () => { state.filter = b.dataset.filter; renderPortal(); });
  document.querySelectorAll("[data-chip]").forEach((b) => b.onclick = () => { state.category = b.dataset.chip; renderPortal(); });
  document.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => { state.view = b.dataset.view; state.detail = null; window.scrollTo(0, 0); renderPortal(); });
  document.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { state.category = b.dataset.cat; state.view = "vitrine"; window.scrollTo(0, 0); renderPortal(); });
  document.querySelectorAll("[data-open]").forEach((el) => el.onclick = () => {
    state.detail = state.data.items.find((i) => i.id === el.dataset.open) || null;
    renderPortal();
  });
  document.querySelectorAll("[data-play]").forEach((b) => b.onclick = (e) => {
    e.stopPropagation();
    const it = state.data.items.find((i) => i.id === b.dataset.play);
    if (it) openExternal(it);
  });
  const close = $("#detail-close");
  if (close) close.onclick = () => { state.detail = null; renderPortal(); };
  const share = $("#share-btn");
  if (share) share.onclick = async () => {
    const it = state.detail;
    const link = location.origin + "/?item=" + encodeURIComponent(it.id);
    const text = `${it.name} — no MUNDO APP, criado por Daniel. Descubra. Jogue. Explore.`;
    if (navigator.share) { try { await navigator.share({ title: it.name, text, url: link }); return; } catch (e) {} }
    try { await navigator.clipboard.writeText(text + "\n" + link); toast("Link copiado! É só colar onde quiser."); }
    catch (e) { toast(link); }
  };
  document.querySelectorAll("[data-star]").forEach((b) => b.onclick = async () => {
    const it = state.detail;
    try {
      const r = await api("/api/rate", { method: "POST", body: JSON.stringify({ id: it.id, stars: Number(b.dataset.star), device: deviceId() }) });
      localStorage.setItem("portal_stars_" + it.id, b.dataset.star);
      it.rating = r.rating;
      toast("Obrigado pela avaliação!");
      renderPortal();
    } catch (e) { toast(e.message); }
  });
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
    let type = "jogo", priceType = "gratis", plan = "base";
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
        name: fd.get("name"), creator: fd.get("creator"), category: fd.get("category"),
        desc: fd.get("desc"), cover: fd.get("cover"),
        gallery: String(fd.get("gallery") || "").split(/\n+/).map((s) => s.trim()).filter(Boolean),
        price: fd.get("price"), link: fd.get("link"), linkType: fd.get("linkType"),
        orientation: fd.get("orientation"), requirements: fd.get("requirements"),
        contact: fd.get("contact"), pixProof: fd.get("pixProof"),
      };
      try {
        await api("/api/submit", { method: "POST", body: JSON.stringify(payload) });
        sf.innerHTML = `<div class="ok-note"><b>Enviado!</b> Seu ${type === "app" ? "aplicativo" : "jogo"} entrou como <b>Pendente</b> e aparece na vitrine depois da aprovação do Daniel.${plan !== "base" ? " O destaque entra depois que ele confirmar o Pix." : ""}</div>
          <button class="btn" style="width:100%;margin-top:16px;padding:15px" onclick="location.reload()">Voltar para a vitrine</button>`;
        window.scrollTo(0, 0);
      } catch (err) {
        $("#send-err").innerHTML = `<div class="err">${esc(err.message)}</div>`;
        window.scrollTo(0, 0);
      }
    };
  }
}

async function bootPortal() {
  $("#app").innerHTML = `<div class="wrap" style="padding-top:60px;text-align:center;color:var(--mut)">Carregando o MUNDO APP...</div>`;
  try {
    await loadCatalog();
    const itemId = params.get("item");
    if (itemId) state.detail = state.data.items.find((i) => i.id === itemId) || null;
    renderPortal();
  } catch (e) {
    $("#app").innerHTML = `<div class="wrap" style="padding-top:60px"><div class="err">Não consegui carregar o MUNDO APP agora. Confira sua internet e <a href="/">toque para tentar de novo</a>.</div></div>`;
  }
}

/* ================= ADM PORTAL ================= */
const adm = { tab: "pendente", data: null };
const ADM_TABS = [
  ["pendente", "Pendente"], ["aprovado", "Aprovado"], ["destaque", "Destaque Ativo"],
  ["pausado", "Pausado"], ["rejeitados", "Rejeitados"], ["todos", "Todos"],
  ["reportes", "Reportes"], ["ajustes", "Ajustes"],
];
function admFilter(items) {
  switch (adm.tab) {
    case "pendente": return items.filter((i) => i.status === "pending");
    case "aprovado": return items.filter((i) => i.status === "approved" && !i.paused);
    case "destaque": return items.filter((i) => i.featuredActive);
    case "pausado": return items.filter((i) => i.paused && i.status !== "rejected");
    case "rejeitados": return items.filter((i) => i.status === "rejected");
    default: return items;
  }
}
function statusBadge(it) {
  if (it.status === "pending") return '<span class="status pending">Pendente</span>';
  if (it.status === "rejected") return '<span class="status rejected">Rejeitado</span>';
  if (it.paused) return '<span class="status paused">Pausado</span>';
  return '<span class="status approved">Aprovado</span>';
}
function fmtDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("pt-BR");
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
      ${it.contact ? `<br><span>Contato do criador:</span> ${esc(it.contact)}` : ""}
      ${it.pixProof ? `<br><span>Comprovante Pix:</span> ${esc(it.pixProof)}` : ""}
      <br><span>Enviado em:</span> ${fmtDate(it.createdAt)}
    </div>
    <div class="adm-btns">
      ${it.status === "pending" ? `<button class="btn small" data-act="approve" data-id="${it.id}">Aprovar</button>
        <button class="btn small danger" data-act="reject" data-id="${it.id}">Rejeitar</button>` : ""}
      ${it.status === "rejected" ? `<button class="btn small" data-act="approve" data-id="${it.id}">Aprovar</button>` : ""}
      ${it.plan !== "base" && !it.pixConfirmed ? `<button class="btn small ghost" data-act="confirmPix" data-id="${it.id}">Confirmar Pix recebido</button>` : ""}
      ${it.status === "approved" && !it.paused ? `<button class="btn small gray" data-act="pause" data-id="${it.id}">Pausar link quebrado</button>` : ""}
      ${it.paused && it.status === "approved" ? `<button class="btn small" data-act="unpause" data-id="${it.id}">Reativar</button>` : ""}
      ${it.status === "approved" ? `
        <button class="btn small ghost" data-act="feature7" data-id="${it.id}">Destaque 7 dias</button>
        <button class="btn small ghost" data-act="feature30" data-id="${it.id}">Destaque 30 dias</button>
        <button class="btn small ghost" data-act="featureEditorial" data-id="${it.id}">Destaque editorial</button>
        ${it.featuredActive ? `<button class="btn small gray" data-act="unfeature" data-id="${it.id}">Tirar destaque</button>` : ""}
        <button class="btn small ${it.tested ? "" : "gray"}" data-act="tested" data-id="${it.id}" data-v="${it.tested ? "0" : "1"}">${it.tested ? "Testado pelo MUNDO APP ✓" : "Marcar Testado pelo MUNDO APP"}</button>` : ""}
      <button class="btn small gray" data-act="price" data-id="${it.id}">Preço: ${esc(priceLabel(it))}</button>
      <button class="btn small danger" data-act="delete" data-id="${it.id}">Excluir</button>
    </div>
  </div>`;
}
async function admAction(id, action, extra) {
  try {
    await api("/api/admin/item", { method: "POST", body: JSON.stringify(Object.assign({ id, action }, extra || {})) });
    toast("Pronto!");
    await loadAdm();
  } catch (e) {
    if (/Pix/.test(e.message) && confirm(e.message + "\n\nVocê já recebeu o Pix? Toque OK para confirmar o Pix e continuar.")) {
      return admAction(id, action, { pixConfirmed: true });
    }
    toast(e.message);
  }
}
async function loadAdm() {
  adm.data = await api("/api/admin/state");
  renderAdm();
}
function renderAdm() {
  const d = adm.data;
  const pend = d.items.filter((i) => i.status === "pending").length;
  const reps = d.reports.filter((r) => r.status === "aberto").length;
  let main = "";
  if (adm.tab === "reportes") {
    main = d.reports.length ? d.reports.slice().reverse().map((r) => `
      <div class="adm-card"><b>${esc(r.itemName)}</b> <span class="status ${r.status === "aberto" ? "pending" : "approved"}">${r.status}</span>
        <div class="info">${esc(r.reason)}${r.contact ? `<br><span>Contato:</span> ${esc(r.contact)}` : ""}<br><span>Em:</span> ${fmtDate(r.createdAt)}</div>
        <div class="adm-btns"><button class="btn small ${r.status === "aberto" ? "" : "gray"}" data-report="${r.id}" data-st="${r.status === "aberto" ? "resolvido" : "aberto"}">${r.status === "aberto" ? "Marcar resolvido" : "Reabrir"}</button></div>
      </div>`).join("")
      : `<div class="empty">Nenhum reporte. Quando alguém reportar um link quebrado, aparece aqui.</div>`;
  } else if (adm.tab === "ajustes") {
    const s = d.settings;
    main = `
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
      <div class="adm-btns"><button class="btn small" id="install-adm">Instalar ADM na tela inicial</button></div>
      <div class="info"><span>Se não abrir a instalação:</span> no Chrome, toque nos <b>três pontinhos</b> → <b>Adicionar à tela inicial</b>.</div></div>
    <div class="adm-card"><b>Backup dos dados</b>
      <div class="info">Envios, avaliações, reportes, ajustes e sua senha ficam salvos neste servidor grátis. <b>Se o servidor reiniciar, esses dados podem se apagar</b> (os jogos do catálogo inicial nunca somem). Baixe o backup de vez em quando e guarde no celular; para voltar, restaure o arquivo aqui.</div>
      <div class="adm-btns">
        <a class="btn small" href="/api/admin/backup" download style="text-decoration:none">Baixar backup</a>
        <label class="btn small ghost" style="display:inline-block">Restaurar backup<input type="file" id="restore-file" accept="application/json" class="hidden"></label>
      </div></div>
    <div class="adm-card"><b>Trocar senha do painel</b>
      <form id="pass-form" style="margin-top:14px">
        <div class="field"><label class="lb">Nova senha</label><input class="in" name="password" type="password" autocomplete="new-password" placeholder="Pelo menos 6 caracteres"></div>
        <button class="btn gray" type="submit" style="width:100%;padding:14px">Trocar senha</button>
      </form></div>
    <div class="adm-card"><b>Sair</b>
      <div class="adm-btns"><button class="btn small danger" id="logout">Sair do painel</button></div></div>`;
  } else {
    const list = admFilter(d.items);
    main = list.length ? list.map(admCard).join("")
      : `<div class="empty">Nada nesta lista ainda.</div>`;
  }

  $("#app").innerHTML = `
  <div class="adm-head"><div class="wrap">
    <h1>ADM MUNDO APP</h1>
    <p>MUNDO APP · Radar: ${d.radar.livres} de ${d.radar.vagas} vagas de destaque livres</p>
  </div></div>
  <div class="tabs">${ADM_TABS.map(([k, label]) =>
    `<button data-tab="${k}" class="${adm.tab === k ? "on" : ""}">${label}${k === "pendente" && pend ? `<span class="n">${pend}</span>` : ""}${k === "reportes" && reps ? `<span class="n">${reps}</span>` : ""}</button>`).join("")}</div>
  <main><section><div class="wrap">${main}</div></section></main>`;

  document.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { adm.tab = b.dataset.tab; renderAdm(); });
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
  document.querySelectorAll("[data-report]").forEach((b) => b.onclick = async () => {
    try {
      await api("/api/admin/report", { method: "POST", body: JSON.stringify({ id: b.dataset.report, status: b.dataset.st }) });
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
    try {
      await api("/api/admin/password", { method: "POST", body: JSON.stringify({ password: new FormData(pf).get("password") }) });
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
    <img class="logo" src="/icon-512.png" alt="">
    <h1>ADM MUNDO APP</h1>
    <p class="sub">${setup
      ? "Primeiro acesso: crie a senha do seu painel. Ela fica guardada só aqui dentro, nunca no chat."
      : "Entre com seu e-mail e a senha do painel para controlar o MUNDO APP."}</p>
    <div id="lock-err"></div>
    <form id="lock-form">
      <div class="field"><label class="lb">E-mail do administrador</label>
        <input class="in" name="email" type="email" autocomplete="username" value="${esc(status.email)}" required></div>
      <div class="field"><label class="lb">${setup ? "Crie sua senha" : "Senha"}</label>
        <input class="in" name="password" type="password" autocomplete="${setup ? "new-password" : "current-password"}" required placeholder="${setup ? "Pelo menos 6 caracteres" : "Sua senha do painel"}"></div>
      ${setup ? `<div class="field"><label class="lb">Repita a senha</label>
        <input class="in" name="password2" type="password" autocomplete="new-password" required></div>` : ""}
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
