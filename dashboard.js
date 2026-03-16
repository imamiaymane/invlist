const guestTable = document.getElementById("guestTable");
const emptyState = document.getElementById("emptyState");
const searchGuests = document.getElementById("searchGuests");
const refreshButton = document.getElementById("refreshButton");
const dashboardStatus = document.getElementById("dashboardStatus");
const totalGuests = document.getElementById("totalGuests");
const guestsWithPhone = document.getElementById("guestsWithPhone");
const latestGuest = document.getElementById("latestGuest");

let guests = [];

function setStatus(message, type = "") {
  dashboardStatus.textContent = message;
  dashboardStatus.className = "status-message";

  if (type) {
    dashboardStatus.classList.add(`is-${type}`);
  }
}

function formatRegistered(guest) {
  if (guest.created_at) {
    const date = new Date(guest.created_at);

    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat("de-DE", {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(date);
    }
  }

  if (guest.id) {
    return `#${guest.id}`;
  }

  return "-";
}

function updateStats(rows) {
  totalGuests.textContent = String(rows.length);
  guestsWithPhone.textContent = String(rows.filter((guest) => guest.phone).length);
  latestGuest.textContent = rows[0]?.name || "-";
}

function renderRows(rows) {
  guestTable.innerHTML = "";
  emptyState.classList.toggle("hidden", rows.length > 0);
  updateStats(rows);

  rows.forEach((guest, index) => {
    const row = document.createElement("article");
    row.className = "table-row";
    row.innerHTML = `
      <div>
        <strong>${guest.name || "Ohne Namen"}</strong>
      </div>
      <span data-label="E-Mail">${guest.email || "-"}</span>
      <span data-label="Telefon">${guest.phone || "-"}</span>
      <span data-label="Registriert">${index + 1}</span>
    `;
    guestTable.appendChild(row);
  });
}

function filterGuests() {
  const query = searchGuests.value.trim().toLowerCase();

  if (!query) {
    renderRows(guests);
    return;
  }

  const filtered = guests.filter((guest) => {
    return [guest.name, guest.email, guest.phone, guest.id ? String(guest.id) : ""]
      .filter(Boolean)
      .some((value) => value.toLowerCase().includes(query));
  });

  renderRows(filtered);
}

async function loadGuests() {
  setStatus("Gästeliste wird geladen...");

  try {
    const response = await fetch("/api/guests");
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Gästeliste konnte nicht geladen werden.");
    }

    guests = result.guests || [];
    renderRows(guests);
    setStatus(`${guests.length} Registrierungen geladen.`, "success");
  } catch (error) {
    console.error(error);
    setStatus(error.message || "Fehler beim Laden des Dashboards.", "error");
  }
}

searchGuests.addEventListener("input", filterGuests);
refreshButton.addEventListener("click", loadGuests);
loadGuests();

