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
  vehicleGrid.innerHTML = '<div class="loader">Chargement de la flotte…</div>';
  vehicles = await api('/vehicules');
  renderVehicles();
}

function renderVehicles() {
  const query = $('#searchVehicles').value.trim().toLowerCase();
  const category = $('#categoryFilter').value;
  const filtered = vehicles.filter(v =>
    (!query || `${v.marque} ${v.modele}`.toLowerCase().includes(query)) &&
    (!category || String(v.categorie_id) === category));
  const available = vehicles.filter(v => v.statut === 'DISPONIBLE').length;
  $('#fleetStats').innerHTML = `
    <div class="stat"><strong>${vehicles.length}</strong><span>Véhicules au total</span></div>
    <div class="stat"><strong>${available}</strong><span>Disponibles maintenant</span></div>
    <div class="stat"><strong>${categories.length}</strong><span>Catégories</span></div>`;
  if (!filtered.length) {
    vehicleGrid.innerHTML = '<div class="loader">Aucun véhicule ne correspond à votre recherche.</div>';
    return;
  }
  vehicleGrid.innerHTML = filtered.map(v => `
    <article class="vehicle-card">
      <img class="vehicle-photo" src="${esc(vehicleImage(v))}" alt="${esc(v.marque)} ${esc(v.modele)}">
      <div class="vehicle-card-body">
        <div class="vehicle-card-top"><h3>${esc(v.marque)} ${esc(v.modele)}</h3><span class="status ${v.statut}">${v.statut === 'DISPONIBLE' ? 'Disponible' : v.statut}</span></div>
        <div class="vehicle-meta"><span>${esc(v.transmission)}</span><span>${esc(v.carburant)}</span><span>${v.nbPlaces} places</span></div>
        <div class="vehicle-bottom">
          <div class="price"><strong>${Number(v.prixParJour).toFixed(0)} DH</strong><span> / jour</span></div>
          ${role === 'administrateur'
            ? `<div><button class="button ghost edit-vehicle" data-id="${v.id}">Modifier</button></div>`
            : `<button class="button primary book-vehicle" data-id="${v.id}" ${v.statut !== 'DISPONIBLE' ? 'disabled' : ''}>Réserver</button>`}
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
  const body = Object.fromEntries(new FormData(form));
  body.vehicule_id = Number(body.vehicule_id);
  try {
    const data = await api('/reservations', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
    $('#bookingDialog').close();
    toast(data.message);
  } catch (error) {
    $('#bookingMessage').classList.add('error');
    $('#bookingMessage').textContent = error.message;
  }
});

async function loadReservations() {
  const endpoint = role === 'administrateur' ? '/reservations' : '/mes-reservations';
  const rows = await api(endpoint);
  const admin = role === 'administrateur';
  $('#reservationsTitle').textContent = admin ? 'Toutes les réservations' : 'Mes réservations';
  $('#reservationsHead').innerHTML = admin
    ? '<tr><th>Client</th><th>Véhicule</th><th>Dates</th><th>Total</th><th>Statut</th><th>Action</th></tr>'
    : '<tr><th>Véhicule</th><th>Dates</th><th>Total</th><th>Statut</th><th></th></tr>';
  $('#reservationsBody').innerHTML = rows.map(r => admin ? `
    <tr><td>${esc(r.nomClient)}<br><small>${esc(r.email)}</small></td><td>${esc(r.marque)} ${esc(r.modele)}</td><td>${r.dateDepart}<br>${r.dateRetour}</td><td>${Number(r.prixTotal).toFixed(0)} DH</td><td><span class="badge ${r.statut}">${r.statut}</span></td>
    <td>${r.statut === 'EN_ATTENTE' ? `<button class="button ghost reservation-action" data-id="${r.id}" data-status="ACCEPTEE">Accepter</button> <button class="button ghost reservation-action" data-id="${r.id}" data-status="REFUSEE">Refuser</button>` : ''}</td></tr>`
    : `<tr><td>${esc(r.marque)} ${esc(r.modele)}</td><td>${r.dateDepart}<br>${r.dateRetour}</td><td>${Number(r.prixTotal).toFixed(0)} DH</td><td><span class="badge ${r.statut}">${r.statut}</span></td><td>${r.statut === 'EN_ATTENTE' ? `<button class="button ghost cancel-reservation" data-id="${r.id}">Annuler</button>` : ''}</td></tr>`).join('');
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
  $('#clientsBody').innerHTML = rows.map(c => `<tr><td>${esc(c.nom)}</td><td>${esc(c.email)}</td><td>${esc(c.telephone)}</td></tr>`).join('');
}
$('#searchClients').addEventListener('input', (event) => loadClients(event.target.value).catch(e => toast(e.message)));

function renderCategories() {
  $('#categoryGrid').innerHTML = categories.map(c => `<div class="category-card">${esc(c.nom)}<small> #${c.id}</small></div>`).join('');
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
  const body = Object.fromEntries(new FormData(form));
  delete body.id;
  body.nbPlaces = Number(body.nbPlaces);
  body.categorie_id = Number(body.categorie_id);
  const method = form.dataset.mode === 'edit' ? 'PUT' : 'POST';
  const url = form.dataset.mode === 'edit' ? `/vehicules?id=${form.dataset.id}` : '/vehicules';
  try {
    await api(url, {method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    $('#vehicleDialog').close();
    await loadVehicles();
    toast(form.dataset.mode === 'edit' ? 'Véhicule modifié' : 'Véhicule ajouté');
  } catch (error) {
    $('#vehicleMessage').textContent = error.message;
  }
});

const viewNames = {fleet:['Notre flotte','Véhicules disponibles'],reservations:['Suivi','Réservations'],clients:['Administration','Clients'],categories:['Administration','Catégories']};
document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', async () => {
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  button.classList.add('active');
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  $(`#${button.dataset.view}View`).classList.add('active');
  $('#pageEyebrow').textContent = viewNames[button.dataset.view][0];
  $('#pageTitle').textContent = viewNames[button.dataset.view][1];
  $('.sidebar').classList.remove('open');
  try {
    if (button.dataset.view === 'reservations') await loadReservations();
    if (button.dataset.view === 'clients') await loadClients();
  } catch (error) { toast(error.message); }
}));

$('#menuButton').addEventListener('click', () => $('.sidebar').classList.toggle('open'));
$('#logoutButton').addEventListener('click', async () => {
  try { await api('/deconnexion', {method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}); } catch (_) {}
  sessionStorage.clear();
  window.location.href = '/connexion.html';
});

Promise.all([loadCategories(), loadVehicles()]).catch(error => toast(error.message));