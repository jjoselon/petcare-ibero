(() => {
  const STORAGE_PREFIX = "petcare:mvp:";
  const PAGE_KEY = window.location.pathname.split("/").pop() || "index.html";
  const REQUESTS_KEY = `${STORAGE_PREFIX}requests:v2`;
  const PROFILE_KEY = `${STORAGE_PREFIX}published-profile`;
  const SCHEDULE_KEY = `${STORAGE_PREFIX}published-hours`;
  const weekdays = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  const defaultHours = weekdays.map((_, i) => ({ start: i === 5 ? "09:00" : "08:00", end: i === 5 ? "13:00" : i === 4 ? "16:00" : "18:00", active: i !== 6 }));
  const legacyKey = `${STORAGE_PREFIX}request:PC-2406`;
  const readJSON = (key) => {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  };
  const getRequests = () => {
    const saved = readJSON(REQUESTS_KEY);
    if (Array.isArray(saved)) return saved;
    const previous = readJSON(legacyKey);
    return previous?.id ? [previous] : [];
  };
  const dateInput = () => document.querySelector('input[type="date"]');
  const today = new Date();
  const minimumDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  function persistRequests(requests) {
    try { localStorage.setItem(REQUESTS_KEY, JSON.stringify(requests)); return true; }
    catch { showToast("No se pudo guardar en este navegador."); return false; }
  }

  function fieldKey(field, index) {
    const fieldName = field.dataset.storageKey || field.name || field.id || "field";
    return `${STORAGE_PREFIX}field:${PAGE_KEY}:${fieldName}:${index}`;
  }

  function readField(field, value) {
    if (field.type === "checkbox" || field.type === "radio") {
      field.checked = value === "true";
      return;
    }

    if (field instanceof HTMLSelectElement && field.multiple) {
      const selected = JSON.parse(value);
      Array.from(field.options).forEach((option) => {
        option.selected = selected.includes(option.value);
      });
      return;
    }

    field.value = value;
  }

  function writeField(field, key) {
    if (field.type === "checkbox" || field.type === "radio") {
      localStorage.setItem(key, String(field.checked));
      return;
    }

    if (field instanceof HTMLSelectElement && field.multiple) {
      const selected = Array.from(field.selectedOptions).map((option) => option.value);
      localStorage.setItem(key, JSON.stringify(selected));
      return;
    }

    localStorage.setItem(key, field.value);
  }

  function initializePersistentFields() {
    document.querySelectorAll("input, select, textarea").forEach((field, index) => {
      const key = fieldKey(field, index);
      if (field.type === "password") {
        try { localStorage.removeItem(key); } catch { /* Storage may be blocked. */ }
        return;
      }
      let storedValue = null;
      try { storedValue = localStorage.getItem(key); } catch { /* Storage may be blocked. */ }

      if (storedValue !== null) {
        try {
          readField(field, storedValue);
        } catch {
          localStorage.removeItem(key);
        }
      }

      const persist = () => {
        try { writeField(field, key); } catch { showToast("No se pudo guardar el borrador."); }
      };
      field.addEventListener("input", persist);
      field.addEventListener("change", persist);
    });
  }

  function fieldValue(labelText) {
    const labels = Array.from(document.querySelectorAll("label"));
    const label = labels.find((item) => item.textContent.trim().startsWith(labelText));
    return label?.querySelector("input, select, textarea")?.value.trim() || "";
  }

  function formData() {
    const profile = readJSON(PROFILE_KEY);
    return {
      provider: profile?.name || "Clínica Huellas",
      category: profile?.category || "Veterinaria",
      location: profile?.location || "Chapinero, Bogotá",
      price: profile?.price || "$45.000 COP",
      service: fieldValue("Servicio") || "Consulta veterinaria",
      date: fieldValue("Fecha"),
      time: fieldValue("Hora"),
      notes: fieldValue("Notas para el proveedor"),
      contactName: fieldValue("Nombre de contacto"),
      phone: fieldValue("Teléfono"),
    };
  }

  function saveRequest(event) {
    event.preventDefault();
    const fields = formData();
    if (!fields.date || fields.date < minimumDate || !fields.time || !fields.contactName || !/^[+0-9() -]{7,22}$/.test(fields.phone) || new Date(`${fields.date}T${fields.time}`) <= new Date()) {
      showToast("Elige una fecha y hora futuras y completa el nombre y el teléfono.");
      return;
    }
    const day = new Date(`${fields.date}T12:00:00`).getDay();
    const slot = (readJSON(SCHEDULE_KEY) || defaultHours)[(day + 6) % 7];
    if (!slot?.active || fields.time < slot.start || fields.time >= slot.end) {
      showToast("Elige un horario dentro de la disponibilidad publicada.");
      return;
    }
    const id = `PC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const request = { ...fields, id, status: "Pendiente", updatedAt: new Date().toISOString() };
    if (!persistRequests([request, ...getRequests()])) return;
    document.querySelectorAll("input, select, textarea").forEach((field, i) => localStorage.removeItem(fieldKey(field, i)));
    window.location.assign(`./confirmacion.html?id=${encodeURIComponent(id)}`);
  }

  function getRequest() {
    const id = new URLSearchParams(window.location.search).get("id");
    const requests = getRequests();
    return id ? requests.find((item) => item.id === id) : requests[0];
  }

  function updateRequestStatus(status) {
    const request = getRequest();
    if (!request || request.status !== "Pendiente" || !["Aceptada", "Rechazada"].includes(status)) return false;
    return persistRequests(getRequests().map(item => item.id === request.id ? { ...item, status, updatedAt: new Date().toISOString() } : item));
  }

  function statusClass(status) {
    if (status === "Aceptada") return "status--accepted";
    if (status === "Rechazada") return "status--rejected";
    return "status--pending";
  }

  function formatDate(date) {
    if (!date) return "18 oct.";
    const value = new Date(`${date}T12:00:00`);
    return new Intl.DateTimeFormat("es-CO", {
      day: "2-digit",
      month: "short",
    }).format(value);
  }

  function renderRequestData(request, root = document) {
    const find = selector => root.querySelectorAll(selector);
    find("[data-request-id]").forEach((element) => {
      element.textContent = request.id;
    });
    find("[data-request-provider]").forEach((element) => {
      element.textContent = request.provider;
    });
    find("[data-request-service]").forEach((element) => {
      element.textContent = request.service;
    });
    find("[data-request-contact]").forEach((element) => {
      element.textContent = request.contactName;
    });
    find("[data-request-phone]").forEach((element) => {
      element.textContent = request.phone;
    });
    find("[data-request-notes]").forEach((element) => {
      element.textContent = request.notes || "Sin notas adicionales.";
    });
    find("[data-request-date]").forEach((element) => {
      element.textContent = `${formatDate(request.date)} · ${request.time}`;
    });
    find("[data-request-status]").forEach((element) => {
      element.textContent = request.status;
      element.classList.remove("status--pending", "status--accepted", "status--rejected");
      element.classList.add(statusClass(request.status));
    });
  }

  function showToast(message) {
    const currentToast = document.querySelector(".app-toast");
    currentToast?.remove();

    const toast = document.createElement("div");
    toast.className = "app-toast";
    toast.setAttribute("role", "status");
    toast.textContent = message;
    document.body.appendChild(toast);

    window.setTimeout(() => {
      toast.classList.add("app-toast--visible");
    }, 10);

    window.setTimeout(() => {
      toast.classList.remove("app-toast--visible");
      window.setTimeout(() => toast.remove(), 180);
    }, 2600);
  }

  function initializeActions() {
    document.querySelectorAll("[data-action='create-request']").forEach((element) => {
      element.addEventListener("click", saveRequest);
    });

    document.querySelectorAll("[data-set-request-status]").forEach((element) => {
      element.addEventListener("click", (event) => {
        if (!updateRequestStatus(element.dataset.setRequestStatus)) event.preventDefault();
      });
    });

    document.querySelectorAll("[data-save-feedback]").forEach((element) => {
      element.addEventListener("click", () => {
        try {
          if (PAGE_KEY === "perfil-proveedor.html") {
            const profile = Object.fromEntries([["name", "Nombre comercial"], ["category", "Categoría"], ["description", "Descripción"], ["price", "Tarifa base"], ["location", "Ubicación"]].map(([key, label]) => [key, fieldValue(label)]));
            if (Object.values(profile).some(value => !value)) return showToast("Completa los datos públicos del perfil.");
            localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
          }
          if (PAGE_KEY === "disponibilidad.html") {
            const hours = [...document.querySelectorAll(".schedule-row")].map(row => {
              const [start, end, active] = row.querySelectorAll("input");
              return { start: start.value, end: end.value, active: active.checked };
            });
            if (hours.some(slot => slot.active && (!slot.start || !slot.end || slot.start >= slot.end))) return showToast("Revisa las horas de apertura y cierre.");
            localStorage.setItem(SCHEDULE_KEY, JSON.stringify(hours));
          }
        } catch { return showToast("No se pudieron guardar los cambios."); }
        showToast(element.dataset.saveFeedback || "Cambios guardados correctamente.");
      });
    });

    document.querySelectorAll("[data-action='clear-local-storage']").forEach((element) => {
      element.addEventListener("click", () => {
        Object.keys(localStorage)
          .filter((key) => key.startsWith(STORAGE_PREFIX))
          .forEach((key) => localStorage.removeItem(key));
        window.location.reload();
      });
    });
  }

  initializePersistentFields();
  initializeActions();
  if (PAGE_KEY === "disponibilidad.html") {
    document.querySelectorAll(".schedule-row").forEach(row => {
      const [start, end, active] = row.querySelectorAll("input");
      const day = row.querySelector("strong").textContent;
      start.setAttribute("aria-label", `${day}: apertura`);
      end.setAttribute("aria-label", `${day}: cierre`);
      active.setAttribute("aria-label", `${day}: disponible`);
      const sync = () => { start.disabled = end.disabled = !active.checked; row.classList.toggle("schedule-row--disabled", !active.checked); };
      active.addEventListener("change", sync); sync();
    });
  }
  if (["index.html", "detalle-proveedor.html"].includes(PAGE_KEY)) {
    const profile = readJSON(PROFILE_KEY);
    const hours = readJSON(SCHEDULE_KEY) || defaultHours;
    const next = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(); date.setDate(date.getDate() + i);
      return { date, slot: hours[(date.getDay() + 6) % 7] };
    }).find(({ date, slot }) => {
      const [h, m] = slot.end.split(":").map(Number);
      return slot.active && new Date(date).setHours(h, m, 0, 0) > Date.now();
    });
    const published = next ? `${next.date.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "short" })} · ${next.slot.start}–${next.slot.end}` : "Sin horario publicado";
    const put = (root, selector, text) => { const el = root.querySelector(selector); if (el && text) el.textContent = text; };
    if (PAGE_KEY === "index.html") {
      const card = document.querySelector(".provider-card--selected");
      put(card, "h3", profile?.name); put(card, ".location", profile?.location); put(card, ".category", profile?.category); put(card, ".description", profile?.description);
      put(card, ".provider-facts div:first-child dd", profile?.price);
      put(card, ".provider-facts div:last-child dd", published);
    } else {
      put(document, ".provider-hero h1", profile?.name); put(document, ".provider-hero .location", profile?.location);
      put(document, ".provider-hero .eyebrow", profile?.category); put(document, ".detail-description", profile?.description);
      put(document, ".info-card:first-child strong", profile?.price); put(document, ".summary-price strong", profile?.price);
      put(document, ".info-card:nth-child(2) strong", published); put(document, ".availability-card h2", published);
      document.querySelectorAll(".date-options, .time-options").forEach(element => element.remove());
    }
  }
  if (PAGE_KEY === "solicitud.html") {
    const date = dateInput();
    date.min = minimumDate;
    if (date.value < minimumDate || date.defaultValue === date.value) date.value = "";
    const oldTime = [...document.querySelectorAll("label")].find(label => label.textContent.trim().startsWith("Hora"))?.querySelector("select");
    if (oldTime) {
      const time = document.createElement("input");
      time.type = "time";
      const i = [...document.querySelectorAll("input, select, textarea")].indexOf(oldTime);
      try { time.value = localStorage.getItem(fieldKey(time, i)) ?? oldTime.value; } catch { time.value = oldTime.value; }
      time.addEventListener("input", () => { try { writeField(time, fieldKey(time, i)); } catch { showToast("No se pudo guardar el borrador."); } });
      oldTime.replaceWith(time);
    }
    const summary = document.querySelector(".order-summary");
    const list = summary.querySelector("dl");
    const render = () => {
      const data = formData();
      summary.querySelector("h2").textContent = data.service;
      list.replaceChildren(...[
        ["Proveedor", data.provider], ["Fecha y hora", `${data.date ? formatDate(data.date) : "Sin fecha"} · ${data.time || "Sin hora"}`],
        ["Ubicación", data.location], ["Tarifa referencial", data.price], ["Contacto", data.contactName || "Sin nombre"],
        ["Teléfono", data.phone || "Sin teléfono"], ["Notas", data.notes || "Sin notas"],
      ].map(([label, value]) => {
        const row = document.createElement("div"), term = document.createElement("dt"), detail = document.createElement("dd");
        term.textContent = label; detail.textContent = value; row.append(term, detail); return row;
      }));
    };
    document.addEventListener("input", render);
    document.addEventListener("change", render);
    render();
  }
  if (["mis-solicitudes.html", "panel-proveedor.html"].includes(PAGE_KEY)) {
    const rows = [...document.querySelectorAll(".request-row")];
    const template = rows.find(row => row.querySelector("[data-request-id]"));
    if (template) {
      const requests = getRequests();
      const rendered = requests.map(request => {
        const row = template.cloneNode(true);
        renderRequestData(request, row);
        const link = row.querySelector("a");
        if (link) link.href += `?id=${encodeURIComponent(request.id)}`;
        return row;
      });
      if (!rendered.length) {
        const empty = document.createElement("p"); empty.textContent = "Aún no hay solicitudes guardadas."; rendered.push(empty);
      }
      template.replaceWith(...rendered);
      rows.filter(row => row !== template).forEach(row => row.remove());
      const chips = document.querySelectorAll(".status");
      chips.forEach(chip => {
        if (chip.closest(".request-row")) return;
        for (const [status, word] of [["Pendiente", "pendiente"], ["Aceptada", "aceptada"], ["Rechazada", "rechazada"]]) {
          if (chip.textContent.toLowerCase().includes(word)) chip.textContent = `${requests.filter(item => item.status === status).length} ${word}s`;
        }
      });
    }
  }
  if (["confirmacion.html", "detalle-solicitud-proveedor.html"].includes(PAGE_KEY)) {
    const request = getRequest();
    if (request) renderRequestData(request);
    const success = document.querySelector(".success-card");
    if (success) {
      success.querySelector("h1").textContent = request ? "Solicitud guardada" : "Solicitud no encontrada";
      const description = success.querySelectorAll("p")[1];
      description.textContent = "Consulta el estado en Mis solicitudes. No se envían notificaciones externas.";
      if (!request) success.querySelector("dl").hidden = true;
      const label = [...success.querySelectorAll("dt")].find(item => item.textContent === "Estado inicial");
      if (label) label.textContent = "Estado actual";
    }
    const decision = document.querySelector(".decision-card");
    if (decision) {
      decision.querySelectorAll("p")[1].textContent = request ? "La respuesta se verá en Mis solicitudes en este navegador." : "Solicitud no encontrada.";
      if (!request || request.status !== "Pendiente") decision.querySelectorAll("[data-set-request-status]").forEach(button => button.remove());
      if (!request) document.querySelectorAll(".content-card, [data-request-id], [data-request-service], [data-request-status]").forEach(element => element.hidden = true);
    }
  }
})();
