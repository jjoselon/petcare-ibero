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
  const clinics = [
    { id: "huellas", initials: "CH", name: "Clínica Huellas", location: "Chapinero, Bogotá", price: "$45.000 COP", description: "Consultas generales, vacunación y atención preventiva para perros y gatos.", phone: "601 555 0190", email: "contacto@huellas.co", hours: defaultHours },
    { id: "norte", initials: "VN", name: "VetCare Norte", location: "Usaquén, Bogotá", price: "$55.000 COP", description: "Atención preventiva, vacunación y consultas de medicina general.", phone: "", email: "", hours: defaultHours.map((day, i) => ({ ...day, start: "07:00", end: "19:00", active: i < 5 })) },
    { id: "center", initials: "AC", name: "Animal Center", location: "Teusaquillo, Bogotá", price: "$48.000 COP", description: "Consultas, vacunación y orientación para el cuidado preventivo.", phone: "", email: "", hours: defaultHours.map(day => ({ ...day, start: "08:00", end: "17:00" })) },
  ];
  const params = new URLSearchParams(window.location.search);
  const clinicId = clinics.find(clinic => clinic.id === params.get("clinic"))?.id || "huellas";
  const clinicKey = (key, id = clinicId) => id === "huellas" ? key : `${key}:${id}`;
  const getClinic = (id = clinicId) => {
    const clinic = clinics.find(item => item.id === id);
    return { category: "Veterinaria", ...clinic, ...readJSON(clinicKey(PROFILE_KEY, id)), hours: readJSON(clinicKey(SCHEDULE_KEY, id)) || clinic.hours };
  };
  const clinicURL = (page, id = clinicId) => `./${page}?clinic=${encodeURIComponent(id)}`;
  const clinicOf = request => request.providerId || clinics.find(clinic => clinic.name === request.provider)?.id || "huellas";
  const normalize = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const hoursFor = (clinic, date) => clinic.hours[(date.getDay() + 6) % 7];
  const nextOpening = clinic => Array.from({ length: 8 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + i);
    return { date, slot: hoursFor(clinic, date) };
  }).find(({ date, slot }) => {
    const [h, m] = slot.end.split(":").map(Number);
    return slot.active && new Date(date).setHours(h, m, 0, 0) > Date.now();
  });
  const publishedHours = opening => opening ? `${opening.date.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "short" })} · ${opening.slot.start}–${opening.slot.end}` : "Sin horario publicado";
  const put = (root, selector, text) => { const el = root.querySelector(selector); if (el) el.textContent = text; };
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
    const page = `${STORAGE_PREFIX}field:${PAGE_KEY}:${fieldName}:${index}`;
    return ["solicitud.html", "perfil-proveedor.html", "disponibilidad.html"].includes(PAGE_KEY) ? clinicKey(page) : page;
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
    if (PAGE_KEY === "index.html") return;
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
    const profile = getClinic();
    return {
      providerId: clinicId,
      provider: profile.name,
      category: profile.category,
      location: profile.location,
      price: profile.price,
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
    const slot = getClinic().hours[(day + 6) % 7];
    if (!slot?.active || fields.time < slot.start || fields.time >= slot.end) {
      showToast("Elige un horario dentro de la disponibilidad publicada.");
      return;
    }
    const requests = getRequests();
    let id;
    do {
      // Unlike randomUUID(), getRandomValues() is also available on HTTP.
      const bytes = crypto.getRandomValues(new Uint8Array(8));
      id = `PC-${Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
    } while (requests.some(item => item.id === id));
    const request = { ...fields, id, status: "Pendiente", updatedAt: new Date().toISOString() };
    if (!persistRequests([request, ...requests])) return;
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
    if (!request || clinicOf(request) !== clinicId || request.status !== "Pendiente" || !["Aceptada", "Rechazada"].includes(status)) return false;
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
            const profile = Object.fromEntries([["name", "Nombre comercial"], ["category", "Categoría"], ["description", "Descripción"], ["price", "Tarifa base"], ["location", "Ubicación"], ["phone", "Teléfono"], ["email", "Correo"]].map(([key, label]) => [key, fieldValue(label)]));
            if (Object.values(profile).some(value => !value)) return showToast("Completa los datos públicos del perfil.");
            localStorage.setItem(clinicKey(PROFILE_KEY), JSON.stringify(profile));
          }
          if (PAGE_KEY === "disponibilidad.html") {
            const hours = [...document.querySelectorAll(".schedule-row")].map(row => {
              const [start, end, active] = row.querySelectorAll("input");
              return { start: start.value, end: end.value, active: active.checked };
            });
            if (hours.some(slot => slot.active && (!slot.start || !slot.end || slot.start >= slot.end))) return showToast("Revisa las horas de apertura y cierre.");
            localStorage.setItem(clinicKey(SCHEDULE_KEY), JSON.stringify(hours));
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

  const clinic = getClinic();
  if (document.body.classList.contains("provider-page")) {
    document.querySelectorAll('a[href="./panel-proveedor.html"], a[href="./perfil-proveedor.html"], a[href="./disponibilidad.html"]').forEach(link => {
      link.href = clinicURL(link.getAttribute("href").slice(2));
    });
  }
  if (PAGE_KEY === "perfil-proveedor.html") {
    const fields = { "Nombre comercial": "name", "Categoría": "category", "Descripción": "description", "Tarifa base": "price", "Ubicación": "location", "Teléfono": "phone", "Correo": "email" };
    document.querySelectorAll(".form-field").forEach(label => {
      const key = fields[label.querySelector("span")?.textContent];
      if (key) label.querySelector("input, select, textarea").value = clinic[key];
      if (clinicId !== "huellas" && label.querySelector("span")?.textContent === "WhatsApp") label.querySelector("input").value = "";
    });
  }
  if (PAGE_KEY === "disponibilidad.html") {
    document.querySelectorAll(".schedule-row").forEach((row, i) => {
      const [start, end, active] = row.querySelectorAll("input");
      const slot = clinic.hours[i];
      start.value = slot.start; end.value = slot.end; active.checked = slot.active;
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
  if (PAGE_KEY === "index.html") {
    const grid = document.querySelector(".provider-grid");
    const results = [...grid.querySelectorAll(".provider-card")].map((card, i) => {
      const profile = getClinic(clinics[i].id);
      const next = nextOpening(profile);
      put(card, "h3", profile.name); put(card, ".location", profile.location); put(card, ".category", profile.category); put(card, ".description", profile.description);
      put(card, ".provider-facts div:first-child dd", profile.price);
      put(card, ".provider-facts div:last-child dd", publishedHours(next));
      card.querySelector("a").href = clinicURL("detalle-proveedor.html", profile.id);
      card.classList.remove("provider-card--selected");
      return { card, profile, next, price: Number(profile.price.replace(/\D/g, "")) };
    });
    const aside = document.querySelector(".booking-summary");
    aside.querySelectorAll(".summary-block, .summary-price, a").forEach(el => el.remove());
    put(aside, ".eyebrow", "Cómo solicitar");
    put(aside, "#booking-title", "Elige un proveedor");
    put(aside, ".summary-help", "Abre la ficha de la clínica que prefieras para elegir fecha y hora. El proveedor deberá responder tu solicitud.");
    const search = document.querySelector(".search-panel");
    const query = search.querySelector("input");
    query.value = "";
    const [location, price] = search.querySelectorAll("select");
    const options = (select, entries) => select.replaceChildren(...entries.map(([value, text]) => new Option(text, value)));
    options(location, [["", "Todas las ubicaciones"], ...[...new Set(results.map(item => item.profile.location))].map(place => [place, place])]);
    options(price, [["", "Cualquier tarifa"], ["low", "Hasta $50.000"], ["mid", "Más de $50.000 hasta $100.000"], ["high", "Más de $100.000"]]);
    const sort = document.querySelector(".sort-control select");
    options(sort, [["default", "Orden del catálogo"], ["price", "Menor precio"], ["availability", "Próxima disponibilidad"]]);
    const filters = search.querySelector(".active-filters");
    filters.querySelectorAll(".filter-chip").forEach(button => button.remove());
    const clear = filters.querySelector(".clear-filters");
    const availableToday = document.createElement("button");
    availableToday.type = "button";
    availableToday.className = "button button--secondary";
    availableToday.textContent = "Disponible hoy";
    filters.before(availableToday);
    let todayOnly = false;
    const count = document.querySelector(".results-count");
    count.setAttribute("role", "status");
    const empty = document.createElement("p");
    empty.textContent = "No hay proveedores que coincidan con estos filtros.";
    const matchesPrice = (amount, band) => !band || (band === "low" ? amount <= 50000 : band === "mid" ? amount > 50000 && amount <= 100000 : amount > 100000);
    const render = () => {
      const words = normalize(query.value.trim()).split(/\s+/);
      const matching = results.filter(({ profile, price: amount, next }) =>
        words.every(word => normalize(`${profile.name} ${profile.category} ${profile.location} ${profile.description}`).includes(word))
        && (!location.value || location.value === profile.location) && matchesPrice(amount, price.value)
        && (!todayOnly || next?.date.toDateString() === new Date().toDateString()));
      if (sort.value === "price") matching.sort((a, b) => a.price - b.price);
      if (sort.value === "availability") {
        const start = item => {
          if (!item.next) return Number.MAX_SAFE_INTEGER;
          const [hour, minute] = item.next.slot.start.split(":").map(Number);
          return Math.max(Date.now(), new Date(item.next.date).setHours(hour, minute, 0, 0));
        };
        matching.sort((a, b) => start(a) - start(b));
      }
      grid.replaceChildren(...(matching.length ? matching.map(item => item.card) : [empty]));
      put(count, "strong", String(matching.length));
      put(count, "span", matching.length === 1 ? "proveedor encontrado" : "proveedores encontrados");
      filters.querySelectorAll(".filter-chip").forEach(button => button.remove());
      const addChip = (label, remove, focus) => {
        const button = document.createElement("button");
        button.type = "button"; button.className = "filter-chip"; button.textContent = `${label} ×`;
        button.setAttribute("aria-label", `Quitar filtro: ${label}`);
        button.addEventListener("click", () => { remove(); render(); focus.focus(); });
        filters.insertBefore(button, clear);
      };
      for (const [field, label] of [[query, query.value.trim()], [location, location.selectedOptions[0]?.text], [price, price.selectedOptions[0]?.text]]) {
        if (field.value.trim()) addChip(label, () => { field.value = ""; }, field);
      }
      if (todayOnly) addChip("Disponible hoy", () => { todayOnly = false; }, availableToday);
      availableToday.setAttribute("aria-pressed", String(todayOnly));
      availableToday.classList.toggle("button--primary", todayOnly);
      availableToday.classList.toggle("button--secondary", !todayOnly);
      const active = !!(query.value.trim() || location.value || price.value || todayOnly);
      clear.hidden = !active;
      filters.querySelector(".active-filters__label").hidden = !active;
    };
    query.addEventListener("input", render);
    query.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); render(); } });
    [location, price, sort].forEach(select => select.addEventListener("change", render));
    search.querySelector(".search-button").addEventListener("click", render);
    availableToday.addEventListener("click", () => { todayOnly = !todayOnly; render(); });
    clear.addEventListener("click", () => { query.value = location.value = price.value = ""; todayOnly = false; render(); query.focus(); });
    render();
  }
  if (PAGE_KEY === "detalle-proveedor.html") {
    const published = publishedHours(nextOpening(clinic));
    put(document, ".provider-hero h1", clinic.name); put(document, ".provider-hero .location", clinic.location);
    put(document, ".provider-logo", clinic.initials);
    put(document, ".provider-hero .eyebrow", clinic.category); put(document, ".detail-description", clinic.description);
    put(document, ".info-card:first-child strong", clinic.price); put(document, ".summary-price strong", clinic.price);
    put(document, ".info-card:nth-child(2) strong", published); put(document, ".availability-card h2", published);
    put(document, ".info-card:nth-child(3) strong", clinic.phone || clinic.email ? "Ver datos del perfil" : "No publicado");
    put(document, ".contact-list p:nth-child(1)", `Teléfono: ${clinic.phone || "No publicado"}`);
    put(document, ".contact-list p:nth-child(2)", `Correo: ${clinic.email || "No publicado"}`);
    put(document, ".contact-list p:nth-child(3)", `Ubicación: ${clinic.location}`);
    document.querySelector(".availability-card a").href = clinicURL("solicitud.html");
    document.querySelectorAll(".date-options, .time-options").forEach(element => element.remove());
  }
  if (PAGE_KEY === "solicitud.html") {
    put(document, ".form-card .eyebrow", clinic.name);
    put(document, ".back-link", `← Volver a ${clinic.name}`);
    document.querySelector(".back-link").href = clinicURL("detalle-proveedor.html");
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
      const slot = data.date ? hoursFor(clinic, new Date(`${data.date}T12:00:00`)) : null;
      list.replaceChildren(...[
        ["Proveedor", data.provider], ["Fecha y hora", `${data.date ? formatDate(data.date) : "Sin fecha"} · ${data.time || "Sin hora"}`],
        ["Horario publicado", slot ? (slot.active ? `${slot.start}–${slot.end}` : "Cerrado") : publishedHours(nextOpening(clinic))],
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
    const providerView = PAGE_KEY === "panel-proveedor.html";
    if (providerView) {
      put(document, ".page-heading .eyebrow", clinic.name);
      const label = document.createElement("label");
      label.className = "form-field";
      const caption = document.createElement("span");
      caption.textContent = "Clínica de demostración";
      const select = document.createElement("select");
      select.replaceChildren(...clinics.map(item => new Option(getClinic(item.id).name, item.id)));
      select.value = clinicId;
      select.addEventListener("change", () => window.location.assign(clinicURL("panel-proveedor.html", select.value)));
      label.append(caption, select);
      document.querySelector(".tabs").before(label);
    }
    const rows = [...document.querySelectorAll(".request-row")];
    const template = rows.find(row => row.querySelector("[data-request-id]"));
    if (template) {
      const list = template.parentElement;
      const tabs = [...document.querySelectorAll(".tabs .tab")];
      const states = ["", "Pendiente", "Aceptada", "Rechazada"];
      let active = 0;
      const render = () => {
        const requests = getRequests().filter(request => !providerView || clinicOf(request) === clinicId);
        const rendered = requests.filter(request => !states[active] || request.status === states[active]).map(request => {
          const row = template.cloneNode(true);
          renderRequestData(request, row);
          const link = row.querySelector("a");
          const query = `id=${encodeURIComponent(request.id)}`;
          if (link) link.href = providerView ? `${clinicURL("detalle-solicitud-proveedor.html")}&${query}` : `./confirmacion.html?${query}`;
          return row;
        });
        if (!rendered.length) {
          const empty = document.createElement("p");
          empty.setAttribute("role", "status");
          empty.textContent = states[active] ? "No hay solicitudes con este estado." : "Aún no hay solicitudes guardadas.";
          rendered.push(empty);
        }
        list.replaceChildren(...rendered);
        tabs.forEach((button, i) => {
          button.classList.toggle("tab--active", i === active);
          button.setAttribute("aria-pressed", String(i === active));
        });
        document.querySelectorAll(".stat-chips .status").forEach((chip, i) => {
          const total = requests.filter(item => item.status === states[i + 1]).length;
          chip.textContent = `${total} ${states[i + 1].toLowerCase()}${total === 1 ? "" : "s"}`;
        });
      };
      tabs.forEach((button, i) => button.addEventListener("click", () => { active = i; render(); }));
      window.addEventListener("pageshow", render);
      window.addEventListener("storage", event => { if (event.key === REQUESTS_KEY || event.key === null) render(); });
      render();
    }
  }
  if (["confirmacion.html", "detalle-solicitud-proveedor.html"].includes(PAGE_KEY)) {
    const found = getRequest();
    const request = PAGE_KEY === "detalle-solicitud-proveedor.html" && found && clinicOf(found) !== clinicId ? null : found;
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
