// La llengua del portal: català o castellà, segons `empreses.llengua`.
// Al codi, els textos són en castellà i aquí hi ha la traducció. Un text que no hi sigui surt en castellà, mai en blanc.
// Les dades de cada empresa (títols, notes, noms de document) no es tradueixen: arriben ja escrites en la seva llengua.
"use strict";
(function () {
  const CA = {
    // Banda i entrada
    "Área de empresa": "Àrea d'empresa", "Salir": "Sortir", "Empresa": "Empresa", "Documento": "Document",
    "Escriba su correo. Le enviaremos un código de acceso.": "Escriviu el vostre correu. Us enviarem un codi d'accés.",
    "Enviar el código": "Enviar el codi", "Código": "Codi", "Entrar": "Entrar", "Enviando…": "Enviant…",
    "El enlace ya se ha usado o ha caducado. Pida un correo nuevo.": "L'enllaç ja s'ha fet servir o ha caducat. Demaneu un correu nou.",
    "Ya le hemos enviado un correo hace poco. Ábralo y pulse el enlace (solo sirve el último). Para pedir otro, espere un minuto.":
      "Ja us hem enviat un correu fa poc. Obriu-lo i premeu l'enllaç (només serveix l'últim). Per demanar-ne un altre, espereu un minut.",
    "No se ha podido enviar el código. Revise el correo o contacte con GenIA Consultors.":
      "No s'ha pogut enviar el codi. Reviseu el correu o contacteu amb GenIA Consultors.",
    "Le hemos enviado un correo: pulse el enlace, o escriba aquí el código si lo trae.":
      "Us hem enviat un correu: premeu l'enllaç, o escriviu aquí el codi si el porta.",
    "Código incorrecto o caducado.": "Codi incorrecte o caducat.",
    "Su usuario todavía no tiene ninguna empresa asignada.": "El vostre usuari encara no té cap empresa assignada.",
    "Registramos cuándo entra y qué documentos abre o descarga, solo para comprobar que el acceso funciona y saber si algo ha quedado pendiente.":
      "Registrem quan entreu i quins documents obriu o descarregueu, només per comprovar que l'accés funciona i saber si ha quedat res pendent.",
    // Pestanyes
    "Entregables": "Entregables", "Licitaciones": "Licitacions", "Fichas": "Fitxes", "Guías": "Guies",
    "Estrategia y plataformas": "Estratègia i plataformes", "Otros": "Altres",
    "No se ha podido abrir el documento. Vuelva a intentarlo.": "No s'ha pogut obrir el document. Torneu-ho a provar.",
    // Avisos
    "No se ha podido descargar. Vuelva a intentarlo.": "No s'ha pogut descarregar. Torneu-ho a provar.",
    "Subiendo…": "Pujant…", "No se ha podido subir el archivo.": "No s'ha pogut pujar el fitxer.",
    "El archivo se ha subido, pero no se ha registrado. Avise a GenIA Consultors.":
      "El fitxer s'ha pujat, però no s'ha registrat. Aviseu GenIA Consultors.",
    "Recibido. GenIA Consultors lo revisará.": "Rebut. GenIA Consultors ho revisarà.",
    "No se ha podido guardar la decisión.": "No s'ha pogut desar la decisió.",
    "Anotado: su empresa se presenta.": "Anotat: la vostra empresa s'hi presenta.",
    "Anotado: su empresa no se presenta.": "Anotat: la vostra empresa no s'hi presenta.",
    "El archivo supera {n} MB.": "El fitxer supera {n} MB.", "No hay texto para enviar.": "No hi ha text per enviar.",
    // Qui i estat
    "Su empresa": "La vostra empresa", "GenIA Consultors": "GenIA Consultors", "Órgano de contratación": "Òrgan de contractació",
    "Hecho": "Fet", "En curso": "En curs", "Pendiente": "Pendent", "No hace falta": "No cal",
    "Texto": "Text", "Página": "Pàgina",
    // Dates
    "Pasada": "Passada", "Hoy": "Avui", "Mañana": "Demà", "En {n} días": "En {n} dies", "Antes del {d}": "Abans del {d}",
    // Xifres
    "Próxima fecha": "Data més propera", "Le toca a su empresa": "Us toca a vosaltres", "{n} paso": "{n} pas", "{n} pasos": "{n} passos",
    "Nada ahora": "Ara, res", "Primero: {t}": "Primer: {t}", "Todo lo suyo está hecho.": "Tot el que és vostre està fet.",
    "Documentos para descargar": "Documents per descarregar", "Word y PDF listos, por paso.": "Word i PDF a punt, per pas.",
    "Su decisión": "La vostra decisió", "Se presenta": "S'hi presenta", "No se presenta": "No s'hi presenta",
    "Indicada el {d}.": "Indicada el {d}.", "Indicada.": "Indicada.", "Indíquela en el paso 1.": "Indiqueu-la al pas 1.",
    // Una licitació
    "Qué se compra": "Què es compra", "Fechas": "Dates", "Descargar": "Descarregar", "Expediente {e}": "Expedient {e}",
    "Sí, nos presentamos": "Sí, ens hi presentem", "No nos presentamos": "No ens hi presentem", "Subir documento": "Pujar un document",
    "Pegue aquí el texto tal como lo ha recibido.": "Enganxeu aquí el text tal com l'heu rebut.", "Enviar el texto": "Enviar el text",
    "Recibidos: {l}": "Rebuts: {l}", "El camino hasta presentar": "El camí fins a presentar",
    "Cada paso dice quién lo hace. Lo que le toca a su empresa está marcado; la firma y la presentación son siempre suyas.":
      "Cada pas diu qui el fa. El que us toca està marcat; la signatura i la presentació són sempre vostres.",
    "Todavía no hay entregables": "Encara no hi ha entregables",
    "Cuando GenIA Consultors prepare una licitación para su empresa, aquí verá el camino, las fechas y los documentos.":
      "Quan GenIA Consultors prepari una licitació per a la vostra empresa, aquí veureu el camí, les dates i els documents.",
  };
  let ll = "es";
  const posa = (text, v) => text.replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? v[k] : m));
  const ca = (text) => (Object.prototype.hasOwnProperty.call(CA, text) && CA[text]) || text;

  window.GeniaLlengua = {
    CA,
    tria(codi) { ll = codi === "ca" ? "ca" : "es"; document.documentElement.lang = ll; },
    get actual() { return ll; },
    t: (text, v) => posa(ll === "ca" ? ca(text) : text, v),
    // Abans d'entrar no se sap de quina empresa és: el text surt en les dues llengües.
    dues: (text, sep = "\n") => (ca(text) === text ? text : ca(text) + sep + text),
  };
})();
