// «Entregables» de l'empresa: el camí fins a presentar cada licitació, les dates i els documents.
// Només pinta: les dades arriben ja filtrades per la base de dades (cada empresa, les seves) i
// les accions (descarregar, pujar, decidir) les fa qui crida. Tot el text entra amb textContent:
// cap dada es converteix en HTML.
"use strict";
(function () {
  const QUI = { empresa: ["Su empresa", "warn"], consultor: ["GenIA Consultors", "info"], organ: ["Órgano de contratación", "gris"] };
  const ESTAT = { fet: ["Hecho", "ok"], en_curs: ["En curso", "warn"], pendent: ["Pendiente", "gris"], no_cal: ["No hace falta", "gris"] };
  const FMT = { docx: "Word", pdf: "PDF", xlsx: "Excel", txt: "Texto", html: "Página", zip: "ZIP" };
  const MAX_MB = 25;

  const t = (text, v) => window.GeniaLlengua.t(text, v);

  function h(tag, attrs, ...fills) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (const f of fills.flat()) if (f !== null && f !== undefined && f !== false) e.append(f instanceof Node ? f : String(f));
    return e;
  }
  const tag = (txt, cls) => h("span", { class: "tag " + cls }, txt);

  // dates: "2026-12-21" o "2026-12-21T18:00:00+01:00"; es mostren a l'hora de Madrid
  function data(s) {
    if (!s) return null;
    const d = new Date(s.length === 10 ? s + "T23:59:00+01:00" : s);
    return isNaN(d) ? null : d;
  }
  const fmtD = (d, ambHora) => {
    if (!(d instanceof Date) || isNaN(d)) return "";
    const o = { timeZone: "Europe/Madrid", day: "2-digit", month: "2-digit", year: "numeric" };
    if (ambHora) Object.assign(o, { hour: "2-digit", minute: "2-digit" });
    return new Intl.DateTimeFormat("es-ES", o).format(d).replace(",", " ·");
  };
  const diaMadrid = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d);
  function falten(d, ara) {
    const dies = Math.round((Date.parse(diaMadrid(d)) - Date.parse(diaMadrid(ara))) / 86400000);
    if (d < ara) return { txt: t("Pasada"), cls: "passada", dies };
    if (dies === 0) return { txt: t("Hoy"), cls: "urgent", dies };
    if (dies === 1) return { txt: t("Mañana"), cls: "urgent", dies };
    return { txt: t("En {n} días", { n: dies }), cls: dies <= 3 ? "urgent" : dies <= 7 ? "prop" : "", dies };
  }

  // La data de l'última actualització arriba com la diu el document: «2026-05-04» o, a l'hora de Madrid, «2026-05-04T09:30».
  function dia(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?$/.exec(s || "");
    return m ? `${m[3]}/${m[2]}/${m[1]}` + (m[4] ? " " + m[4] : "") : "";
  }

  function ultimaDecisio(decisions, clau) {
    return (decisions || []).filter((x) => x.expedient_clau === clau)
      .sort((a, b) => String(b.creada).localeCompare(String(a.creada)))[0] || null;
  }

  // ------------------------------------------------------------------ una licitació
  function pintaExpedient(model, exp, accions, ara) {
    const c = exp.contingut || {};
    const clau = exp.clau;
    const docs = (model.docs || []).filter((d) => d.expedient_clau === clau && d.vigent !== false);
    const retorns = (model.retorns || []).filter((r) => r.expedient_clau === clau);
    const dec = ultimaDecisio(model.decisions, clau);
    const passos = (c.passos || []).map((p) => {
      if (p.clau === "decisio" && dec) return { ...p, estat: dec.decisio === "presentar" ? "fet" : "no_cal" };
      return p;
    });
    const tocaEmpresa = passos.filter((p) => p.qui === "empresa" && (p.estat === "pendent" || p.estat === "en_curs"));
    const seguentToca = tocaEmpresa[0] ? tocaEmpresa[0].clau : null;
    const futures = (c.dates || []).map((x) => ({ ...x, d: data(x.data) })).filter((x) => x.d && x.d >= ara)
      .sort((a, b) => a.d - b.d);
    const propera = futures[0];

    const kp = [];
    if (propera) {
      const f = falten(propera.d, ara);
      kp.push(h("div", { class: "kpi" + (f.dies <= 3 ? " alert" : f.dies <= 7 ? " warn" : "") },
        h("div", { class: "l" }, t("Próxima fecha")), h("div", { class: "v" }, f.txt),
        h("div", { class: "n" }, `${propera.etiqueta} · ${fmtD(propera.d, propera.data.length > 10)}`)));
    }
    kp.push(h("div", { class: "kpi" + (tocaEmpresa.length ? " warn" : " ok") },
      h("div", { class: "l" }, t("Le toca a su empresa")),
      h("div", { class: "v" }, tocaEmpresa.length ? t(tocaEmpresa.length === 1 ? "{n} paso" : "{n} pasos", { n: tocaEmpresa.length }) : t("Nada ahora")),
      h("div", { class: "n" }, tocaEmpresa[0] ? t("Primero: {t}", { t: tocaEmpresa[0].titol }) : t("Todo lo suyo está hecho."))));
    kp.push(h("div", { class: "kpi" }, h("div", { class: "l" }, t("Documentos para descargar")),
      h("div", { class: "v" }, String(docs.length)), h("div", { class: "n" }, t("Word y PDF listos, por paso."))));
    kp.push(h("div", { class: "kpi" + (dec ? (dec.decisio === "presentar" ? " ok" : "") : " warn") },
      h("div", { class: "l" }, t("Su decisión")),
      h("div", { class: "v" }, t(dec ? (dec.decisio === "presentar" ? "Se presenta" : "No se presenta") : "Pendiente")),
      h("div", { class: "n" }, dec ? (fmtD(new Date(dec.creada)) ? t("Indicada el {d}.", { d: fmtD(new Date(dec.creada)) }) : t("Indicada.")) : t(model.nomesMira ? "La indica la persona autorizada de su empresa." : "Indíquela en el paso 1."))));

    // què es compra
    const qec = h("div", { class: "card" }, h("h2", {}, t("Qué se compra")),
      h("div", { class: "scroll" }, h("table", { class: "apila" }, h("tbody", {},
        (c.que_es_compra || []).map((r) => h("tr", {}, h("td", { class: "et" }, r.etiqueta), h("td", {}, r.valor,
          r.font ? h("div", { class: "doc" }, r.font) : null)))))));

    // dates
    const totes = (c.dates || []).map((x) => ({ ...x, d: data(x.data) })).filter((x) => x.d).sort((a, b) => a.d - b.d);
    const dts = h("div", { class: "card" }, h("h2", {}, t("Fechas")),
      h("ol", { class: "dates" }, totes.map((x) => {
        const f = falten(x.d, ara);
        return h("li", { class: f.cls }, h("div", { class: "d" }, fmtD(x.d, x.data.length > 10)),
          h("div", { class: "e" }, x.etiqueta), tag(f.txt, f.cls === "urgent" ? "no" : f.cls === "prop" ? "warn" : "gris"),
          x.nota ? h("div", { class: "doc" }, x.nota) : null);
      })));

    // camí
    const cami = h("ol", { class: "cami" }, passos.map((p) => {
      const [quiTxt, quiCls] = QUI[p.qui] || [p.qui, "gris"];
      const [estTxt, estCls] = ESTAT[p.estat] || [p.estat, "gris"];
      const pdocs = docs.filter((d) => d.pas === p.clau);
      const pret = retorns.filter((r) => r.pas === p.clau);
      const fins = data(p.fins);
      const cos = h("div", { class: "pas" },
        h("div", { class: "cap" }, h("h3", {}, p.titol), h("div", { class: "xips" }, tag(t(quiTxt), quiCls), tag(t(estTxt), estCls))),
        p.nota ? h("p", {}, p.nota) : null,
        fins ? h("div", { class: "fins" }, t("Antes del {d}", { d: fmtD(fins, p.fins.length > 10) })) : null,
        pdocs.length ? h("ul", { class: "docs" }, pdocs.map((d) => h("li", {},
          h("div", { class: "f" }, h("span", { class: "ic " + d.format }, t(FMT[d.format] || d.format).toUpperCase().slice(0, 4)),
            h("div", {}, h("div", { class: "nom" }, d.titol),
              h("div", { class: "meta" }, [t(FMT[d.format] || d.format), d.versio, dia(d.actualitzat) || (d.publicat ? fmtD(new Date(d.publicat)) : null)]
                .filter(Boolean).join(" · ")))),
          h("button", { class: "boto sec", type: "button", onclick: () => accions.descarrega(d) }, t("Descargar"))))) : null);
      const acc = h("div", { class: "accions" });
      if (p.clau === "decisio" && !dec && !model.nomesMira) {
        acc.append(h("button", { class: "boto", type: "button", onclick: () => accions.decideix(clau, "presentar") }, t("Sí, nos presentamos")),
          h("button", { class: "boto sec", type: "button", onclick: () => accions.decideix(clau, "no_presentar") }, t("No nos presentamos")));
      }
      if (p.retorn && !model.nomesMira && p.estat !== "fet" && p.estat !== "no_cal") {
        const inp = h("input", { type: "file", accept: p.retorn_accepta || ".pdf,.docx,.xlsx,.jpg,.jpeg,.png,.zip,.txt,.eml,.msg",
          onchange: (e) => {
            const f = e.target.files && e.target.files[0];
            e.target.value = "";
            if (!f) return;
            if (f.size > MAX_MB * 1048576) { accions.avisa(t("El archivo supera {n} MB.", { n: MAX_MB })); return; }
            accions.puja(clau, p.clau, f);
          } });
        acc.append(h("label", { class: "puja" }, inp, p.retorn_text || t("Subir documento")));
        if (p.retorn_enganxar) {
          // Pegar el texto tal cual (p. ej. copiado de la Plataforma o de un correo): se guarda como .txt.
          const ta = h("textarea", { class: "enganxa", rows: "8", maxlength: "200000",
            "aria-label": p.retorn_enganxar, placeholder: t("Pegue aquí el texto tal como lo ha recibido.") });
          const envia = h("button", { class: "boto", type: "button", onclick: () => {
            const text = ta.value.trim();
            if (!text) { accions.avisa(t("No hay texto para enviar.")); return; }
            const dia = new Date().toISOString().slice(0, 10);
            accions.puja(clau, p.clau, new File([text], `${p.retorn_fitxer || "texto"}-${dia}.txt`, { type: "text/plain" }));
          } }, t("Enviar el texto"));
          const caixa = h("div", { class: "enganxa-caixa", hidden: true }, ta, envia);
          acc.append(h("button", { class: "boto sec", type: "button", "aria-expanded": "false", onclick: (e) => {
            caixa.hidden = !caixa.hidden;
            e.currentTarget.setAttribute("aria-expanded", String(!caixa.hidden));
            if (!caixa.hidden) ta.focus();
          } }, p.retorn_enganxar), caixa);
        }
      }
      if (acc.childNodes.length) cos.append(acc);
      if (pret.length) {
        cos.append(h("div", { class: "retornat" }, t("Recibidos: {l}", { l: pret.map((r) => r.nom).join(", ") })));
      }
      const cls = [p.estat, p.clau === seguentToca ? "toca" : ""].filter(Boolean).join(" ");
      return h("li", { class: cls }, cos);
    }));

    return h("div", {},
      h("p", { class: "doc" }, `${c.organ || ""} · ` + t("Expediente {e}", { e: c.expedient || "" })),
      h("h1", {}, c.titol || clau),
      dia(c.actualitzat) ? h("p", { class: "actualitzat" }, t("Última actualización") + ": " + dia(c.actualitzat)) : null,
      c.resum ? h("p", { class: "sub" }, c.resum) : null,
      h("div", { class: "kpis" }, kp),
      qec, dts,
      h("h2", { style: "margin-top:28px" }, t("El camino hasta presentar")),
      h("p", { class: "sub" }, t("Cada paso dice quién lo hace. Lo que le toca a su empresa está marcado; la firma y la presentación son siempre suyas.")),
      cami);
  }

  // ------------------------------------------------------------------ totes
  function pinta(cont, model, accions, triat) {
    const ara = model.ara ? new Date(model.ara) : new Date();
    const exps = (model.expedients || []).filter((e) => e.vigent !== false);
    cont.replaceChildren();
    if (!exps.length) {
      cont.append(h("div", { class: "card" }, h("h2", {}, t("Todavía no hay entregables")),
        h("p", { class: "avis" }, t("Cuando GenIA Consultors prepare una licitación para su empresa, aquí verá el camino, las fechas y los documentos."))));
      return;
    }
    const actual = exps.find((e) => e.clau === triat) || exps[0];
    if (exps.length > 1) {
      cont.append(h("div", { class: "exps" }, exps.map((e) => {
        const c = e.contingut || {};
        const prox = (c.dates || []).map((x) => data(x.data)).filter((d) => d && d >= ara).sort((a, b) => a - b)[0];
        return h("button", { class: "exp", type: "button", "aria-current": e === actual ? "true" : "false",
          onclick: () => pinta(cont, model, accions, e.clau) },
          h("div", { class: "o" }, c.organ || ""), h("div", { class: "t" }, c.titol || e.clau),
          prox ? tag(falten(prox, ara).txt, falten(prox, ara).cls === "urgent" ? "no" : "gris") : null);
      })));
    }
    cont.append(pintaExpedient(model, actual, accions, ara));
  }

  window.GeniaEntregables = { pinta, dia };
})();
