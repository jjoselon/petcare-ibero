(() => {
  const STORAGE_PREFIX = "petcare:mvp:";
  const PAGE_KEY = window.location.pathname.split("/").pop() || "index.html";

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
      const storedValue = localStorage.getItem(key);

      if (storedValue !== null) {
        try {
          readField(field, storedValue);
        } catch {
          localStorage.removeItem(key);
        }
      }

      const persist = () => writeField(field, key);
      field.addEventListener("input", persist);
      field.addEventListener("change", persist);
    });
  }

  function fieldValue(labelText) {
    const labels = Array.from(document.querySelectorAll("label"));
    const label = labels.find((item) => item.textContent.trim().startsWith(labelText));
    return label?.querySelector("input, select, textarea")?.value.trim() || "";
  }

  function saveRequest() {
    const request = {
      id: "PC-2406",
      provider: "Clínica Huellas",
      category: "Veterinaria",
      service: fieldValue("Servicio") || "Consulta veterinaria",
      date: fieldValue("Fecha") || "2026-10-18",
      time: fieldValue("Hora") || "10:30",
      notes: fieldValue("Notas para el proveedor"),
      contactName: fieldValue("Nombre de contacto") || "Laura Martínez",
      phone: fieldValue("Teléfono") || "300 123 4567",
      status: "Pendiente",
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(`${STORAGE_PREFIX}request:PC-2406`, JSON.stringify(request));
  }

  function getRequest() {
    const storedRequest = localStorage.getItem(`${STORAGE_PREFIX}request:PC-2406`);
    if (!storedRequest) return null;

    try {
      return JSON.parse(storedRequest);
    } catch {
      localStorage.removeItem(`${STORAGE_PREFIX}request:PC-2406`);
      return null;
    }
  }

  function updateRequestStatus(status) {
    const request = getRequest() || {
      id: "PC-2406",
      provider: "Clínica Huellas",
      category: "Veterinaria",
      service: "Consulta veterinaria",
      date: "2026-10-18",
      time: "10:30",
      notes: "Necesito una consulta general y orientación sobre vacunación.",
      contactName: "Laura Martínez",
      phone: "300 123 4567",
    };

    request.status = status;
    request.updatedAt = new Date().toISOString();
    localStorage.setItem(`${STORAGE_PREFIX}request:PC-2406`, JSON.stringify(request));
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

  function renderRequestData() {
    const request = getRequest();
    if (!request) return;

    document.querySelectorAll("[data-request-id]").forEach((element) => {
      element.textContent = request.id;
    });
    document.querySelectorAll("[data-request-provider]").forEach((element) => {
      element.textContent = request.provider;
    });
    document.querySelectorAll("[data-request-service]").forEach((element) => {
      element.textContent = request.service;
    });
    document.querySelectorAll("[data-request-contact]").forEach((element) => {
      element.textContent = request.contactName;
    });
    document.querySelectorAll("[data-request-phone]").forEach((element) => {
      element.textContent = request.phone;
    });
    document.querySelectorAll("[data-request-notes]").forEach((element) => {
      element.textContent = request.notes || "Sin notas adicionales.";
    });
    document.querySelectorAll("[data-request-date]").forEach((element) => {
      element.textContent = `${formatDate(request.date)} · ${request.time}`;
    });
    document.querySelectorAll("[data-request-status]").forEach((element) => {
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
      element.addEventListener("click", () => {
        updateRequestStatus(element.dataset.setRequestStatus);
      });
    });

    document.querySelectorAll("[data-save-feedback]").forEach((element) => {
      element.addEventListener("click", () => {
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
  renderRequestData();
})();
