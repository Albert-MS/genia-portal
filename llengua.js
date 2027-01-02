// La llengua del portal: català o castellà, segons `empreses.llengua`.
// Al codi, els textos són en castellà i aquí hi ha la traducció. Un text que no hi sigui surt en castellà, mai en blanc.
// Les dades de cada empresa (títols, notes, noms de document) no es tradueixen: arriben ja escrites en la seva llengua.
"use strict";
(function () {
  const CA = {
    // Banda i entrada
    "Área de empresa": "Àrea d'empresa", "Salir": "Sortir", "Empresa": "Empresa", "Documento": "Document",
    "Contraseña": "Contrasenya", "Última actualización": "Última actualització",
    "¿No tiene contraseña o la ha olvidado? Escriba su correo y le enviaremos un mensaje con un botón para entrar.":
      "No teniu contrasenya o l'heu oblidada? Escriviu el vostre correu i us enviarem un missatge amb un botó per entrar.",
    "Es la primera vez que entra. Confirme su correo y elija una contraseña.":
      "És la primera vegada que entreu. Confirmeu el vostre correu i trieu una contrasenya.",
    "El correo donde ha recibido el mensaje": "El correu on heu rebut el missatge",
    "Contraseña nueva (10 caracteres o más)": "Contrasenya nova (10 caràcters o més)",
    "Ver la contraseña": "Veure la contrasenya", "Guardar y entrar": "Desar i entrar", "Ya tengo contraseña": "Ja tinc contrasenya",
    "Entrando…": "Entrant…", "Escriba su contraseña.": "Escriviu la vostra contrasenya.",
    "El correo o la contraseña no son correctos.": "El correu o la contrasenya no són correctes.",
    "Demasiados intentos seguidos. Espere unos minutos y vuelva a probar.": "Massa intents seguits. Espereu uns minuts i torneu-ho a provar.",
    "No hay conexión. Vuelva a intentarlo.": "No hi ha connexió. Torneu-ho a provar.",
    "Esta contraseña no se puede usar. Elija otra más larga o menos habitual.": "Aquesta contrasenya no es pot fer servir. Trieu-ne una de més llarga o menys habitual.",
    "Compruebe que el correo es el mismo donde ha recibido el mensaje. Si ya eligió una contraseña, pulse «Ya tengo contraseña». Si no, este enlace ya no vale: pida otro a GenIA Consultors.":
      "Comproveu que el correu és el mateix on heu rebut el missatge. Si ja vau triar una contrasenya, premeu «Ja tinc contrasenya». Si no, aquest enllaç ja no val: demaneu-ne un altre a GenIA Consultors.",
    "Correo": "Correu", "Enviar el enlace": "Enviar l'enllaç", "Entrar": "Entrar", "Enviando…": "Enviant…",
    "Su cuenta ve todas las empresas. Por eso necesita un segundo paso: un código de su móvil. Solo se prepara una vez.":
      "El vostre compte veu totes les empreses. Per això necessita un segon pas: un codi del vostre mòbil. Només es prepara una vegada.",
    "Abra la cámara del móvil, enfoque este dibujo y toque el aviso que sale para guardarlo.":
      "Obriu la càmera del mòbil, enfoqueu aquest dibuix i toqueu l'avís que surt per desar-lo.",
    "No puedo enfocar el dibujo": "No puc enfocar el dibuix",
    "Escriba esta clave en la aplicación de códigos del móvil:": "Escriviu aquesta clau a l'aplicació de codis del mòbil:",
    "Código de 6 cifras del móvil": "Codi de 6 xifres del mòbil",
    "El código no es correcto. Espere a que cambie en el móvil y escriba el nuevo.": "El codi no és correcte. Espereu que canviï al mòbil i escriviu el nou.",
    "No se ha podido preparar el segundo paso. Vuelva a cargar la página.": "No s'ha pogut preparar el segon pas. Torneu a carregar la pàgina.",
    "Código": "Codi", "Entrar con el código": "Entrar amb el codi",
    "¿El botón del correo no funciona? Escriba el código del mismo correo.": "El botó del correu no funciona? Escriviu el codi del mateix correu.",
    "Este enlace ya se ha usado o ha caducado. Pulse «Enviar el enlace» y recibirá uno nuevo.":
      "Aquest enllaç ja s'ha fet servir o ha caducat. Premeu «Enviar l'enllaç» i en rebreu un de nou.",
    "Hace tiempo que entró en este navegador. Por seguridad, vuelva a entrar.":
      "Fa temps que vau entrar en aquest navegador. Per seguretat, torneu a entrar.",
    "No hay conexión. Vuelva a abrir el enlace del correo.": "No hi ha connexió. Torneu a obrir l'enllaç del correu.",
    "Ahora no podemos enviar correos. Vuelva a intentarlo en unos minutos o contacte con GenIA Consultors.":
      "Ara no podem enviar correus. Torneu-ho a provar d'aquí a uns minuts o contacteu amb GenIA Consultors.",
    "Si esta dirección tiene acceso, recibirá un correo en un par de minutos. Pulse el botón «Entrar» del último que le llegue. Si no llega, mire la carpeta de correo no deseado o contacte con GenIA Consultors.":
      "Si aquesta adreça té accés, rebreu un correu en un parell de minuts. Premeu el botó «Entrar» de l'últim que us arribi. Si no arriba, mireu la carpeta de correu brossa o contacteu amb GenIA Consultors.",
    "No se ha podido abrir su espacio. Vuelva a cargar la página.": "No s'ha pogut obrir el vostre espai. Torneu a carregar la pàgina.",
    "Código incorrecto o caducado.": "Codi incorrecte o caducat.",
    "Su usuario todavía no tiene ninguna empresa asignada.": "El vostre usuari encara no té cap empresa assignada.",
    "Registramos cuándo entra y qué documentos abre o descarga, solo para comprobar que el acceso funciona y saber si algo ha quedado pendiente.":
      "Registrem quan entreu i quins documents obriu o descarregueu, només per comprovar que l'accés funciona i saber si ha quedat res pendent.",
    // Pestanyes
    "Entregables": "Entregables", "Licitaciones": "Licitacions", "Fichas": "Fitxes", "Guías": "Guies",
    "Estrategia y plataformas": "Estratègia i plataformes", "Otros": "Altres",
    "No se ha podido abrir el documento. Vuelva a intentarlo.": "No s'ha pogut obrir el document. Torneu-ho a provar.",
    // Avisos
    "Puede consultarlo y descargarlo todo. Decidir, encargar y enviar documentos lo hace la persona autorizada de su empresa.":
      "Ho podeu consultar i descarregar tot. Decidir, encarregar i enviar documents ho fa la persona autoritzada de la vostra empresa.",
    "Su acceso es solo de consulta: esto lo hace la persona autorizada de su empresa.":
      "El vostre accés és només de consulta: això ho fa la persona autoritzada de la vostra empresa.",
    "La indica la persona autorizada de su empresa.": "La indica la persona autoritzada de la vostra empresa.",
    "No se ha podido descargar. Vuelva a intentarlo.": "No s'ha pogut descarregar. Torneu-ho a provar.",
    "Subiendo…": "Pujant…", "No se ha podido subir el archivo.": "No s'ha pogut pujar el fitxer.",
    "El archivo se ha subido, pero no se ha registrado. Avise a GenIA Consultors.":
      "El fitxer s'ha pujat, però no s'ha registrat. Aviseu GenIA Consultors.",
    "Recibido. GenIA Consultors lo revisará.": "Rebut. GenIA Consultors ho revisarà.",
    "Este navegador no puede guardar lo que escribe. Envíelo antes de cerrar la página.":
      "Aquest navegador no pot desar el que escriviu. Envieu-ho abans de tancar la pàgina.",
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
