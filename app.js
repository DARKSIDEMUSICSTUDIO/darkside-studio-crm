const STORAGE_KEY = "darkside-studio-crm-v1";
const pages = ["overview", "artists", "projects", "schedule", "pipeline", "followups"];
const pageNames = {
  overview: "Overview",
  artists: "Artists",
  projects: "Projects",
  schedule: "Schedule",
  pipeline: "Pipeline",
  followups: "Follow-ups",
};
const stages = ["New lead", "In conversation", "Proposal sent", "Won"];
const today = new Date();
const dateOffset = (days) => {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const demoData = {
  artists: [
    { id: "artist-1", name: "Maya Rivers", email: "maya.rivers@example.com", phone: "(555) 010-2040", genre: "R&B / Soul", status: "Active", notes: "Prefers evening sessions." },
    { id: "artist-2", name: "Jordan Lee", email: "jordan.lee@example.com", phone: "(555) 010-6751", genre: "Hip-hop", status: "Active", notes: "Working on debut EP." },
    { id: "artist-3", name: "The Velvet Hours", email: "hello@velvethours.example", phone: "(555) 010-9324", genre: "Indie rock", status: "Returning", notes: "Band, 4 members." },
    { id: "artist-4", name: "Andre Cole", email: "andre.cole@example.com", phone: "(555) 010-4812", genre: "Pop", status: "New", notes: "" },
  ],
  projects: [
    { id: "project-1", name: "After The Rain — EP", artistId: "artist-1", type: "EP Production", status: "In progress", progress: 68, dueDate: dateOffset(12) },
    { id: "project-2", name: "No Static", artistId: "artist-2", type: "Single", status: "Mixing", progress: 42, dueDate: dateOffset(7) },
    { id: "project-3", name: "Live Room Sessions", artistId: "artist-3", type: "Recording", status: "Planning", progress: 18, dueDate: dateOffset(25) },
  ],
  bookings: [
    { id: "booking-1", title: "Vocal tracking", artistId: "artist-1", date: dateOffset(0), time: "10:00", duration: "3 hours", room: "Studio A" },
    { id: "booking-2", title: "Mix review", artistId: "artist-2", date: dateOffset(0), time: "14:30", duration: "1 hour", room: "Control Room" },
    { id: "booking-3", title: "Band rehearsal", artistId: "artist-3", date: dateOffset(1), time: "16:00", duration: "2 hours", room: "Live Room" },
    { id: "booking-4", title: "Production session", artistId: "artist-1", date: dateOffset(3), time: "11:00", duration: "4 hours", room: "Studio A" },
  ],
  leads: [
    { id: "lead-1", name: "Andre Cole", service: "Single production", value: 1200, stage: "New lead", date: dateOffset(-1), notes: "Referred by Maya." },
    { id: "lead-2", name: "Nia Summers", service: "Vocal recording", value: 450, stage: "In conversation", date: dateOffset(-3), notes: "Looking at next month." },
    { id: "lead-3", name: "The Velvet Hours", service: "EP mixing", value: 1800, stage: "Proposal sent", date: dateOffset(-5), notes: "Follow up on estimate." },
  ],
  followups: [
    { id: "task-1", title: "Send revised mix", artistId: "artist-2", date: dateOffset(0), done: false },
    { id: "task-2", title: "Confirm Saturday session", artistId: "artist-3", date: dateOffset(0), done: false },
    { id: "task-3", title: "Share vocal references", artistId: "artist-1", date: dateOffset(1), done: false },
    { id: "task-4", title: "Check in about project", artistId: "artist-4", date: dateOffset(-1), done: false },
  ],
};

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return structuredClone(demoData);
    const parsed = JSON.parse(saved);
    return Object.fromEntries(Object.keys(demoData).map((key) => [key, Array.isArray(parsed[key]) ? parsed[key] : []]));
  } catch (error) {
    console.error("Could not load CRM data from this device.", error);
    return structuredClone(demoData);
  }
}
let data = loadData();
let activePage = "overview";
let searchQuery = "";
let toastTimer;
const pageContent = document.querySelector("#page-content");
const dialog = document.querySelector("#record-dialog");
const dialogContent = document.querySelector("#dialog-content");

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Could not save CRM data on this device.", error);
    showToast("Couldn't save changes. Check device storage settings.");
    throw error;
  }
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}
function artistName(id) {
  return data.artists.find((artist) => artist.id === id)?.name || "Unassigned";
}
function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
}
function formatDate(value, options = { month: "short", day: "numeric" }) {
  if (!value) return "No date";
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, options);
}
function formatTime(value = "09:00") {
  return new Date(`2000-01-01T${value}`).toLocaleTimeString([], { hour: "numeric", minute: value.endsWith(":00") ? undefined : "2-digit" });
}
function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2400);
}
function filtered(items, fields) {
  if (!searchQuery) return items;
  const query = searchQuery.toLowerCase();
  return items.filter((item) => fields.some((field) => String(item[field] || "").toLowerCase().includes(query)));
}
function setPage(page) {
  if (!pages.includes(page)) return;
  activePage = page;
  document.querySelector("#page-title").textContent = pageNames[page];
  document.querySelectorAll("[data-page]").forEach((button) => button.classList.toggle("active", button.dataset.page === page));
  render();
}
function pageHeading(title, subtitle, action = "") {
  return `<div class="page-heading"><div><div class="eyebrow">DARKSIDE MUSIC STUDIO</div><h1>${title}</h1><p class="subtitle">${subtitle}</p></div><div>${action}</div></div>`;
}
function createAction(kind, label = "＋ Add new") {
  return `<button class="button button-primary" data-create="${kind}">${label}</button>`;
}
function getTodayBookings() {
  const todayKey = dateOffset(0);
  return data.bookings.filter((booking) => booking.date === todayKey).sort((a, b) => a.time.localeCompare(b.time));
}
function upcomingFollowups() {
  return data.followups.filter((task) => !task.done).sort((a, b) => a.date.localeCompare(b.date));
}
function statusClass(status) {
  if (["Active", "Won", "In progress"].includes(status)) return "green";
  if (["Mixing", "In conversation"].includes(status)) return "blue";
  if (["Proposal sent", "Returning"].includes(status)) return "orange";
  return "purple";
}
function renderOverview() {
  const activeProjects = data.projects.filter((project) => project.status !== "Complete").length;
  const openValue = data.leads.filter((lead) => lead.stage !== "Won").reduce((sum, lead) => sum + Number(lead.value || 0), 0);
  const todayBookings = getTodayBookings();
  const tasks = upcomingFollowups().slice(0, 4);
  const stageCounts = stages.map((stage) => data.leads.filter((lead) => lead.stage === stage).length);
  const stageColors = ["", "blue", "orange", "purple"];
  const maxCount = Math.max(1, ...stageCounts);
  const greeting = new Date().getHours() < 12 ? "morning" : "afternoon";
  return `${pageHeading("Good " + greeting + ", studio.", "Here's what's happening across your studio today.", `<span class="date-label">${formatDate(dateOffset(0), { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</span>`)}
    <div class="stats-grid">
      <article class="stat-card"><div class="stat-label">Total artists <span class="stat-icon">◎</span></div><div class="stat-value">${data.artists.length}</div><div class="stat-foot"><span class="positive">Your roster</span> in one place</div></article>
      <article class="stat-card"><div class="stat-label">Active projects <span class="stat-icon">▤</span></div><div class="stat-value">${activeProjects}</div><div class="stat-foot">Across your current roster</div></article>
      <article class="stat-card"><div class="stat-label">Sessions today <span class="stat-icon">▦</span></div><div class="stat-value">${todayBookings.length}</div><div class="stat-foot">On today's studio schedule</div></article>
      <article class="stat-card"><div class="stat-label">Open pipeline <span class="stat-icon">↗</span></div><div class="stat-value">$${openValue.toLocaleString()}</div><div class="stat-foot">Potential lead value</div></article>
    </div>
    <div class="overview-grid">
      <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Today's schedule</h2><p class="panel-subtitle">${formatDate(dateOffset(0), { weekday: "long", month: "long", day: "numeric" })}</p></div><button class="text-button" data-navigate="schedule">View schedule →</button></div>
        <div class="booking-list">${todayBookings.length ? todayBookings.map((booking, index) => `<div class="booking-row"><div class="time-block"><strong>${formatTime(booking.time)}</strong>${escapeHtml(booking.duration)}</div><div class="booking-color ${["", "orange", "blue", "purple"][index % 4]}"></div><div class="row-main"><strong>${escapeHtml(booking.title)}</strong><span>${escapeHtml(artistName(booking.artistId))} · ${escapeHtml(booking.room)}</span></div></div>`).join("") : `<div class="empty-state">No sessions booked for today.</div>`}</div>
      </section>
      <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Follow-ups</h2><p class="panel-subtitle">A little follow-through goes a long way</p></div><button class="text-button" data-navigate="followups">View all →</button></div>
        <div class="followup-list">${tasks.length ? tasks.map((task) => `<div class="followup-row"><button class="check-button" data-complete="${task.id}" aria-label="Mark ${escapeHtml(task.title)} complete"></button><div class="row-main"><strong>${escapeHtml(task.title)}</strong><span>${escapeHtml(artistName(task.artistId))}</span></div><span class="due-label ${task.date < dateOffset(0) ? "overdue" : ""}">${task.date === dateOffset(0) ? "Today" : formatDate(task.date)}</span></div>`).join("") : `<div class="empty-state">You're all caught up.</div>`}</div>
      </section>
    </div>
    <section class="panel section-spacer"><div class="panel-header"><div><h2 class="panel-title">Lead pipeline</h2><p class="panel-subtitle">Keep every opportunity moving</p></div><button class="text-button" data-navigate="pipeline">Open pipeline →</button></div>
      <div class="pipeline-summary"><div><strong>$${openValue.toLocaleString()}</strong><span>Open opportunities</span></div><div><strong>${data.leads.length}</strong><span>Total leads</span></div></div>
      <div class="pipeline-bar">${stageCounts.map((count, i) => `<span style="width:${(count / maxCount) * 25}%;min-width:${count ? "8px" : "0"}"></span>`).join("")}</div>
      <div class="pipeline-legend">${stages.map((stage, i) => `<span class="legend-item"><i class="legend-dot ${stageColors[i]}"></i>${escapeHtml(stage)} (${stageCounts[i]})</span>`).join("")}</div>
    </section>`;
}
function renderArtists() {
  const artists = filtered(data.artists, ["name", "email", "phone", "genre", "status"]);
  return `${pageHeading("Your artists", "Build better relationships, one session at a time.", createAction("artist", "＋ Add artist"))}
    <section class="table-panel"><div class="table-toolbar"><span class="subtitle">${artists.length} artist${artists.length === 1 ? "" : "s"} in your roster</span><span class="subtitle">Search using the bar above</span></div>
      ${artists.length ? `<div class="table-wrap"><table><thead><tr><th>Artist</th><th>Genre</th><th>Contact</th><th>Projects</th><th>Status</th><th></th></tr></thead><tbody>${artists.map((artist) => `<tr><td><div class="person-cell"><span class="person-avatar">${escapeHtml(initials(artist.name))}</span><span>${escapeHtml(artist.name)}</span></div></td><td>${escapeHtml(artist.genre || "—")}</td><td>${escapeHtml(artist.email || artist.phone || "—")}</td><td>${data.projects.filter((project) => project.artistId === artist.id).length}</td><td><span class="tag ${statusClass(artist.status)}">${escapeHtml(artist.status)}</span></td><td><div class="row-actions"><button class="row-menu" data-edit="artist:${artist.id}" aria-label="Edit ${escapeHtml(artist.name)}">✎</button><button class="row-menu" data-delete="artist:${artist.id}" aria-label="Delete ${escapeHtml(artist.name)}">×</button></div></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty-state"><strong>No artists found</strong>Add a new artist or adjust your search.</div>`}</section>`;
}
function renderProjects() {
  const projects = filtered(data.projects, ["name", "type", "status"]).filter((project) => !searchQuery || artistName(project.artistId).toLowerCase().includes(searchQuery.toLowerCase()) || [project.name, project.type, project.status].some((value) => String(value).toLowerCase().includes(searchQuery.toLowerCase())));
  return `${pageHeading("Projects", "Keep every release, recording, and mix on track.", createAction("project", "＋ Add project"))}
    ${projects.length ? `<div class="cards-grid">${projects.map((project) => `<article class="project-card"><div class="project-top"><span class="project-mark">♫</span><span class="tag ${statusClass(project.status)}">${escapeHtml(project.status)}</span></div><h3>${escapeHtml(project.name)}</h3><div class="project-client">${escapeHtml(artistName(project.artistId))} · ${escapeHtml(project.type)}</div><div class="progress-track"><div class="progress-fill" style="width:${Math.max(0, Math.min(100, Number(project.progress) || 0))}%"></div></div><div class="project-meta"><span>${Number(project.progress) || 0}% complete</span><span>Due ${formatDate(project.dueDate)}</span></div><div class="row-actions card-actions"><button class="text-button" data-edit="project:${project.id}">Edit</button><button class="text-button" data-delete="project:${project.id}">Remove</button></div></article>`).join("")}</div>` : `<section class="panel empty-state"><strong>No projects yet</strong>Create a project and connect it to an artist.</section>`}`;
}
function renderSchedule() {
  const days = Array.from({ length: 10 }, (_, index) => dateOffset(index));
  const bookings = filtered(data.bookings, ["title", "room", "date", "time"]).filter((booking) => !searchQuery || artistName(booking.artistId).toLowerCase().includes(searchQuery.toLowerCase()) || [booking.title, booking.room].some((value) => String(value).toLowerCase().includes(searchQuery.toLowerCase())));
  const upcoming = bookings.filter((booking) => booking.date >= dateOffset(0));
  return `${pageHeading("Studio schedule", "Your sessions, sorted. Plan the days ahead.", createAction("booking", "＋ Book a session"))}
    <div class="schedule-list">${days.map((day) => {
      const dayBookings = upcoming.filter((booking) => booking.date === day).sort((a, b) => a.time.localeCompare(b.time));
      return `<div class="schedule-day"><div class="schedule-date">${day === dateOffset(0) ? "TODAY" : formatDate(day, { weekday: "short" }).toUpperCase()}<strong>${formatDate(day, { day: "numeric" })}</strong></div><div class="schedule-events">${dayBookings.length ? dayBookings.map((booking, index) => `<article class="schedule-event ${["", "orange", "blue"][index % 3]}"><strong>${formatTime(booking.time)} · ${escapeHtml(booking.title)}</strong><span>${escapeHtml(artistName(booking.artistId))} · ${escapeHtml(booking.duration)} · ${escapeHtml(booking.room)}</span><div class="row-actions"><button class="text-button" data-edit="booking:${booking.id}">Edit</button><button class="text-button" data-delete="booking:${booking.id}">Cancel</button></div></article>`).join("") : `<span class="subtitle">No sessions booked</span>`}</div></div>`;
    }).join("")}</div>`;
}
function renderPipeline() {
  return `${pageHeading("Lead pipeline", "Turn new conversations into great records.", createAction("lead", "＋ Add lead"))}
    <div class="kanban">${stages.map((stage, index) => {
      const leads = filtered(data.leads.filter((lead) => lead.stage === stage), ["name", "service", "notes"]);
      return `<section class="kanban-column"><div class="kanban-heading"><i class="legend-dot ${["", "blue", "orange", "purple"][index]}"></i>${escapeHtml(stage)}<span class="column-count">${leads.length}</span></div>${leads.map((lead) => `<article class="lead-card"><strong>${escapeHtml(lead.name)}</strong><p>${escapeHtml(lead.service)}</p><div class="lead-card-foot"><span>$${Number(lead.value || 0).toLocaleString()}</span><span>${formatDate(lead.date)}</span></div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><select aria-label="Move ${escapeHtml(lead.name)} to stage" data-stage="${lead.id}" style="max-width:135px;border:0;background:#f7f7f4;border-radius:4px;padding:5px;color:#777;font-size:8px">${stages.map((item) => `<option ${item === lead.stage ? "selected" : ""}>${escapeHtml(item)}</option>`).join("")}</select><span class="row-actions"><button class="text-button" data-edit="lead:${lead.id}">Edit</button><button class="text-button" data-delete="lead:${lead.id}">Remove</button></span></div></article>`).join("") || `<div class="empty-state">No leads here</div>`}</section>`;
    }).join("")}</div>`;
}
function renderFollowups() {
  const tasks = filtered(data.followups.filter((task) => !task.done), ["title", "date"]).filter((task) => !searchQuery || artistName(task.artistId).toLowerCase().includes(searchQuery.toLowerCase()) || task.title.toLowerCase().includes(searchQuery.toLowerCase())).sort((a, b) => a.date.localeCompare(b.date));
  return `${pageHeading("Follow-ups", "Make sure no conversation falls through the cracks.", createAction("followup", "＋ Add follow-up"))}
    <div class="followup-page-list">${tasks.length ? tasks.map((task) => `<div class="followup-row"><button class="check-button" data-complete="${task.id}" aria-label="Mark ${escapeHtml(task.title)} complete"></button><div class="row-main"><strong>${escapeHtml(task.title)}</strong><span>${escapeHtml(artistName(task.artistId))}</span></div><span class="due-label ${task.date < dateOffset(0) ? "overdue" : ""}">${task.date < dateOffset(0) ? "Overdue · " : ""}${formatDate(task.date, { weekday: "short", month: "short", day: "numeric" })}</span><span class="row-actions"><button class="text-button" data-edit="followup:${task.id}">Edit</button><button class="text-button" data-delete="followup:${task.id}">Remove</button></span></div>`).join("") : `<div class="empty-state"><strong>All caught up</strong>Add a follow-up to keep the next step on your radar.</div>`}</div>`;
}
function render() {
  const renderers = { overview: renderOverview, artists: renderArtists, projects: renderProjects, schedule: renderSchedule, pipeline: renderPipeline, followups: renderFollowups };
  pageContent.innerHTML = renderers[activePage]();
  document.querySelector("#artist-count").textContent = data.artists.length || "";
  const dueCount = data.followups.filter((task) => !task.done && task.date <= dateOffset(0)).length;
  document.querySelector("#followup-count").textContent = dueCount || "";
}

const artistOptions = (selected = "") => data.artists.map((artist) => `<option value="${artist.id}" ${selected === artist.id ? "selected" : ""}>${escapeHtml(artist.name)}</option>`).join("");
function field(label, name, type = "text", options = {}) {
  const full = options.full ? " full" : "";
  const required = options.required ? "required" : "";
  let control;
  if (options.choices) control = `<select name="${name}" ${required}>${options.choices.map((choice) => `<option value="${escapeHtml(choice)}">${escapeHtml(choice)}</option>`).join("")}</select>`;
  else if (options.artists) control = `<select name="${name}" ${required}><option value="">Choose artist</option>${artistOptions()}</select>`;
  else if (type === "textarea") control = `<textarea name="${name}" ${required} placeholder="${escapeHtml(options.placeholder || "")}"></textarea>`;
  else control = `<input name="${name}" type="${type}" ${required} ${options.min !== undefined ? `min="${options.min}"` : ""} ${options.max !== undefined ? `max="${options.max}"` : ""} placeholder="${escapeHtml(options.placeholder || "")}" />`;
  return `<div class="field${full}"><label>${escapeHtml(label)}</label>${control}</div>`;
}
const forms = {
  artist: {
    title: "Add an artist",
    description: "Save a contact to your studio roster.",
    fields: () => field("Artist or band name", "name", "text", { required: true, full: true })
      + field("Email", "email", "email") + field("Phone", "phone", "tel")
      + field("Genre", "genre") + field("Relationship", "status", "text", { choices: ["New", "Active", "Returning"] })
      + field("Notes", "notes", "textarea", { full: true }),
    collect: (form) => ({ name: form.name, email: form.email, phone: form.phone, genre: form.genre, status: form.status, notes: form.notes }),
    list: "artists",
  },
  project: {
    title: "Create a project",
    description: "Track a release or studio project from start to finish.",
    fields: () => field("Project name", "name", "text", { required: true, full: true })
      + field("Artist", "artistId", "text", { artists: true, required: true })
      + field("Type", "type", "text", { choices: ["Single", "EP Production", "Album", "Recording", "Mixing", "Mastering", "Other"] })
      + field("Status", "status", "text", { choices: ["Planning", "In progress", "Recording", "Mixing", "Complete"] })
      + field("Due date", "dueDate", "date", { required: true })
      + field("Progress (%)", "progress", "number", { min: 0, max: 100 }),
    collect: (form) => ({ name: form.name, artistId: form.artistId, type: form.type, status: form.status, dueDate: form.dueDate, progress: Number(form.progress) || 0 }),
    list: "projects",
  },
  booking: {
    title: "Book a session",
    description: "Add a recording, rehearsal, or production session.",
    fields: () => field("Session title", "title", "text", { required: true, full: true })
      + field("Artist", "artistId", "text", { artists: true, required: true })
      + field("Room", "room", "text", { placeholder: "e.g. Studio A" })
      + field("Date", "date", "date", { required: true })
      + field("Start time", "time", "time", { required: true })
      + field("Duration", "duration", "text", { placeholder: "e.g. 2 hours" }),
    collect: (form) => ({ title: form.title, artistId: form.artistId, room: form.room, date: form.date, time: form.time, duration: form.duration }),
    list: "bookings",
  },
  lead: {
    title: "Add a lead",
    description: "Capture a new opportunity and move it through your pipeline.",
    fields: () => field("Artist or contact", "name", "text", { required: true, full: true })
      + field("Service", "service", "text", { required: true })
      + field("Estimated value ($)", "value", "number", { min: 0 })
      + field("Stage", "stage", "text", { choices: stages })
      + field("Date added", "date", "date", { required: true })
      + field("Notes", "notes", "textarea", { full: true }),
    collect: (form) => ({ name: form.name, service: form.service, value: Number(form.value) || 0, stage: form.stage, date: form.date, notes: form.notes }),
    list: "leads",
  },
  followup: {
    title: "Add a follow-up",
    description: "Set a reminder for the next step with an artist.",
    fields: () => field("What needs to happen?", "title", "text", { required: true, full: true })
      + field("Artist", "artistId", "text", { artists: true, required: true })
      + field("Due date", "date", "date", { required: true }),
    collect: (form) => ({ title: form.title, artistId: form.artistId, date: form.date, done: false }),
    list: "followups",
  },
};
function openCreate(kind) {
  openRecord(kind);
}
function openRecord(kind, existing = null) {
  const config = forms[kind];
  if (!config) return;
  if (kind !== "artist" && data.artists.length === 0) {
    showToast("Add an artist first, then link it to this record.");
    setPage("artists");
    return;
  }
  const title = existing ? `Edit ${kind}` : config.title;
  dialogContent.innerHTML = `<div class="eyebrow">DARKSIDE MUSIC STUDIO</div><h2 class="dialog-title">${title}</h2><p class="dialog-description">${config.description}</p><form id="record-form"><div class="form-grid">${config.fields()}</div><div class="form-actions"><button type="button" class="button button-secondary" data-close-dialog>Cancel</button><button type="submit" class="button button-primary">${existing ? "Save changes" : "Save record"}</button></div></form>`;
  dialog.showModal();
  const form = dialogContent.querySelector("#record-form");
  if (existing) {
    for (const [name, value] of Object.entries(existing)) {
      const input = form.elements.namedItem(name);
      if (input) input.value = value;
    }
  }
  const dateInput = form.querySelector('input[type="date"]');
  if (dateInput && !existing) dateInput.value = dateOffset(0);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const record = config.collect(Object.fromEntries(new FormData(form)));
    if (existing) Object.assign(existing, record);
    else {
      record.id = `${kind}-${crypto.randomUUID()}`;
      if (kind === "artist") data.artists.unshift(record);
      else data[config.list].unshift(record);
    }
    saveData();
    dialog.close();
    render();
    showToast(existing ? "Changes saved." : "Saved to your studio CRM.");
  });
}
function openCreateChooser() {
  const choices = [
    ["artist", "◎", "Artist", "Add a client or artist to your roster"],
    ["project", "▤", "Project", "Track a release or studio project"],
    ["booking", "▦", "Studio booking", "Schedule a recording or rehearsal"],
    ["lead", "⇢", "Lead", "Capture a new opportunity"],
    ["followup", "◷", "Follow-up", "Set a reminder for the next step"],
  ];
  dialogContent.innerHTML = `<div class="eyebrow">DARKSIDE MUSIC STUDIO</div><h2 class="dialog-title">What would you like to add?</h2><p class="dialog-description">Choose a record type to get started.</p><div class="create-choices">${choices.map(([kind, icon, title, description]) => `<button class="create-choice" data-create-choice="${kind}"><span class="choice-icon">${icon}</span><span><strong>${title}</strong><small>${description}</small></span><span class="choice-arrow">→</span></button>`).join("")}</div>`;
  dialog.showModal();
}
function deleteRecord(value) {
  const [type, id] = value.split(":");
  const listByType = { artist: "artists", project: "projects", booking: "bookings", lead: "leads", followup: "followups" };
  const list = listByType[type];
  if (!list) return;
  const record = data[list].find((item) => item.id === id);
  if (!record || !window.confirm(`Remove "${record.name || record.title}"? This can't be undone.`)) return;
  data[list] = data[list].filter((item) => item.id !== id);
  if (type === "artist") {
    data.projects = data.projects.filter((item) => item.artistId !== id);
    data.bookings = data.bookings.filter((item) => item.artistId !== id);
    data.followups = data.followups.filter((item) => item.artistId !== id);
  }
  saveData();
  render();
  showToast("Record removed.");
}
document.querySelector("#navigation").addEventListener("click", (event) => {
  const button = event.target.closest("[data-page]");
  if (button) setPage(button.dataset.page);
});
document.querySelector(".mobile-footer").addEventListener("click", (event) => {
  const button = event.target.closest("[data-page]");
  if (button) setPage(button.dataset.page);
});
document.querySelector("#page-content").addEventListener("click", (event) => {
  const create = event.target.closest("[data-create]");
  const navigate = event.target.closest("[data-navigate]");
  const complete = event.target.closest("[data-complete]");
  const remove = event.target.closest("[data-delete]");
  const edit = event.target.closest("[data-edit]");
  const close = event.target.closest("[data-close-dialog]");
  const createChoice = event.target.closest("[data-create-choice]");
  if (create) openCreate(create.dataset.create);
  if (createChoice) openCreate(createChoice.dataset.createChoice);
  if (edit) {
    const [kind, id] = edit.dataset.edit.split(":");
    const collection = forms[kind]?.list || (kind === "artist" ? "artists" : kind === "booking" ? "bookings" : null);
    const record = collection && data[collection].find((item) => item.id === id);
    if (record) openRecord(kind, record);
  }
  if (navigate) setPage(navigate.dataset.navigate);
  if (complete) {
    const task = data.followups.find((item) => item.id === complete.dataset.complete);
    if (task) task.done = true;
    saveData();
    render();
    showToast("Follow-up marked complete.");
  }
  if (remove) deleteRecord(remove.dataset.delete);
  if (close) dialog.close();
});
dialogContent.addEventListener("click", (event) => {
  const choice = event.target.closest("[data-create-choice]");
  if (!choice) return;
  const kind = choice.dataset.createChoice;
  dialog.close();
  openCreate(kind);
});
document.querySelector("#page-content").addEventListener("change", (event) => {
  const selector = event.target.closest("[data-stage]");
  if (!selector) return;
  const lead = data.leads.find((item) => item.id === selector.dataset.stage);
  if (lead) lead.stage = selector.value;
  saveData();
  render();
  showToast("Lead stage updated.");
});
document.querySelector("#create-button").addEventListener("click", openCreateChooser);
document.querySelector("#global-search").addEventListener("input", (event) => {
  searchQuery = event.target.value.trim();
  if (activePage === "overview") setPage("artists");
  else render();
});
document.querySelector("#data-info").addEventListener("click", () => {
  window.alert("Your CRM records are saved in this browser on this device. This first version does not sync data between devices. Export or backup features can be added before using it as your only record system.");
});
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#global-search").focus();
  }
  if (event.key === "Escape" && dialog.open) dialog.close();
});
render();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch((error) => console.error("Service worker registration failed.", error)));
}
