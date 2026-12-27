const role = sessionStorage.getItem('autorent_role');
const userName = sessionStorage.getItem('autorent_user');
if (!role) window.location.href = '/connexion.html';

const $ = (selector) => document.querySelector(selector);
const vehicleGrid = $('#vehicleGrid');
let vehicles = [];
let categories = [];
let selectedVehicle = null;

$('#userName').textContent = userName || 'Utilisateur';
$('#userRole').textContent = role === 'administrateur' ? 'Administrateur' : 'Client';
$('#avatar').textContent = (userName || 'U')[0].toUpperCase();
document.querySelectorAll('.admin-only').forEach(el => {
  if (role !== 'administrateur') el.classList.add('hidden');
  else el.classList.remove('hidden');
});

// Échappe le texte avant de l'insérer avec innerHTML
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

async function api(url, options = {}) {
  const response = await fetch(url, { credentials: 'same-origin', ...options });
  const data = await response.json();
  if (!response.ok) throw new Error(data.erreur || 'Une erreur est survenue');
  return data;
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
}

function vehicleImage(vehicle) {
  return vehicle.image || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=80';
}

async function loadCategories() {
  categories = await api('/categories');
  const filter = $('#categoryFilter');
  const vehicleSelect = $('#vehicleForm [name="categorie_id"]');
  filter.innerHTML = '<option value="">Toutes les catégories</option>' + categories.map(c => `<option value="${c.id}">${esc(c.nom)}</option>`).join('');
  filter.value = '';
  vehicleSelect.innerHTML = categories.map(c => `<option value="${c.id}">${esc(c.nom)}</option>`).join('');
  renderCategories();
}

async function loadVehicles() {
  vehicleGrid.innerHTML = `
    <article class="vehicle-card skeleton-card" aria-label="Chargement du véhicule"><div class="skeleton skeleton-photo"></div><div class="vehicle-card-body"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-price"></div></div></article>
    <article class="vehicle-card skeleton-card" aria-label="Chargement du véhicule"><div class="skeleton skeleton-photo"></div><div class="vehicle-card-body"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-price"></div></div></article>
    <article class="vehicle-card skeleton-card" aria-label="Chargement du véhicule"><div class="skeleton skeleton-photo"></div><div class="vehicle-card-body"><div class="skeleton skeleton-title"></div><div class="skeleton skeleton-line"></div><div class="skeleton skeleton-price"></div></div></article>`;
  try {
    vehicles = await api('/vehicules');
    renderVehicles();
  } catch (error) {
    vehicleGrid.innerHTML = `
      <div class="empty-state"><strong>Impossible de charger la flotte</strong><p>${esc(error.message)}</p></div>`;
  }
}

function renderVehicles() {
  const query = $('#searchVehicles').value.trim().toLowerCase();
  const category = $('#categoryFilter').value;
  const filtered = vehicles.filter(v =>
    (!query || `${v.marque} ${v.modele}`.toLowerCase().includes(query)) &&
    (!category || String(v.categorie_id) === category));
  const available = vehicles.filter(v => v.statut === 'DISPONIBLE').length;
  $('#fleetStats').innerHTML = `
    <div class="stat"><strong>${vehicles.length}</strong><span>Véhicules</span></div>
    <div class="stat"><strong>${available}</strong><span>Disponibles maintenant</span></div>
    <div class="stat"><strong>${categories.length}</strong><span>Catégories</span></div>`;
  if (!filtered.length) {
    vehicleGrid.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16h16l-1.5-4.5A2.5 2.5 0 0 0 16.1 10H7.9a2.5 2.5 0 0 0-2.4 1.7L4 16Z"/><path d="M5.5 16v2M18.5 16v2M7 19h10"/></svg>
        <strong>Aucun véhicule trouvé</strong>
        <p>Modifiez votre recherche ou vos filtres.</p>
      </div>`;
    return;
  }
  vehicleGrid.innerHTML = filtered.map(v => `
    <article class="vehicle-card">
      <img class="vehicle-photo" src="${esc(vehicleImage(v))}" alt="${esc(v.marque)} ${esc(v.modele)}">
      <div class="vehicle-card-body">
        <div class="vehicle-card-top">
          <h3>${esc(v.marque)} ${esc(v.modele)}</h3>
          <span class="status ${esc(v.statut)}">${esc(v.statut === 'DISPONIBLE' ? 'Disponible' : v.statut === 'EN_MAINTENANCE' ? 'En maintenance' : 'Indisponible')}</span>
        </div>
        <div class="vehicle-meta">
          <span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M7 12h10M12 7v10"/></svg>${esc(v.transmission)}</span>
          <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h8v18H6zM14 8h2l3 3v6a2 2 0 0 1-2 2"/></svg>${esc(v.carburant)}</span>
          <span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3"/><path d="M5 19c.5-4 2.8-6 7-6s6.5 2 7 6"/></svg>${v.nbPlaces} places</span>
        </div>
        <div class="vehicle-bottom">
          <div class="price"><strong>${Number(v.prixParJour).toLocaleString('fr-FR')} <span>DH</span></strong><small>par jour</small></div>
          ${role === 'administrateur'
            ? `<button class="button ghost edit-vehicle" data-id="${v.id}" type="button">Modifier</button>`
            : `<button class="button primary book-vehicle" data-id="${v.id}" type="button" ${v.statut !== 'DISPONIBLE' ? 'disabled' : ''}>Réserver</button>`}
        </div>
      </div>
    </article>`).join('');
}

$('#searchVehicles').addEventListener('input', renderVehicles);
$('#categoryFilter').addEventListener('change', renderVehicles);

vehicleGrid.addEventListener('click', (event) => {
  const book = event.target.closest('.book-vehicle');
  const edit = event.target.closest('.edit-vehicle');
  if (book) openBooking(Number(book.dataset.id));
  if (edit) openVehicle(Number(edit.dataset.id));
});

function openBooking(id) {
  selectedVehicle = vehicles.find(v => v.id == id);
  if (!selectedVehicle) return;
  $('#bookingTitle').textContent = `${selectedVehicle.marque} ${selectedVehicle.modele}`;
  $('#bookingForm [name="vehicule_id"]').value = id;
  $('#bookingMessage').textContent = '';
  $('#bookingMessage').className = 'form-message';
  const today = new Date().toISOString().slice(0, 10);
  $('#dateDepart').value = today;
  $('#dateDepart').min = today;
  $('#dateRetour').min = today;
  $('#bookingTotal').textContent = 'Sélectionnez vos dates';
  $('#bookingDialog').showModal();
}

function updateBookingTotal() {
  const depart = $('#dateDepart').value;
  const retour = $('#dateRetour').value;
  if (!selectedVehicle || !depart || !retour) return;
  const days = (new Date(retour) - new Date(depart)) / 86400000;
  $('#bookingTotal').textContent = days > 0 ? `${days} jour(s) · ${(days * Number(selectedVehicle.prixParJour)).toFixed(0)} DH estimés` : 'La date de retour doit être après le départ';
  $('#dateRetour').min = depart;
}
$('#dateDepart').addEventListener('change', updateBookingTotal);
$('#dateRetour').addEventListener('change', updateBookingTotal);
$('#closeBooking').addEventListener('click', () => $('#bookingDialog').close());

$('#bookingForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('[type="submit"]');
  const body = Object.fromEntries(new FormData(form));
  body.vehicule_id = Number(body.vehicule_id);
  submit.disabled = true;
  submit.classList.add('loading');
  submit.setAttribute('aria-busy', 'true');
  $('#bookingMessage').textContent = '';
  $('#bookingMessage').className = 'form-message';
  try {
    const data = await api('/reservations', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
    $('#bookingDialog').close();
    toast(data.message);
  } catch (error) {
    $('#bookingMessage').classList.add('error');
    $('#bookingMessage').textContent = error.message;
  } finally {
    submit.disabled = false;
    submit.classList.remove('loading');
    submit.removeAttribute('aria-busy');
  }
});

for (const dialog of [$('#bookingDialog'), $('#vehicleDialog')]) {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
}

async function loadReservations() {
  const endpoint = role === 'administrateur' ? '/reservations' : '/mes-reservations';
  const rows = await api(endpoint);
  const admin = role === 'administrateur';
  $('#reservationsTitle').textContent = admin ? 'Toutes les réservations' : 'Mes réservations';
  $('#reservationsHead').innerHTML = admin
    ? '<tr><th>Client</th><th>Véhicule</th><th>Dates</th><th>Total</th><th>Statut</th><th>Action</th></tr>'
    : '<tr><th>Véhicule</th><th>Dates</th><th>Total</th><th>Statut</th><th></th></tr>';
  if (!rows.length) {
    $('#reservationsBody').innerHTML = `<tr><td colspan="${admin ? 6 : 5}"><div class="table-empty"><strong>Aucune réservation</strong><p>Les réservations apparaîtront ici.</p></div></td></tr>`;
    return;
  }
  const formatStatus = (status) => ({
    EN_ATTENTE: 'En attente',
    ACCEPTEE: 'Acceptée',
    REFUSEE: 'Refusée',
    ANNULEE: 'Annulée'
  })[status] || status;
  const formatDate = (value) => {
    if (!value) return '';
    const [year, month, day] = String(value).slice(0, 10).split('-');
    return year && month && day ? `${day}/${month}/${year}` : esc(value);
  };
  $('#reservationsBody').innerHTML = rows.map(r => admin ? `
    <tr>
      <td data-label="Client">${esc(r.nomClient)}<br><small>${esc(r.email)}</small></td>
      <td data-label="Véhicule">${esc(r.marque)} ${esc(r.modele)}</td>
      <td data-label="Dates"><span>${formatDate(r.dateDepart)}</span><span class="date-separator"> — </span><span>${formatDate(r.dateRetour)}</span></td>
      <td data-label="Total"><strong>${Number(r.prixTotal).toLocaleString('fr-FR')} DH</strong></td>
      <td data-label="Statut"><span class="badge ${esc(r.statut)}">${esc(formatStatus(r.statut))}</span></td>
      <td data-label="Action">${r.statut === 'EN_ATTENTE' ? `<button class="button ghost reservation-action" data-id="${r.id}" data-status="ACCEPTEE" type="button">Accepter</button> <button class="button ghost reservation-action danger-action" data-id="${r.id}" data-status="REFUSEE" type="button">Refuser</button>` : '<span class="table-muted">—</span>'}</td>
    </tr>`
    : `
    <tr>
      <td data-label="Véhicule">${esc(r.marque)} ${esc(r.modele)}</td>
      <td data-label="Dates"><span>${formatDate(r.dateDepart)}</span><span class="date-separator"> — </span><span>${formatDate(r.dateRetour)}</span></td>
      <td data-label="Total"><strong>${Number(r.prixTotal).toLocaleString('fr-FR')} DH</strong></td>
      <td data-label="Statut"><span class="badge ${esc(r.statut)}">${esc(formatStatus(r.statut))}</span></td>
      <td data-label="Action">${r.statut === 'EN_ATTENTE' ? `<button class="button ghost cancel-reservation" data-id="${r.id}" type="button">Annuler</button>` : '<span class="table-muted">—</span>'}</td>
    </tr>`).join('');
}

$('#reservationsBody').addEventListener('click', async (event) => {
  const action = event.target.closest('.reservation-action');
  const cancel = event.target.closest('.cancel-reservation');
  try {
    if (action) await api(`/reservation/statut?id=${action.dataset.id}`, {method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({statut:action.dataset.status})});
    if (cancel) await api(`/reservation/annuler?id=${cancel.dataset.id}`, {method:'PUT',headers:{'Content-Type':'application/json'},body:'{}'});
    toast('Réservation mise à jour');
    loadReservations();
  } catch (error) { toast(error.message); }
});

async function loadClients(query = '') {
  const rows = await api(query ? `/rechercher-clients?q=${encodeURIComponent(query)}` : '/clients');
  if (!rows.length) {
    $('#clientsBody').innerHTML = '<tr><td colspan="3"><div class="table-empty"><strong>Aucun client trouvé</strong><p>Modifiez votre recherche.</p></div></td></tr>';
    return;
  }
  $('#clientsBody').innerHTML = rows.map(c => `<tr><td data-label="Nom">${esc(c.nom)}</td><td data-label="E-mail">${esc(c.email)}</td><td data-label="Téléphone">${esc(c.telephone)}</td></tr>`).join('');
}
$('#searchClients').addEventListener('input', (event) => loadClients(event.target.value).catch(e => toast(e.message)));

function renderCategories() {
  if (!categories.length) {
    $('#categoryGrid').innerHTML = '<div class="empty-state"><strong>Aucune catégorie</strong><p>Ajoutez une première catégorie.</p></div>';
    return;
  }
  $('#categoryGrid').innerHTML = categories.map(c => `
    <div class="category-card">
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/></svg>
      <span>${esc(c.nom)}</span>
    </div>`).join('');
}
$('#categoryForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const nom = new FormData(form).get('nom');
  try {
    await api('/categories', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({nom})});
    form.reset();
    await loadCategories();
    toast('Catégorie ajoutée');
  } catch (error) { toast(error.message); }
});

function openVehicle(id) {
  const vehicle = id ? vehicles.find(v => v.id == id) : null;
  const form = $('#vehicleForm');
  form.reset();
  $('#vehicleMessage').textContent = '';
  $('#vehicleMessage').className = 'form-message';
  form.dataset.mode = vehicle ? 'edit' : 'add';
  form.dataset.id = vehicle?.id || '';
  $('#vehicleDialogTitle').textContent = vehicle ? 'Modifier le véhicule' : 'Ajouter un véhicule';
  if (vehicle) {
    ['marque','modele','prixParJour','nbPlaces','carburant','transmission','image','statut'].forEach(name => form.elements[name].value = vehicle[name] ?? '');
    form.elements.categorie_id.value = vehicle.categorie_id;
  }
  $('#vehicleDialog').showModal();
}
$('#addVehicleButton').addEventListener('click', () => openVehicle());
$('#closeVehicle').addEventListener('click', () => $('#vehicleDialog').close());
$('#vehicleForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('[type="submit"]');
  const body = Object.fromEntries(new FormData(form));
  delete body.id;
  body.nbPlaces = Number(body.nbPlaces);
  body.categorie_id = Number(body.categorie_id);
  const method = form.dataset.mode === 'edit' ? 'PUT' : 'POST';
  const url = form.dataset.mode === 'edit' ? `/vehicules?id=${form.dataset.id}` : '/vehicules';
  submit.disabled = true;
  submit.classList.add('loading');
  submit.setAttribute('aria-busy', 'true');
  $('#vehicleMessage').textContent = '';
  $('#vehicleMessage').className = 'form-message';
  try {
    await api(url, {method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    $('#vehicleDialog').close();
    await loadVehicles();
    toast(form.dataset.mode === 'edit' ? 'Véhicule modifié' : 'Véhicule ajouté');
  } catch (error) {
    $('#vehicleMessage').classList.add('error');
    $('#vehicleMessage').textContent = error.message;
  } finally {
    submit.disabled = false;
    submit.classList.remove('loading');
    submit.removeAttribute('aria-busy');
  }
});

const viewNames = {fleet:'Véhicules disponibles',reservations:'Réservations',clients:'Clients',categories:'Catégories'};
document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', async () => {
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  button.classList.add('active');
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  $(`#${button.dataset.view}View`).classList.add('active');
  $('#pageTitle').textContent = viewNames[button.dataset.view];
  setDrawer(false);
  try {
    if (button.dataset.view === 'reservations') await loadReservations();
    if (button.dataset.view === 'clients') await loadClients();
  } catch (error) { toast(error.message); }
}));

const sidebar = $('#sidebar');
const menuButton = $('#menuButton');
const drawerOverlay = $('#drawerOverlay');

function setDrawer(open) {
  sidebar.classList.toggle('open', open);
  drawerOverlay.classList.toggle('show', open);
  menuButton.setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('drawer-open', open);
}

menuButton.addEventListener('click', () => setDrawer(!sidebar.classList.contains('open')));
drawerOverlay.addEventListener('click', () => setDrawer(false));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && sidebar.classList.contains('open')) setDrawer(false);
});
$('#logoutButton').addEventListener('click', async () => {
  try { await api('/deconnexion', {method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}); } catch (_) {}
  sessionStorage.clear();
  window.location.href = '/connexion.html';
});

Promise.all([loadCategories(), loadVehicles()]).catch(error => toast(error.message));