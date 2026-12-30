// Portal de l'empresa. Tota la seguretat entre empreses la fa la base de dades (RLS):
// aquest codi només demana el que l'usuari té dret a veure. Les pàgines lliurades
// s'obren en un iframe aïllat (sense el mateix origen): no poden llegir la sessió.
// Des de la pàgina només arriben dues accions: encarregar (peticions) i ajustos.
"use strict";

const cfg = window.GENIA_CONFIG || {};
const sb = window.supabase.createClient(cfg.url, cfg.anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" },
  // implicit: l'enllaç del correu obre la sessió en qualsevol navegador o mòbil
  // (amb pkce només funcionava al mateix navegador i es trencava si es demanava el codi dues vegades).
});
const $ = (id) => document.getElementById(id);
const L = window.GeniaLlengua, t = L.t;   // textos en castellà; llengua.js els passa al català si l'empresa hi treballa

const NOMS = { radar: "Licitaciones", fitxa: "Fichas", guia: "Guías", questionari: "Estrategia y plataformas", altres: "Otros" };
const ESTAT_PET = { encarregat: "encargado", en_preparacio: "en_preparacion", fitxa_llesta: "ficha_lista", descartat: "descartado" };
const ESTAT_AJU = { enviat: "enviado", revisat: "revisado", aplicat: "aplicado" };

let empresa = null;       // id de l'empresa triada
let lliuraments = [];
let subscripcions = {};   // col·lecció -> true si la pàgina l'escolta
let rellotge = null;
let oberta = null;        // id de la pàgina oberta

// ------------------------------------------------------------------ entrada
// Fins que no s'entra no se sap la llengua de l'empresa: tot surt en català i en castellà.
function avisEntrada(text) { $("avis-entrada").textContent = L.dues(text); }
function pintaFixos() {
  const text = $("espai").hidden ? (x) => L.dues(x, " · ") : t;
  document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = (e.tagName === "P" && $("espai").hidden ? L.dues : text)(e.dataset.t); });
  $("codi").placeholder = text("Código");
  $("empresa").setAttribute("aria-label", t("Empresa"));
  $("pagina").title = t("Documento");
  document.title = "GenIA Consultors · " + text("Área de empresa");
}

async function inici() {
  pintaFixos();
  sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_IN" && !empresa && $("espai").hidden) entra(); });
  const { data } = await sb.auth.getSession();
  if (data.session) return entra();
  $("entrada").hidden = false;
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("error")) {
    history.replaceState(null, "", location.pathname);
    avisEntrada("El enlace ya se ha usado o ha caducado. Pida un correo nuevo.");
  }
}

$("f-correu").addEventListener("submit", async (e) => {
  e.preventDefault();
  const correu = $("correu").value.trim();
  const boto = e.submitter || $("f-correu").querySelector("button");
  boto.disabled = true;
  setTimeout(() => { boto.disabled = false; }, 60000);   // Supabase només deixa un correu per minut
  avisEntrada("Enviando…");
  // shouldCreateUser:false → només entren els usuaris que GenIA Consultors ha donat d'alta.
  const { error } = await sb.auth.signInWithOtp({ email: correu,
    options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
  if (error && error.status === 429) { $("f-codi").hidden = false; avisEntrada("Ya le hemos enviado un correo hace poco. Ábralo y pulse el enlace (solo sirve el último). Para pedir otro, espere un minuto."); return; }
  if (error) { avisEntrada("No se ha podido enviar el código. Revise el correo o contacte con GenIA Consultors."); return; }
  $("f-codi").hidden = false;
  avisEntrada("Le hemos enviado un correo: pulse el enlace, o escriba aquí el código si lo trae.");
});

$("f-codi").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { error } = await sb.auth.verifyOtp({ email: $("correu").value.trim(), token: $("codi").value.trim(), type: "email" });
  if (error) { avisEntrada("Código incorrecto o caducado."); return; }
  entra();
});

$("surt").addEventListener("click", async () => { await sb.auth.signOut(); location.reload(); });

// ------------------------------------------------------------------ espai de l'empresa
const registra = (e, accio, objecte) => sb.rpc("registra_acces", { p_empresa: e, p_accio: accio, p_objecte: objecte }).then(() => {}, () => {});
async function entra() {
  $("entrada").hidden = true;
  const { data: emps, error } = await sb.from("empreses").select("id, nom, llengua").order("nom");
  // Entrar es registra (principi 51), també si el compte no té cap empresa: així se sap que ha trobat la porta tancada.
  if (!error) registra(emps && emps.length ? emps[0].id : null, "entrar", "portal");
  if (error || !emps || !emps.length) {
    $("entrada").hidden = false;
    avisEntrada("Su usuario todavía no tiene ninguna empresa asignada.");
    return;
  }
  const sel = $("empresa");
  sel.replaceChildren(...emps.map((x) => new Option(x.nom, x.id)));
  sel.hidden = emps.length < 2;
  const obreLa = (id) => {
    L.tria(emps.find((x) => x.id === id).llengua);
    pintaFixos();
    obreEmpresa(id);
  };
  sel.onchange = () => obreLa(sel.value);
  $("qui").hidden = false;
  $("espai").hidden = false;
  obreLa(emps[0].id);
}

async function obreEmpresa(id) {
  empresa = id;
  tancaPagina();
  $("entregables").hidden = true;
  const [{ data }] = await Promise.all([
    sb.from("lliuraments").select("id, tipus, titol, publicat")
      .eq("empresa_id", id).eq("vigent", true).order("publicat", { ascending: false }),
    carregaEntregables(),
  ]);
  if (empresa !== id) return;   // mentre carregava, s'ha triat una altra empresa
  lliuraments = data || [];
  const tipus = [...new Set(lliuraments.map((l) => l.tipus))];
  const nav = $("pestanyes");
  const pest = (text, accio) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.textContent = text;
    b.onclick = () => { [...nav.children].forEach((x) => x.setAttribute("aria-selected", String(x === b))); accio(); };
    return b;
  };
  nav.replaceChildren(pest(t("Entregables"), () => obreEntregables()),
    ...tipus.map((k) => pest(t(NOMS[k] || k), () => obre(lliuraments.find((l) => l.tipus === k)))));
  // Sense cap licitació en preparació, la primera pàgina publicada; no una pestanya buida.
  nav.children[!model.expedients.length && tipus.length ? 1 : 0].click();
}

// ------------------------------------------------------------------ entregables (migració 0002)
let model = null;
async function carregaEntregables() {
  const de = empresa;
  const q = (taula, cols) => sb.from(taula).select(cols).eq("empresa_id", de);
  const [ex, dc, rt, dec] = await Promise.all([
    q("expedients", "clau, contingut, actualitzat, vigent").eq("vigent", true),
    q("entregables", "id, expedient_clau, pas, titol, format, ruta, versio, mida, publicat, vigent").eq("vigent", true)
      .order("publicat", { ascending: false }),
    q("retorns", "expedient_clau, pas, nom, creat, estat"),
    q("decisions", "expedient_clau, decisio, creada"),
  ]);
  if (empresa === de) model = { expedients: ex.data || [], docs: dc.data || [], retorns: rt.data || [], decisions: dec.data || [] };
}

async function obreEntregables(triat) {
  const de = empresa;
  tancaPagina();
  $("entregables").hidden = false;
  await carregaEntregables();
  if (empresa !== de || $("entregables").hidden) return;
  window.GeniaEntregables.pinta($("entregables"), model, ACCIONS, triat);
  if (!triat && model.expedients.length) registra(de, "veure", "entregables");
}

function avisa(text) {
  const m = document.createElement("div");
  m.className = "missatge"; m.setAttribute("role", "status"); m.textContent = text;
  document.body.append(m);
  setTimeout(() => m.remove(), 4500);
}

const ACCIONS = {
  avisa,
  async descarrega(d) {
    const nom = d.ruta.split("/").pop().replace(/^[0-9a-f]{12}-/, "");
    const { data, error } = await sb.storage.from("entregables").createSignedUrl(d.ruta, 60, { download: nom });
    if (error || !data) { avisa(t("No se ha podido descargar. Vuelva a intentarlo.")); return; }
    const a = document.createElement("a");
    a.href = data.signedUrl; a.rel = "noopener"; document.body.append(a); a.click(); a.remove();
    registra(empresa, "descarregar", "entregable:" + d.id);
  },
  async puja(clau, pas, fitxer) {
    const net = fitxer.name.normalize("NFKD").replace(/[^\w.-]+/g, "-").slice(-120);
    const ruta = `${empresa}/${clau}/${pas}/${Date.now()}-${net}`;
    avisa(t("Subiendo…"));
    const { error } = await sb.storage.from("retorns").upload(ruta, fitxer, { upsert: false, contentType: fitxer.type || undefined });
    if (error) { avisa(t("No se ha podido subir el archivo.")); return; }
    const { data: u } = await sb.auth.getUser();
    const r = await sb.from("retorns").insert({ empresa_id: empresa, expedient_clau: clau, pas, nom: fitxer.name.slice(0, 200),
      ruta, mida: fitxer.size, creat_per: u.user.id });
    avisa(t(r.error ? "El archivo se ha subido, pero no se ha registrado. Avise a GenIA Consultors." : "Recibido. GenIA Consultors lo revisará."));
    obreEntregables(clau);
  },
  async decideix(clau, decisio) {
    const { data: u } = await sb.auth.getUser();
    const { error } = await sb.from("decisions").insert({ empresa_id: empresa, expedient_clau: clau, decisio, creada_per: u.user.id });
    avisa(t(error ? "No se ha podido guardar la decisión." : decisio === "presentar" ? "Anotado: su empresa se presenta." : "Anotado: su empresa no se presenta."));
    obreEntregables(clau);
  },
};

// Cada pàgina s'obre en un marc nou: la que es tanca ja no pot desar res, encara que tingués un missatge a mig camí.
function tancaPagina() {
  const vell = $("pagina"), nou = vell.cloneNode(false);
  nou.removeAttribute("srcdoc");
  nou.hidden = true;
  vell.replaceWith(nou);
  oberta = null;
  subscripcions = {};
}

async function obre(l) {
  if (!l) return;
  const de = empresa;
  tancaPagina();
  $("entregables").hidden = true;
  $("pagina").hidden = false;
  oberta = l.id;
  const { data, error } = await sb.from("lliuraments").select("html").eq("id", l.id).single();
  if (empresa !== de || oberta !== l.id) return;   // s'ha obert una altra cosa mentre carregava
  if (error || !data) { avisa(t("No se ha podido abrir el documento. Vuelva a intentarlo.")); return; }
  $("pagina").srcdoc = ambPont(data.html);
  registra(empresa, "veure", l.tipus + ":" + l.id);
}

// ------------------------------------------------------------------ pont amb la pàgina
// Les pàgines fan servir window.claude.use("db"): collection(c).onSnapshot(...) i doc("c/id").set(...).
// Aquí ho imitem amb missatges cap al portal. Les pàgines que fa l'Engine criden, sense anomenar cap eina:
//   paginaDesa(col, fila) → promesa: «ajustes» (fila.canvis) o «peticiones» (fila.clau obligatòria: és com es desa)
// «Estratègia i plataformes» parla directament amb els mateixos missatges: escolta, desa, resposta i instantania.
const PONT = `<script>(function(){
  var n=0,esperes={},escoltes={};
  addEventListener("message",function(e){if(e.source!==parent)return;var m=e.data||{};
    if(m.genia==="resposta"&&esperes[m.n]){esperes[m.n][m.ok?0:1](m.error);delete esperes[m.n]}
    if(m.genia==="instantania"&&escoltes[m.col]){var docs=(m.docs||[]).map(function(d){return{id:d.id,data:function(){return d.data}}});
      escoltes[m.col].forEach(function(cb){try{cb({docs:docs})}catch(x){}})}});
  function envia(m){return new Promise(function(ok,ko){m.n=++n;m.genia="db";esperes[m.n]=[ok,ko];parent.postMessage(m,"*")})}
  var db={collection:function(c){return{onSnapshot:function(cb,err){(escoltes[c]=escoltes[c]||[]).push(cb);
      parent.postMessage({genia:"db",op:"escolta",col:c},"*");return function(){}}}},
    doc:function(p){var i=String(p).indexOf("/");var c=p.slice(0,i),id=p.slice(i+1);
      return{set:function(d){return envia({op:"desa",col:c,id:id,data:d})}}}};
  window.paginaDesa=function(c,f){var d={},k;for(k in f)d[k]=f[k];
    if(c==="ajustes"&&d.canvis!==undefined){d.cambios=d.canvis;delete d.canvis}
    if(c==="peticiones"&&!d.clau)return Promise.reject(new Error("falta la clau"));
    return envia({op:"desa",col:c,id:c==="peticiones"?String(d.clau):"nou",data:d})};
  window.claude={use:function(nom){return Promise.resolve(nom==="db"?db:null)}};
})();<\/script>`;

// El pont va just després de <head>, perquè el <!doctype> quedi el primer i s'executi abans que la pàgina.
function ambPont(html) {
  const m = /<head[^>]*>/i.exec(html);
  return m ? html.slice(0, m.index + m[0].length) + PONT + html.slice(m.index + m[0].length) : PONT + html;
}

window.addEventListener("message", async (e) => {
  const fr = $("pagina");
  if (e.source !== fr.contentWindow) return;           // només la pàgina oberta
  const m = e.data || {};
  if (m.genia !== "db" || !empresa) return;
  if (!oberta) return;
  if (m.op === "escolta" && (m.col === "peticiones" || m.col === "ajustes")) {
    subscripcions[m.col] = true;
    envia(m.col);
    if (!rellotge) rellotge = setInterval(() => Object.keys(subscripcions).forEach((c) => envia(c)), 60000);
    return;
  }
  if (m.op === "desa") {
    let r = { genia: "resposta", n: m.n, ok: false };
    try { await desa(m.col, String(m.id || ""), m.data || {}); r.ok = true; }
    catch (err) { r.error = "No se ha podido guardar."; }
    if (!fr.isConnected) return;                       // la pàgina ja s'ha tancat
    fr.contentWindow.postMessage(r, "*");
    if (subscripcions[m.col]) envia(m.col);
  }
});

async function desa(col, id, d) {
  if (col === "peticiones") {
    if (!id || id.length > 200) throw new Error("clau");
    const dades = { ...d }; delete dades.estado; delete dades.enlace; delete dades.fecha;
    const { error } = await sb.from("peticions").insert({ empresa_id: empresa, clau: id, dades });
    if (error && error.code !== "23505") throw error;   // ja encarregada: no és un error
    return;
  }
  if (col === "ajustes") {
    const { error } = await sb.from("ajustos").insert({
      empresa_id: empresa, canvis: Array.isArray(d.cambios) ? d.cambios : [d.cambios ?? null],
      nota: typeof d.nota === "string" ? d.nota.slice(0, 4000) : null,
    });
    if (error) throw error;
    return;
  }
  throw new Error("col·lecció no permesa");
}

async function envia(col, torna = true) {
  const fr = $("pagina"), de = empresa, pag = oberta;
  // Sense connexió: la pàgina es queda amb l'últim que sabia i es torna a provar una vegada, d'aquí a uns segons.
  const reintenta = () => { if (torna) setTimeout(() => { if (empresa === de && oberta === pag) envia(col, false); }, 3000); };
  let docs = [];
  if (col === "peticiones") {
    const { data, error } = await sb.from("peticions").select("clau, dades, estat, enllac, creada").eq("empresa_id", de);
    if (error) return reintenta();
    docs = (data || []).map((p) => ({ id: p.clau, data: { ...p.dades, estado: ESTAT_PET[p.estat] || p.estat,
      enlace: p.enllac || undefined, fecha: p.creada } }));
  } else if (col === "ajustes") {
    const { data, error } = await sb.from("ajustos").select("id, canvis, estat, nota, creat").eq("empresa_id", de);
    if (error) return reintenta();
    docs = (data || []).map((a) => ({ id: a.id, data: { cambios: a.canvis, estado: ESTAT_AJU[a.estat] || a.estat,
      nota: a.nota || undefined, fecha: a.creat } }));
  }
  if (empresa !== de || oberta !== pag) return;   // mai dades d'una empresa a la pàgina d'una altra
  if (fr.isConnected && fr.contentWindow) fr.contentWindow.postMessage({ genia: "instantania", col, docs }, "*");
}

inici();
