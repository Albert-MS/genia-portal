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
  $("correu").setAttribute("aria-label", text("Correo"));
  $("empresa").setAttribute("aria-label", t("Empresa"));
  $("pagina").title = t("Documento");
  document.title = "GenIA Consultors · " + text("Área de empresa");
}

// L'enllaç del correu porta «#entra=<clau d'un sol ús>»: la part de darrere el # no arriba mai al servidor de la web.
// Es fa servir sol si aquest navegador és el que ha demanat el correu (o ja hi havia entrat). Si no, surt un botó:
// alguns programes de correu obren els enllaços per revisar-los, i així no els poden gastar.
const DIES = Number(cfg.diesSessio) > 0 ? Number(cfg.diesSessio) : 30;   // el termini que diu el manual
const adreca = new URLSearchParams(location.hash.slice(1));   // es llegeix abans que supabase-js netegi l'adreça
const memoria = {   // en un navegador que no deixa desar res, el portal funciona igual, però no recorda
  llegeix(k) { try { return localStorage.getItem("portal-" + k); } catch { return null; } },
  desa(k, v) { try { v === null ? localStorage.removeItem("portal-" + k) : localStorage.setItem("portal-" + k, v); } catch { /* res */ } },
};
let via = adreca.get("access_token") ? "enllac" : "navegador";   // com s'ha entrat: queda al registre d'accessos

const surt = () => sb.auth.signOut({ scope: "local" });   // només aquest navegador; el mòbil o l'altre ordinador, no
function caducada() {
  const des = Number(memoria.llegeix("entrada"));
  if (!des) { memoria.desa("entrada", String(Date.now())); return false; }
  return Date.now() - des > DIES * 86400000;
}
function mostraEntrada(text) {
  $("entrada").hidden = false;
  $("correu").value = $("correu").value || memoria.llegeix("demanat") || "";
  if (text) text();
}
const enllacGastat = () => avisEntrada("Este enlace ya se ha usado o ha caducado. Pulse «Enviar el enlace» y recibirá uno nuevo.");

async function inici() {
  pintaFixos();
  // setTimeout: supabase-js no vol que se li demani res mentre avisa del canvi de sessió.
  // Amb l'enllaç de la primera entrada mana el formulari, encara que aquest navegador ja tingui una altra sessió oberta.
  sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_IN" && !primera) setTimeout(entra, 0); });
  if (adreca.get("primer")) return primeraVegada(adreca.get("primer"));
  const clau = adreca.get("entra");
  const { data } = await sb.auth.getSession();
  let sessio = Boolean(data.session);
  if (sessio && via === "navegador" && caducada()) {
    await surt();
    sessio = false;
    if (!clau) return mostraEntrada(() => avisEntrada("Hace tiempo que entró en este navegador. Por seguridad, vuelva a entrar."));
  }
  if (clau) {
    if (sessio || memoria.llegeix("demanat")) return entraAmbEnllac(clau, sessio);
    $("f-enllac").hidden = false;
    $("f-correu").hidden = true;
    mostraEntrada();
    $("f-enllac").addEventListener("submit", (e) => { e.preventDefault(); entraAmbEnllac(clau, false); }, { once: true });
    return;
  }
  if (sessio) return entra();
  if (adreca.get("error")) { history.replaceState(null, "", location.pathname); return mostraEntrada(enllacGastat); }
  mostraEntrada();
}

// Obrir l'enllaç en una pestanya que ja té el portal obert només canvia el «#»: cal tornar a començar.
window.addEventListener("hashchange", () => { if (/^#(entra|primer)=/.test(location.hash)) location.reload(); });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !$("espai").hidden && caducada()) surt().then(() => location.reload());
});

async function entraAmbEnllac(clau, sessio) {
  via = "enllac";
  const { error } = await sb.auth.verifyOtp({ token_hash: clau, type: "email" });
  if (error && !error.status) {   // sense connexió, la clau continua bona: no es treu de l'adreça
    via = "navegador";
    return mostraEntrada(() => avisEntrada("No hay conexión. Vuelva a abrir el enlace del correo."));
  }
  history.replaceState(null, "", location.pathname);
  if (!error) return entra();
  via = "navegador";
  if (sessio) return entra();     // l'enllaç ja no val, però aquest navegador ja hi havia entrat
  $("f-enllac").hidden = true;
  $("f-correu").hidden = false;
  mostraEntrada(enllacGastat);
}

// Per què no s'ha pogut entrar amb contrasenya. No diu mai si l'adreça té compte.
function motiu(error, altres) {
  if (!error.status || error.status >= 500) return "No hay conexión. Vuelva a intentarlo.";
  return error.status === 429 ? "Demasiados intentos seguidos. Espere unos minutos y vuelva a probar." : altres;
}

// La primera entrada: el correu que envia el consultor porta «#primer=<clau provisional>». La persona escriu la seva
// adreça i tria la contrasenya, i la clau provisional deixa de valer. Obrir l'enllaç, sol, no gasta ni obre res.
let primera = Boolean(adreca.get("primer"));   // el formulari de la primera entrada és a la vista
let posantClau = false;   // entre que s'entra amb la clau provisional i es desa la nova, el portal no s'obre
function primeraVegada(provisional) {
  $("f-primer").hidden = false;
  $("f-correu").hidden = true;
  mostraEntrada();
  $("veu-clau").onchange = (e) => { $("clau-nova").type = e.target.checked ? "text" : "password"; };
  $("ja-en-tinc").onclick = () => {
    primera = false;
    history.replaceState(null, "", location.pathname);
    $("f-primer").hidden = true;
    $("f-correu").hidden = false;
    $("correu").value = $("correu-primer").value;
    avisEntrada("");
  };
  $("f-primer").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (posantClau) return;
    posantClau = true;
    avisEntrada("Entrando…");
    const falla = (text) => { posantClau = false; avisEntrada(text); };
    const r = await sb.auth.signInWithPassword({ email: $("correu-primer").value.trim(), password: provisional });
    if (r.error) return falla(motiu(r.error, "Compruebe que el correo es el mismo donde ha recibido el mensaje. Si ya eligió una contraseña, pulse «Ya tengo contraseña». Si no, este enlace ya no vale: pida otro a GenIA Consultors."));
    const { error } = await sb.auth.updateUser({ password: $("clau-nova").value });
    if (error) {
      await surt();   // sense contrasenya pròpia no s'entra
      return falla(motiu(error, "Esta contraseña no se puede usar. Elija otra más larga o menos habitual."));
    }
    posantClau = primera = false;
    history.replaceState(null, "", location.pathname);
    $("clau-nova").value = "";
    via = "contrasenya";
    entra();
  });
}

$("f-correu").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (e.submitter && e.submitter.id === "envia") return demanaEnllac();
  if (!$("clau").value) return avisEntrada("Escriba su contraseña.");
  avisEntrada("Entrando…");
  via = "contrasenya";
  const { error } = await sb.auth.signInWithPassword({ email: $("correu").value.trim(), password: $("clau").value });
  if (error) { via = "navegador"; return avisEntrada(motiu(error, "El correo o la contraseña no son correctos.")); }
  $("clau").value = "";
  avisEntrada("");
  entra();
});

async function demanaEnllac() {
  const correu = $("correu").value.trim();
  const boto = $("envia");
  boto.disabled = true;
  setTimeout(() => { boto.disabled = false; }, 60000);   // Supabase només deixa un correu per minut
  avisEntrada("Enviando…");
  // shouldCreateUser:false → només entren els usuaris que GenIA Consultors ha donat d'alta.
  const { error } = await sb.auth.signInWithOtp({ email: correu,
    options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
  if (error && (!error.status || error.status >= 500)) {
    boto.disabled = false;
    avisEntrada("Ahora no podemos enviar correos. Vuelva a intentarlo en unos minutos o contacte con GenIA Consultors.");
    return;
  }
  // La resta d'errors (adreça desconeguda, massa seguit) responen igual que si tot anés bé: la pàgina no diu qui té accés.
  memoria.desa("demanat", correu);
  $("f-codi").hidden = false;
  avisEntrada("Si esta dirección tiene acceso, recibirá un correo en un par de minutos. Pulse el botón «Entrar» del último que le llegue. Si no llega, mire la carpeta de correo no deseado o contacte con GenIA Consultors.");
}

$("f-codi").addEventListener("submit", async (e) => {
  e.preventDefault();
  via = "codi";
  const { error } = await sb.auth.verifyOtp({ email: $("correu").value.trim(), token: $("codi").value.trim(), type: "email" });
  if (error) { via = "navegador"; avisEntrada("Código incorrecto o caducado."); return; }
  entra();
});

$("surt").addEventListener("click", async () => {
  await surt();
  memoria.desa("entrada", null);
  location.replace(location.pathname);
});

// ------------------------------------------------------------------ espai de l'empresa
const registra = (e, accio, objecte) => sb.rpc("registra_acces", { p_empresa: e, p_accio: accio, p_objecte: objecte }).then(() => {}, () => {});

// Segon pas de l'equip consultor (M-2026-108): el seu compte veu totes les empreses. Qui ho fa complir és la base de dades
// (migració 0010): sense el codi, no dona res. Aquí només es demana. A les empreses no se'ls demana mai.
let segon = null;   // {factor}: el formulari del segon pas és a la vista (supabase-js torna a avisar cada vegada que es torna a la pestanya)
async function faltaSegonPas() {
  const { data: s } = await sb.auth.getSession();
  const jo = s && s.session && s.session.user ? s.session.user.id : "";
  const { data: equip, error } = await sb.from("consultors").select("usuari_id").eq("usuari_id", jo);
  if (error) return "No se ha podido abrir su espacio. Vuelva a cargar la página.";
  if (!equip.length) return null;
  const nivell = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (nivell.data && nivell.data.currentLevel === "aal2") return null;
  const falla = "No se ha podido preparar el segundo paso. Vuelva a cargar la página.";
  const factors = await sb.auth.mfa.listFactors();
  if (factors.error) return falla;
  let factor = factors.data.totp.find((f) => f.status === "verified");
  if (!factor) {
    // Un intent anterior a mitges no serveix: es treu i es fa un dibuix nou.
    for (const f of factors.data.all.filter((x) => x.factor_type === "totp" && x.status !== "verified")) await sb.auth.mfa.unenroll({ factorId: f.id });
    const nou = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Portal", issuer: "GenIA Consultors" });
    if (nou.error) return falla;
    factor = nou.data;
    const svg = factor.totp.qr_code.replace(/^data:[^,]*,/, "");
    $("segon-qr").src = "data:image/svg+xml;utf-8," + encodeURIComponent(svg);
    $("segon-clau").textContent = factor.totp.secret;
    $("segon-alta").hidden = false;
  }
  segon = { factor: factor.id };
  $("f-segon").hidden = false;
  $("f-correu").hidden = $("f-codi").hidden = $("f-enllac").hidden = $("f-primer").hidden = true;
  return "";
}
$("segon-surt").onclick = () => $("surt").click();
$("f-segon").addEventListener("submit", async (e) => {
  e.preventDefault();
  const boto = $("f-segon").querySelector(".boto");
  if (boto.disabled) return;
  boto.disabled = true;
  avisEntrada("Entrando…");
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: segon.factor, code: $("segon-codi").value.replace(/\s/g, "") });
  boto.disabled = false;
  $("segon-codi").value = "";
  if (error) return avisEntrada(motiu(error, "El código no es correcto. Espere a que cambie en el móvil y escriba el nuevo."));
  segon = null;
  $("segon-qr").removeAttribute("src");   // la clau del dibuix no queda a la pàgina
  $("segon-clau").textContent = "";
  $("f-segon").hidden = $("segon-alta").hidden = true;
  avisEntrada("");
  entra();
});

let entrant = false;   // l'avís de supabase-js i qui ha verificat la clau arriben alhora: s'entra una sola vegada
async function entra() {
  if (posantClau || entrant || segon || !$("espai").hidden) return;
  entrant = true;
  if (via !== "navegador") memoria.desa("entrada", String(Date.now()));
  memoria.desa("demanat", null);
  const falta = await faltaSegonPas();
  if (falta !== null) {
    entrant = false;
    $("entrada").hidden = false;
    avisEntrada(falta);
    if (segon) $("segon-codi").focus();
    return;
  }
  $("entrada").hidden = true;
  const { data: emps, error } = await sb.from("empreses").select("id, nom, llengua").order("nom");
  // Entrar es registra (principi 51) amb la via, també si el compte no té cap empresa: així se sap que ha trobat la porta tancada.
  if (!error) registra(emps && emps.length ? emps[0].id : null, "entrar", "portal:" + via);
  if (error || !emps || !emps.length) {
    entrant = false;
    $("entrada").hidden = false;
    if (error) avisEntrada("No se ha podido abrir su espacio. Vuelva a cargar la página.");
    else avisEntrada("Su usuario todavía no tiene ninguna empresa asignada.");
    return;
  }
  const { data: jo } = await sb.auth.getUser();
  const { data: vincles } = await sb.from("membres").select("empresa_id, rol").eq("usuari_id", jo && jo.user ? jo.user.id : "");
  nomesMira = new Set((vincles || []).filter((v) => v.rol === "lectura").map((v) => v.empresa_id));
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
  $("nomes-mira").hidden = !nomesMira.has(id);
  const [{ data }] = await Promise.all([
    sb.from("lliuraments").select("id, tipus, titol, publicat, actualitzat")
      .eq("empresa_id", id).eq("vigent", true).order("publicat", { ascending: false }),
    carregaEntregables(),
  ]);
  if (empresa !== id) return;   // mentre carregava, s'ha triat una altra empresa
  lliuraments = data || [];
  // De cada tipus, l'última; de les fitxes i «Otros», l'última de cada títol (M-2026-105). Venen ordenades: la més nova primer.
  const diversos = ["fitxa", "altres"];
  const clau = (l) => l.tipus + (diversos.includes(l.tipus) ? "|" + l.titol : "");
  const pagines = lliuraments.filter((l, i) => lliuraments.findIndex((x) => clau(x) === clau(l)) === i);
  const ordre = [...new Set(pagines.map((l) => l.tipus))];
  pagines.sort((a, b) => ordre.indexOf(a.tipus) - ordre.indexOf(b.tipus));
  const nav = $("pestanyes");
  const pest = (text, accio, dia) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.textContent = text;
    if (dia) {   // la mateixa data que diu el document a dalt (principi 52)
      const s = document.createElement("small");
      s.textContent = " " + dia; s.title = t("Última actualización");
      b.append(s);
    }
    b.onclick = () => { [...nav.children].forEach((x) => x.setAttribute("aria-selected", String(x === b))); accio(); };
    return b;
  };
  nav.replaceChildren(pest(t("Entregables"), () => obreEntregables()),
    ...pagines.map((l) => {
      const sola = pagines.filter((x) => x.tipus === l.tipus).length === 1;
      return pest(sola ? t(NOMS[l.tipus] || l.tipus) : l.titol, () => obre(l), window.GeniaEntregables.dia(l.actualitzat));
    }));
  // Sense cap licitació en preparació, la primera pàgina publicada; no una pestanya buida.
  nav.children[!model.expedients.length && pagines.length ? 1 : 0].click();
}

// ------------------------------------------------------------------ entregables (migració 0002)
let model = null;
async function carregaEntregables() {
  const de = empresa;
  const q = (taula, cols) => sb.from(taula).select(cols).eq("empresa_id", de);
  const [ex, dc, rt, dec] = await Promise.all([
    q("expedients", "clau, contingut, actualitzat, vigent").eq("vigent", true),
    q("entregables", "id, expedient_clau, pas, titol, format, ruta, versio, mida, publicat, actualitzat, vigent").eq("vigent", true)
      .order("publicat", { ascending: false }),
    q("retorns", "expedient_clau, pas, nom, creat, estat"),
    q("decisions", "expedient_clau, decisio, creada"),
  ]);
  if (empresa === de) model = { nomesMira: nomesMira.has(de), expedients: ex.data || [], docs: dc.data || [], retorns: rt.data || [], decisions: dec.data || [] };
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

let nomesMira = new Set();   // empreses on aquesta persona només mira (0009). Qui ho fa complir és la base de dades; aquí només s'explica
const SENSE_PERMIS = "Su acceso es solo de consulta: esto lo hace la persona autorizada de su empresa.";

// Un fitxer, a la carpeta privada de l'empresa. Torna on s'ha desat.
async function pujaFitxer(de, clau, pas, fitxer) {
  const net = fitxer.name.normalize("NFKD").replace(/[^\w.-]+/g, "-").slice(-120);
  const ruta = `${de}/${clau}/${pas}/${Date.now()}-${net}`;
  const { error } = await sb.storage.from("retorns").upload(ruta, fitxer, { upsert: false, contentType: fitxer.type || undefined });
  if (error) throw error;
  const { data: u } = await sb.auth.getUser();
  const r = await sb.from("retorns").insert({ empresa_id: de, expedient_clau: clau, pas, nom: fitxer.name.slice(0, 200), ruta, mida: fitxer.size, creat_per: u.user.id });
  if (r.error) throw Object.assign(new Error("registre"), { registre: true });
  return ruta;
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
    avisa(t("Subiendo…"));
    let text = "Recibido. GenIA Consultors lo revisará.";
    try { await pujaFitxer(empresa, clau, pas, fitxer); }
    catch (e) { text = e.registre ? "El archivo se ha subido, pero no se ha registrado. Avise a GenIA Consultors." : "No se ha podido subir el archivo."; }
    avisa(t(text));
    if (text === "No se ha podido subir el archivo.") return;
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
  const esb = await preparaEsborrany(l, data.html);
  if (empresa !== de || oberta !== l.id) return;
  $("pagina").srcdoc = ambPont(data.html, esb);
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
    if(m.genia==="resposta"&&esperes[m.n]){esperes[m.n][m.ok?0:1](m.ok?m.valor:new Error(m.error));delete esperes[m.n]}
    if(m.genia==="instantania"&&escoltes[m.col]){var docs=(m.docs||[]).map(function(d){return{id:d.id,data:function(){return d.data}}});
      escoltes[m.col].forEach(function(cb){try{cb({docs:docs,nomesMira:!!m.nomesMira})}catch(x){}})}});
  function envia(m){return new Promise(function(ok,ko){m.n=++n;m.genia="db";esperes[m.n]=[ok,ko];parent.postMessage(m,"*")})}
  var db={collection:function(c){return{onSnapshot:function(cb,err){(escoltes[c]=escoltes[c]||[]).push(cb);
      parent.postMessage({genia:"db",op:"escolta",col:c},"*");return function(){}}}},
    doc:function(p){var i=String(p).indexOf("/");var c=p.slice(0,i),id=p.slice(i+1);
      return{set:function(d){return envia({op:"desa",col:c,id:id,data:d})}}}};
  window.paginaDesa=function(c,f){var d={},k;for(k in f)d[k]=f[k];
    if(c==="ajustes"&&d.canvis!==undefined){d.cambios=d.canvis;delete d.canvis}
    if(c==="peticiones"&&!d.clau)return Promise.reject(new Error("falta la clau"));
    return envia({op:"desa",col:c,id:c==="peticiones"?String(d.clau):"nou",data:d})};
  window.paginaEscolta=function(c,cb){db.collection(c).onSnapshot(cb)};
  window.paginaFitxers={desa:function(k,f){return envia({op:"fitxer-desa",k:k,fitxer:f})},llegeix:function(k){return envia({op:"fitxer-llegeix",k:k})},
    treu:function(k){return envia({op:"fitxer-treu",k:k})},puja:function(clau,pas,f){return envia({op:"puja",clau:clau,pas:pas,fitxer:f})}};
  var E=__ESBORRANY__;if(E){var M=Object.assign(Object.create(null),E),avisa=function(k,v){parent.postMessage({genia:"db",op:"esborrany",k:k,v:v},"*")};
    Object.defineProperty(window,"localStorage",{configurable:true,value:{getItem:function(k){return k in M?M[k]:null},setItem:function(k,v){M[k]=String(v);avisa(k,M[k])},
      removeItem:function(k){delete M[k];avisa(k,null)},key:function(i){var l=Object.keys(M);return i<l.length?l[i]:null},get length(){return Object.keys(M).length}}})}
  window.claude={use:function(nom){return Promise.resolve(nom==="db"?db:null)}};
})();<\/script>`;

// El pont va just després de <head>, perquè el <!doctype> quedi el primer i s'executi abans que la pàgina.
function ambPont(html, esb) {
  const m = /<head[^>]*>/i.exec(html);
  const pont = PONT.split("__ESBORRANY__").join(JSON.stringify(esb || null).replace(/</g, "\\u003c"));
  return m ? html.slice(0, m.index + m[0].length) + pont + html.slice(m.index + m[0].length) : pont + html;
}

// El que s'escriu a una pàgina i encara no s'ha enviat (M-2026-131). La pàgina viu en un marc aïllat, sense memòria pròpia:
// el portal l'hi guarda en aquest navegador, a part per a cada persona, empresa i pàgina, i només li torna el seu.
const esborranys = {
  clau: null, dades: null, avisat: false,
  obre(clau) {
    this.clau = clau;
    try { this.dades = JSON.parse(memoria.llegeix(clau)) || { t: 0, v: {} }; } catch { this.dades = { t: 0, v: {} }; }
    return this.dades;
  },
  desa() { try { localStorage.setItem("portal-" + this.clau, JSON.stringify(this.dades)); } catch { if (!this.avisat) { this.avisat = true; avisa(t("Este navegador no puede guardar lo que escribe. Envíelo antes de cerrar la página.")); } } },
  posa(k, v) {
    if (!this.clau || typeof k !== "string" || k.length > 300 || (v !== null && typeof v !== "string")) return;
    if (v === null) delete this.dades.v[k]; else this.dades.v[k] = v;
    this.dades.t = Date.now();
    this.desa();
  },
  // Si el que es va enviar (potser des d'un altre aparell) és més nou que el que hi ha aquí, mana l'enviament. El que no va
  // viatjar perquè és personal es queda com estava.
  posaEnviat(m, quan) {
    const d = this.dades;
    if (!m || typeof m !== "object" || !m.valors || !Array.isArray(m.prefixos) || !(Date.parse(quan) > d.t)) return;
    const no = new Set(m.privades || []);
    Object.keys(d.v).forEach((k) => { if (!no.has(k) && !(k in m.valors) && m.prefixos.some((p) => k.startsWith(p))) delete d.v[k]; });
    Object.entries(m.valors).forEach(([k, v]) => { if (typeof v === "string" && m.prefixos.some((p) => k.startsWith(p))) d.v[k] = v; });
    d.t = Date.parse(quan);
    this.desa();
  },
};
async function preparaEsborrany(l, html) {
  const pla = /data-envia-pla='([a-z0-9-]+)' data-versio='([a-z0-9]+)'/.exec(html);
  esborranys.clau = null;
  if (!pla && l.tipus !== "questionari") return null;
  const de = empresa, canviada = () => empresa !== de || oberta !== l.id;   // s'ha obert una altra pàgina mentre s'esperava
  const { data: s } = await sb.auth.getSession();
  if (canviada()) return null;
  const jo = s && s.session && s.session.user ? s.session.user.id : "";
  const d = esborranys.obre(["esborrany", jo, de, pla ? pla[1] : l.tipus].join("|"));
  if (pla) {
    const { data } = await sb.from("ajustos").select("canvis, creat").eq("empresa_id", de).order("creat", { ascending: false });
    if (canviada()) return null;
    for (const a of data || []) {
      const r = (Array.isArray(a.canvis) ? a.canvis : []).find((c) => c && c.pagina === pla[1] && c.camp === "respostes");
      if (r) { if (r.versio === pla[2] && r.valor) esborranys.posaEnviat(r.valor.memoria, a.creat); break; }
    }
  }
  return d.v;
}

// Els fitxers triats i encara no enviats, també en aquest navegador.
function caixaFitxers(mode, accio) {
  return new Promise((ok, ko) => {
    const q = indexedDB.open("portal-esborranys", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("fitxers");
    q.onerror = () => ko(q.error);
    q.onsuccess = () => {
      const tr = q.result.transaction("fitxers", mode), r = accio(tr.objectStore("fitxers"));
      tr.oncomplete = () => { q.result.close(); ok(r && r.result); };
      tr.onerror = tr.onabort = () => { q.result.close(); ko(tr.error); };
    };
  });
}
const MAX_FITXER = 25 * 1048576;
const FORMATS = /\.(pdf|docx?|xlsx?|odt|ods|jpe?g|png|heic|webp|zip|txt|eml|msg|p7m|xsig)$/i;
async function fitxers(m) {
  if (!esborranys.clau || typeof (m.k ?? "") !== "string") throw new Error("fitxer");
  const k = esborranys.clau + "|" + m.k;
  if (m.op === "fitxer-llegeix") return (await caixaFitxers("readonly", (c) => c.get(k))) || null;
  if (m.op === "fitxer-treu") return void await caixaFitxers("readwrite", (c) => c.delete(IDBKeyRange.bound(k, k + "\uffff")));
  if (!(m.fitxer instanceof Blob) || !m.fitxer.name || m.fitxer.size > MAX_FITXER || !FORMATS.test(m.fitxer.name)) throw new Error("fitxer");
  if (m.op === "fitxer-desa") return void await caixaFitxers("readwrite", (c) => c.put(m.fitxer, k));
  if (nomesMira.has(empresa) || !/^pla-[a-z0-9-]{1,120}$/.test(m.clau) || m.pas !== "acreditacio") throw new Error("només mira");
  return pujaFitxer(empresa, m.clau, m.pas, m.fitxer);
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
  if (m.op === "esborrany") return esborranys.posa(m.k, m.v);
  if (/^(fitxer-(desa|llegeix|treu)|puja)$/.test(m.op)) {
    const r = { genia: "resposta", n: m.n, ok: false };
    try { r.valor = await fitxers(m); r.ok = true; } catch { r.error = "No se ha podido guardar."; }
    if (fr.isConnected) fr.contentWindow.postMessage(r, "*");
    return;
  }
  if (m.op === "desa") {
    let r = { genia: "resposta", n: m.n, ok: false };
    try { await desa(m.col, String(m.id || ""), m.data || {}); r.ok = true; if (esborranys.clau && fr.isConnected) { esborranys.dades.t = Date.now(); esborranys.desa(); } }
    catch (err) { r.error = "No se ha podido guardar."; }
    if (!fr.isConnected) return;                       // la pàgina ja s'ha tancat
    fr.contentWindow.postMessage(r, "*");
    if (subscripcions[m.col]) envia(m.col);
  }
});

async function desa(col, id, d) {
  if (nomesMira.has(empresa)) { avisa(t(SENSE_PERMIS)); throw new Error("només mira"); }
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
  if (fr.isConnected && fr.contentWindow) fr.contentWindow.postMessage({ genia: "instantania", col, docs, nomesMira: nomesMira.has(de) }, "*");
}

inici();
