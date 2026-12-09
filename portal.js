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

const NOMS = { radar: "Licitaciones", fitxa: "Fichas", guia: "Guías", questionari: "Cuestionario", altres: "Otros" };
const ESTAT_PET = { encarregat: "encargado", en_preparacio: "en_preparacion", fitxa_llesta: "ficha_lista", descartat: "descartado" };
const ESTAT_AJU = { enviat: "enviado", revisat: "revisado", aplicat: "aplicado" };

let empresa = null;       // id de l'empresa triada
let lliuraments = [];
let subscripcions = {};   // col·lecció -> true si la pàgina l'escolta
let rellotge = null;

// ------------------------------------------------------------------ entrada
async function inici() {
  sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_IN" && !empresa && $("espai").hidden) entra(); });
  const { data } = await sb.auth.getSession();
  if (data.session) return entra();
  $("entrada").hidden = false;
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("error")) {
    history.replaceState(null, "", location.pathname);
    $("avis-entrada").textContent = "El enlace ya se ha usado o ha caducado. Pida un correo nuevo.";
  }
}

$("f-correu").addEventListener("submit", async (e) => {
  e.preventDefault();
  const correu = $("correu").value.trim();
  const boto = e.submitter || $("f-correu").querySelector("button");
  boto.disabled = true;
  setTimeout(() => { boto.disabled = false; }, 60000);   // Supabase només deixa un correu per minut
  $("avis-entrada").textContent = "Enviando…";
  // shouldCreateUser:false → només entren els usuaris que GenIA Consultors ha donat d'alta.
  const { error } = await sb.auth.signInWithOtp({ email: correu,
    options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
  if (error && error.status === 429) { $("f-codi").hidden = false; $("avis-entrada").textContent = "Ya le hemos enviado un correo hace poco. Ábralo y pulse el enlace (solo sirve el último). Para pedir otro, espere un minuto."; return; }
  if (error) { $("avis-entrada").textContent = "No se ha podido enviar el código. Revise el correo o contacte con GenIA Consultors."; return; }
  $("f-codi").hidden = false;
  $("avis-entrada").textContent = "Le hemos enviado un correo: pulse el enlace, o escriba aquí el código si lo trae.";
});

$("f-codi").addEventListener("submit", async (e) => {
  e.preventDefault();
  const { error } = await sb.auth.verifyOtp({ email: $("correu").value.trim(), token: $("codi").value.trim(), type: "email" });
  if (error) { $("avis-entrada").textContent = "Código incorrecto o caducado."; return; }
  entra();
});

$("surt").addEventListener("click", async () => { await sb.auth.signOut(); location.reload(); });

// ------------------------------------------------------------------ espai de l'empresa
async function entra() {
  $("entrada").hidden = true;
  const { data: emps, error } = await sb.from("empreses").select("id, nom").order("nom");
  if (error || !emps || !emps.length) {
    $("entrada").hidden = false;
    $("avis-entrada").textContent = "Su usuario todavía no tiene ninguna empresa asignada.";
    return;
  }
  const sel = $("empresa");
  sel.replaceChildren(...emps.map((x) => new Option(x.nom, x.id)));
  sel.hidden = emps.length < 2;
  sel.onchange = () => obreEmpresa(sel.value);
  $("qui").hidden = false;
  $("espai").hidden = false;
  obreEmpresa(emps[0].id);
}

async function obreEmpresa(id) {
  empresa = id;
  const { data } = await sb.from("lliuraments").select("id, tipus, titol, publicat")
    .eq("empresa_id", id).eq("vigent", true).order("publicat", { ascending: false });
  lliuraments = data || [];
  const tipus = [...new Set(lliuraments.map((l) => l.tipus))];
  const nav = $("pestanyes");
  nav.replaceChildren(...tipus.map((t) => {
    const b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "tab"); b.textContent = NOMS[t] || t;
    b.onclick = () => obre(lliuraments.find((l) => l.tipus === t), b);
    return b;
  }));
  $("buit").hidden = lliuraments.length > 0;
  $("pagina").hidden = !lliuraments.length;
  if (nav.firstChild) nav.firstChild.click();
}

async function obre(l, boto) {
  [...$("pestanyes").children].forEach((b) => b.setAttribute("aria-selected", String(b === boto)));
  const { data, error } = await sb.from("lliuraments").select("html").eq("id", l.id).single();
  if (error) return;
  subscripcions = {};
  $("pagina").srcdoc = ambPont(data.html);
  sb.rpc("registra_acces", { p_empresa: empresa, p_accio: "veure", p_objecte: l.tipus + ":" + l.id }).then(() => {}, () => {});
}

// ------------------------------------------------------------------ pont amb la pàgina
// Les pàgines fan servir window.claude.use("db"): collection(c).onSnapshot(...) i doc("c/id").set(...).
// Aquí ho imitem amb missatges cap al portal.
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
  if (m.op === "escolta" && (m.col === "peticiones" || m.col === "ajustes")) {
    subscripcions[m.col] = true;
    envia(m.col);
    if (!rellotge) rellotge = setInterval(() => Object.keys(subscripcions).forEach(envia), 60000);
    return;
  }
  if (m.op === "desa") {
    let r = { genia: "resposta", n: m.n, ok: false };
    try { await desa(m.col, String(m.id || ""), m.data || {}); r.ok = true; }
    catch (err) { r.error = "No se ha podido guardar."; }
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

async function envia(col) {
  const fr = $("pagina");
  let docs = [];
  if (col === "peticiones") {
    const { data } = await sb.from("peticions").select("clau, dades, estat, enllac, creada").eq("empresa_id", empresa);
    docs = (data || []).map((p) => ({ id: p.clau, data: { ...p.dades, estado: ESTAT_PET[p.estat] || p.estat,
      enlace: p.enllac || undefined, fecha: p.creada } }));
  } else if (col === "ajustes") {
    const { data } = await sb.from("ajustos").select("id, canvis, estat, nota, creat").eq("empresa_id", empresa);
    docs = (data || []).map((a) => ({ id: a.id, data: { cambios: a.canvis, estado: ESTAT_AJU[a.estat] || a.estat,
      nota: a.nota || undefined, fecha: a.creat } }));
  }
  if (fr.contentWindow) fr.contentWindow.postMessage({ genia: "instantania", col, docs }, "*");
}

inici();
