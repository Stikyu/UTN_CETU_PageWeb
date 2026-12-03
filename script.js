(function () {
  "use strict";

  var $ = function (selector, context) {
    return (context || document).querySelector(selector);
  };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call(
      (context || document).querySelectorAll(selector)
    );
  };

  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function normalize(text) {
    return (text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  /* ---------------- Menú móvil ---------------- */
  function initMobileNav() {
    var nav = $(".nav");
    var menu = nav ? $("ul", nav) : null;
    if (!nav || !menu) return;

    if (!menu.id) menu.id = "navMenu";

    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "nav-toggle";
    toggle.setAttribute("aria-label", "Abrir menú");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", menu.id);
    toggle.innerHTML = "<span></span><span></span><span></span>";
    nav.appendChild(toggle);

    function setOpen(open) {
      menu.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    }

    toggle.addEventListener("click", function () {
      setOpen(!menu.classList.contains("open"));
    });

    menu.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });

    document.addEventListener("click", function (event) {
      if (!nav.contains(event.target)) setOpen(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1080) setOpen(false);
    });
  }

  /* ---------------- Buscadores ---------------- */
  function initSearch(config) {
    var input = document.getElementById(config.inputId);
    var empty = document.getElementById(config.emptyId);
    if (!input) return;

    var items = $$(config.itemSelector);
    // Grupos (bloques y carreras), del más interno al más externo
    var groups = $$("[data-search-group]").reverse();

    function labelOf(el) {
      var group = el.closest("[data-search-label]");
      return group ? group.getAttribute("data-search-label") : "";
    }

    input.addEventListener("input", function () {
      var query = normalize(input.value.trim());
      var visible = 0;

      items.forEach(function (item) {
        var text = normalize(item.textContent + " " + labelOf(item));
        var match = !query || text.indexOf(query) !== -1;
        item.classList.toggle("is-hidden", !match);
        if (match) visible++;
      });

      groups.forEach(function (group) {
        var label = normalize(group.getAttribute("data-search-label") || "");
        var labelMatch = Boolean(query && label && label.indexOf(query) !== -1);
        var hasVisible = $$(config.itemSelector + ":not(.is-hidden), [data-search-group]:not(.is-hidden)", group).length > 0;
        var show = !query || labelMatch || hasVisible;
        group.classList.toggle("is-hidden", !show);
        if (labelMatch && !hasVisible) visible++;

        if (group.tagName === "DETAILS") group.open = Boolean(query && show);
      });

      if (empty) empty.hidden = visible !== 0;
    });
  }

  /* ---------------- Copiar al portapapeles ---------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return legacyCopy(text);
        }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch (error) {
      return false;
    }
  }

  function initCopyButtons() {
    var links = $$('.foot-col a[href*="wa.me"], .foot-col a[href^="mailto:"]');

    links.forEach(function (link) {
      var text = link.textContent.trim();
      if (!text) return;

      link.classList.add("copy-target");

      var button = document.createElement("button");
      button.type = "button";
      button.className = "copy-btn";
      button.textContent = "Copiar";
      button.setAttribute("aria-label", "Copiar " + text);

      button.addEventListener("click", function (event) {
        event.preventDefault();
        copyText(text).then(function (ok) {
          button.textContent = ok ? "¡Copiado!" : "No se pudo";
          button.classList.toggle("copied", ok);
          window.setTimeout(function () {
            button.textContent = "Copiar";
            button.classList.remove("copied");
          }, 1600);
        });
      });

      link.insertAdjacentElement("afterend", button);
    });
  }

  /* ---------------- Formulario de contacto ---------------- */
  function initContactForm() {
    var form = document.getElementById("contactForm");
    if (!form) return;

    var status = document.getElementById("formStatus");
    var mailBtn = document.getElementById("mailBtn");

    var waFooter = $('.foot-col a[href*="wa.me"]');
    var mailFooter = $('.foot-col a[href^="mailto:"]');

    var phone = waFooter
      ? waFooter.href.split("wa.me/")[1].split("?")[0]
      : "5493364000001";
    var email = mailFooter
      ? mailFooter.href.replace("mailto:", "").split("?")[0]
      : "cetufeti@gmail.com";

    function setStatus(message, isError) {
      if (!status) return;
      status.textContent = message;
      status.classList.toggle("error", Boolean(isError));
    }

    var DOMINIO = "@frsn.utn.edu.ar";

    function validarMailFacultad(field) {
      var value = field.value.trim().toLowerCase();
      var usuario = value.slice(0, -DOMINIO.length);
      var ok =
        value.length > DOMINIO.length &&
        value.slice(-DOMINIO.length) === DOMINIO &&
        /^[a-z0-9._%+-]+$/.test(usuario);
      field.setCustomValidity(
        ok || value === "" ? "" : "Usá tu mail de la facultad (termina en " + DOMINIO + ")."
      );
    }

    form.elements.email.addEventListener("input", function () {
      validarMailFacultad(form.elements.email);
    });

    function collect() {
      var name = form.elements.nombre;
      var lastName = form.elements.apellido;
      var mail = form.elements.email;
      var year = form.elements.anio;
      var career = form.elements.carrera;
      var message = form.elements.mensaje;
      var fields = [name, lastName, mail, year, career, message];

      validarMailFacultad(mail);

      var valid = true;
      fields.forEach(function (field) {
        var fieldValid = field.checkValidity();
        field.classList.toggle("invalid", !fieldValid);
        if (!fieldValid) valid = false;
      });

      if (!valid) {
        form.reportValidity();
        setStatus("Revisá los campos marcados antes de enviar.", true);
        return null;
      }

      var fullName = name.value.trim() + " " + lastName.value.trim();

      var lines = [
        "Hola, soy " + fullName + ".",
        "Carrera: " + career.value,
        "Año: " + year.value,
        "Mail: " + mail.value.trim().toLowerCase(),
        "",
        message.value.trim(),
      ];

      return {
        name: fullName,
        text: lines.join("\n"),
      };
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = collect();
      if (!data) return;

      var url =
        "https://wa.me/" + phone + "?text=" + encodeURIComponent(data.text);
      window.open(url, "_blank", "noopener");
      // No se borra el formulario: si la persona cierra WhatsApp sin
      // enviar, no pierde lo que escribió. Para empezar de nuevo está
      // el botón "Borrar".
      setStatus("Abriendo WhatsApp con tu mensaje, " + data.name + "…", false);
    });

    if (mailBtn) {
      mailBtn.addEventListener("click", function (event) {
        event.preventDefault();
        var data = collect();
        if (!data) return;

        var url =
          "mailto:" +
          email +
          "?subject=" +
          encodeURIComponent("Consulta de " + data.name) +
          "&body=" +
          encodeURIComponent(data.text);
        window.location.href = url;
        setStatus("Abriendo tu cliente de email…", false);
      });
    }

    form.addEventListener("reset", function () {
      $$(".invalid", form).forEach(function (field) {
        field.classList.remove("invalid");
        field.setCustomValidity("");
      });
      setStatus("", false);
    });
  }

  /* ---------------- Links pendientes ("Próximamente") ---------------- */
  // Los links con href="#" todavía no tienen material: se muestran
  // deshabilitados. Al poner el link real, se activan solos.
  function initPendingLinks() {
    $$('a.res-link[href="#"], a.group-card[href="#"]').forEach(function (link) {
      link.classList.add("is-pending");
      link.removeAttribute("target");
      link.setAttribute("aria-disabled", "true");
      link.setAttribute("tabindex", "-1");
      link.title = "Todavía no hay material cargado";

      if (link.classList.contains("group-card")) {
        var join = $(".g-join", link);
        if (join) join.textContent = "Próximamente";
      } else {
        var badge = document.createElement("span");
        badge.className = "soon";
        badge.textContent = "Próximamente";
        link.appendChild(badge);
      }

      link.addEventListener("click", function (event) {
        event.preventDefault();
      });
    });
  }

  /* ---------------- Peso de los PDF ---------------- */
  // Muestra el tamaño de cada PDF propio para que nadie descargue
  // algo enorme con datos móviles sin saberlo.
  function formatSize(bytes) {
    var mb = bytes / (1024 * 1024);
    if (mb >= 1) return mb.toFixed(mb >= 10 ? 0 : 1).replace(".", ",") + " MB";
    return Math.max(1, Math.round(bytes / 1024)) + " KB";
  }

  function initPdfSizes() {
    if (!window.fetch || location.protocol === "file:") return;

    $$('a.res-link[href$=".pdf"]').forEach(function (link) {
      if (/^https?:/i.test(link.getAttribute("href"))) return;

      fetch(link.href, { method: "HEAD" })
        .then(function (response) {
          var length = Number(response.headers.get("content-length"));
          if (!response.ok || !length) return;
          var size = document.createElement("span");
          size.className = "res-size";
          size.textContent = formatSize(length);
          link.appendChild(size);
        })
        .catch(function () {});
    });
  }

  /* ---------------- Volver arriba ---------------- */
  function initBackToTop() {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "to-top";
    button.setAttribute("aria-label", "Volver arriba");
    button.innerHTML = "&uarr;";
    document.body.appendChild(button);

    function update() {
      button.classList.toggle("show", window.scrollY > 400);
    }

    window.addEventListener("scroll", update, { passive: true });
    update();

    button.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });
  }

  /* ---------------- Subir un apunte (PDF) ---------------- */
  // Manda el PDF al Google Apps Script del centro, que lo guarda en Drive
  // y lo reenvía por mail a cetufeti@gmail.com.
  // EDITAR: pegá acá la URL que da Apps Script al publicar (termina en /exec).
  // Los pasos están en el README, sección "Subir apuntes: activar el envío".
  var UPLOAD_URL = "https://script.google.com/macros/s/AKfycbwNR70JGuBq3l4kzOjPxv5TOinpHcc4qpDVG0VlyHbYft9JaFPe8o0u4XlAwoEh3xrO/exec";
  var UPLOAD_MAX_MB = 20;

  function initUploadForm() {
    var form = document.getElementById("uploadForm");
    if (!form) return;

    var input = document.getElementById("up-archivo");
    var zone = document.getElementById("dropzone");
    var zoneText = document.getElementById("dropzoneText");
    var status = document.getElementById("uploadStatus");
    var button = document.getElementById("uploadBtn");
    var buttonText = button.textContent;
    var sending = false;

    function setStatus(message, isError) {
      status.textContent = message;
      status.classList.toggle("error", Boolean(isError));
    }

    function setError(field, message) {
      var error = document.getElementById(field.id + "-error");
      if (error) error.textContent = message || "";
      field.classList.toggle("invalid", Boolean(message));
      if (message) field.setAttribute("aria-invalid", "true");
      else field.removeAttribute("aria-invalid");
      if (field === input) zone.classList.toggle("invalid", Boolean(message));
    }

    function currentFile() {
      return input.files && input.files[0];
    }

    function checkFile(file) {
      if (!file) return "Elegí el PDF que querés mandar.";
      var isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      if (!isPdf) return "El archivo tiene que ser un PDF.";
      if (file.size > UPLOAD_MAX_MB * 1024 * 1024) {
        return (
          "El PDF pesa " + formatSize(file.size) + ". El máximo es " +
          UPLOAD_MAX_MB + " MB: pasanos el link de Drive por contacto."
        );
      }
      return "";
    }

    function showFile() {
      var file = currentFile();
      zone.classList.toggle("has-file", Boolean(file));
      if (file) {
        zoneText.textContent = file.name + " · " + formatSize(file.size);
        setError(input, checkFile(file));
      } else {
        zoneText.innerHTML = "<strong>Elegí un PDF</strong> o arrastralo acá";
      }
    }

    input.addEventListener("change", showFile);

    ["dragenter", "dragover"].forEach(function (type) {
      zone.addEventListener(type, function (event) {
        event.preventDefault();
        zone.classList.add("dragging");
      });
    });
    ["dragleave", "drop"].forEach(function (type) {
      zone.addEventListener(type, function () {
        zone.classList.remove("dragging");
      });
    });
    zone.addEventListener("drop", function (event) {
      event.preventDefault();
      if (event.dataTransfer && event.dataTransfer.files.length) {
        input.files = event.dataTransfer.files;
        showFile();
      }
    });

    form.addEventListener("reset", function () {
      window.setTimeout(function () {
        $$("input, textarea", form).forEach(function (field) {
          setError(field, "");
        });
        showFile();
      }, 0);
    });

    function readAsBase64(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () {
          resolve(String(reader.result).split(",")[1] || "");
        };
        reader.onerror = function () {
          reject(reader.error);
        };
        reader.readAsDataURL(file);
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (sending) return;

      var fields = [
        { el: form.nombre, msg: "Escribí tu nombre." },
        { el: form.apellido, msg: "Escribí tu apellido." },
        { el: form.materia, msg: "Escribí de qué materia es el apunte." },
      ];
      var errors = [];

      fields.forEach(function (f) {
        var bad = !f.el.value.trim();
        setError(f.el, bad ? f.msg : "");
        if (bad) errors.push(f.el);
      });

      var file = currentFile();
      var fileError = checkFile(file);
      setError(input, fileError);
      if (fileError) errors.push(input);

      if (errors.length) {
        errors[0].focus();
        setStatus(
          errors.length === 1
            ? "Revisá el campo marcado."
            : "Revisá los " + errors.length + " campos marcados.",
          true
        );
        return;
      }

      if (!UPLOAD_URL) {
        setStatus(
          "El envío de apuntes todavía no está activado. Mientras tanto, mandalo por WhatsApp o por mail a cetufeti@gmail.com.",
          true
        );
        return;
      }

      sending = true;
      button.disabled = true;
      button.textContent = "Enviando…";
      setStatus("Subiendo el PDF. Si es pesado puede tardar un minuto; no cierres la página.");

      readAsBase64(file)
        .then(function (data) {
          return fetch(UPLOAD_URL, {
            method: "POST",
            // text/plain evita el control previo de CORS, que Apps Script no responde.
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
              nombre: form.nombre.value.trim(),
              apellido: form.apellido.value.trim(),
              materia: form.materia.value.trim(),
              comentario: form.comentario.value.trim(),
              web: form.web.value,
              nombreArchivo: file.name,
              archivo: data,
            }),
          });
        })
        .then(function (response) {
          return response.json();
        })
        .then(function (result) {
          if (!result || !result.ok) {
            var failure = new Error((result && result.error) || "");
            failure.fromServer = true;
            throw failure;
          }
          form.reset();
          window.setTimeout(function () {
            setStatus("¡Listo! Recibimos tu apunte. Gracias por compartirlo.");
          }, 10);
        })
        .catch(function (error) {
          setStatus(
            error && error.fromServer && error.message
              ? error.message
              : "No pudimos enviarlo. Revisá tu conexión y probá de nuevo.",
            true
          );
        })
        .then(function () {
          sending = false;
          button.disabled = false;
          button.textContent = buttonText;
        });
    });
  }

  /* ---------------- Modo claro / oscuro ---------------- */
  // El tema inicial lo pone el script corto del <head> de cada página (así no
  // hay destello blanco). Acá va el botón para cambiarlo, y se recuerda la
  // elección en el navegador. Si la persona nunca eligió, sigue al dispositivo.
  var THEME_KEY = "tema";

  function savedTheme() {
    try {
      var value = localStorage.getItem(THEME_KEY);
      return value === "dark" || value === "light" ? value : null;
    } catch (error) {
      return null;
    }
  }

  function systemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#121e33" : "#ffffff");
    var button = $(".theme-toggle");
    if (button) {
      var dark = theme === "dark";
      button.setAttribute("aria-pressed", String(dark));
      button.setAttribute("aria-label", dark ? "Activar modo claro" : "Activar modo oscuro");
      button.title = dark ? "Modo claro" : "Modo oscuro";
    }
  }

  function initThemeToggle() {
    var nav = $(".nav");
    if (!nav) return;

    var button = document.createElement("button");
    button.type = "button";
    button.className = "theme-toggle";
    button.innerHTML =
      '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>' +
      '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

    var hamburger = $(".nav-toggle", nav);
    nav.insertBefore(button, hamburger || null);

    applyTheme(document.documentElement.getAttribute("data-theme") || savedTheme() || systemTheme());

    button.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (error) {}
    });

    // Si la persona nunca eligió, acompaña los cambios del dispositivo.
    if (window.matchMedia) {
      var query = window.matchMedia("(prefers-color-scheme: dark)");
      var follow = function (event) {
        if (!savedTheme()) applyTheme(event.matches ? "dark" : "light");
      };
      if (query.addEventListener) query.addEventListener("change", follow);
      else if (query.addListener) query.addListener(follow);
    }
  }

  function init() {
    initMobileNav();
    initThemeToggle();
    initPendingLinks();
    initPdfSizes();
    initBackToTop();
    initCopyButtons();
    initContactForm();
    initUploadForm();

    initSearch({
      inputId: "resourceSearch",
      emptyId: "resourceEmpty",
      itemSelector: ".subject",
    });

    initSearch({
      inputId: "groupSearch",
      emptyId: "groupEmpty",
      itemSelector: ".group-card",
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
