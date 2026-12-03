/**
 * Recibir apuntes desde la página del Centro de Estudiantes UTN.
 *
 * Este código NO corre en GitHub Pages: se pega en Google Apps Script
 * (script.google.com) con la cuenta del centro. Los pasos están en el README,
 * sección "Subir apuntes: activar el envío".
 *
 * Qué hace cada vez que alguien manda un PDF desde subir-apunte.html:
 *   1. Revisa que sea un PDF y que no pese más de MAX_MB.
 *   2. Lo guarda en la carpeta de Drive CARPETA (la crea si no existe).
 *   3. Manda un mail a DESTINO con el nombre de quien lo envió, la materia,
 *      el comentario, el PDF adjunto y el link al archivo en Drive.
 */

var DESTINO = "cetufeti@gmail.com";
var CARPETA = "Apuntes recibidos desde la web";
var MAX_MB = 20;

function doPost(e) {
  try {
    var datos = JSON.parse(e.postData.contents);

    // Campo trampa: las personas no lo ven; los robots de spam lo completan.
    if (datos.web) return responder({ ok: true });

    var nombre = limpiar(datos.nombre, 60);
    var apellido = limpiar(datos.apellido, 60);
    var materia = limpiar(datos.materia, 100);
    var comentario = limpiar(datos.comentario, 1000);

    if (!nombre || !apellido || !materia) {
      return responder({ ok: false, error: "Faltan el nombre, el apellido o la materia." });
    }
    if (!datos.archivo) {
      return responder({ ok: false, error: "No llegó ningún archivo." });
    }

    var bytes = Utilities.base64Decode(datos.archivo);
    if (bytes.length > MAX_MB * 1024 * 1024) {
      return responder({ ok: false, error: "El PDF pesa más de " + MAX_MB + " MB." });
    }
    // Un PDF de verdad empieza con los caracteres "%PDF".
    if (!(bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46)) {
      return responder({ ok: false, error: "El archivo no es un PDF." });
    }

    var fecha = Utilities.formatDate(new Date(), "America/Argentina/Buenos_Aires", "yyyy-MM-dd HH.mm");
    var nombreArchivo = limpiarArchivo(materia + " - " + apellido + " " + nombre + " - " + fecha) + ".pdf";
    var pdf = Utilities.newBlob(bytes, "application/pdf", nombreArchivo);

    var archivo = obtenerCarpeta().createFile(pdf);
    archivo.setDescription(
      "Enviado por " + nombre + " " + apellido + " (" + materia + ")" +
      (comentario ? "\n" + comentario : "")
    );

    var cuerpo =
      "Llegó un apunte nuevo desde la página.\n\n" +
      "Nombre: " + nombre + " " + apellido + "\n" +
      "Materia: " + materia + "\n" +
      "Archivo original: " + limpiar(datos.nombreArchivo, 200) + "\n" +
      "Peso: " + (bytes.length / 1024 / 1024).toFixed(1).replace(".", ",") + " MB\n" +
      (comentario ? "Comentario: " + comentario + "\n" : "") +
      "\nCopia en Drive: " + archivo.getUrl() + "\n";

    MailApp.sendEmail({
      to: DESTINO,
      subject: "Apunte nuevo: " + materia + " (" + nombre + " " + apellido + ")",
      body: cuerpo,
      attachments: [pdf],
      name: "Página del Centro de Estudiantes"
    });

    return responder({ ok: true });
  } catch (error) {
    console.error(error);
    return responder({ ok: false, error: "No pudimos recibir el archivo. Probá de nuevo más tarde." });
  }
}

// Si alguien abre el link del script en el navegador, ve esto.
function doGet() {
  return responder({ ok: true, mensaje: "El receptor de apuntes está funcionando." });
}

function obtenerCarpeta() {
  var carpetas = DriveApp.getFoldersByName(CARPETA);
  return carpetas.hasNext() ? carpetas.next() : DriveApp.createFolder(CARPETA);
}

function limpiar(texto, max) {
  return String(texto || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
}

function limpiarArchivo(texto) {
  return texto.replace(/[\\/:*?"<>|]/g, "-").slice(0, 150);
}

function responder(objeto) {
  return ContentService
    .createTextOutput(JSON.stringify(objeto))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Para probar antes de publicar: elegí "probarPermisos" arriba y apretá
 * Ejecutar. Google pide los permisos de Drive y Gmail una sola vez.
 */
function probarPermisos() {
  obtenerCarpeta();
  Logger.log("Mails que quedan hoy: " + MailApp.getRemainingDailyQuota());
}
