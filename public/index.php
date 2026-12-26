<?php
// Point d'entrée : php -S localhost:8000 -t public public/index.php

$chemin = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Fichiers statiques (html, js, css, images) : servis directement
if ($chemin !== '/' && $chemin !== '/index.php' && is_file(__DIR__ . $chemin)) {
    return false;
}

if ($chemin === '/') {
    header('Location: /connexion.html');
    exit;
}

require_once __DIR__ . '/../src/db.php';
require_once __DIR__ . '/../src/helpers.php';
require_once __DIR__ . '/../src/auth.php';
require_once __DIR__ . '/../src/vehicules.php';
require_once __DIR__ . '/../src/reservations.php';
require_once __DIR__ . '/../src/categories.php';
require_once __DIR__ . '/../src/clients.php';

session_start([
    'cookie_httponly' => true,
    'cookie_samesite' => 'Lax',
    'cookie_secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'use_strict_mode' => true,
    'use_only_cookies' => true
]);

$routes = [

    'POST /inscription' => 'inscription',
    'POST /connexion' => 'connexion',
    'POST /deconnexion' => 'deconnexion',

    'GET /vehicules' => 'afficherVehicules',
    'GET /vehicule' => 'afficherVehicule',
    'POST /vehicules' => 'ajouterVehicule',
    'PUT /vehicules' => 'modifierVehicule',
    'DELETE /vehicules' => 'supprimerVehicule',
    'GET /rechercher-vehicules' => 'rechercherVehicules',

    'POST /reservations' => 'ajouterReservation',
    'GET /mes-reservations' => 'mesReservations',
    'GET /reservations' => 'toutesReservations',
    'PUT /reservation/statut' => 'changerStatutReservation',
    'PUT /reservation/annuler' => 'annulerReservation',

    'GET /categories' => 'afficherCategories',
    'POST /categories' => 'ajouterCategorie',
    'PUT /categories' => 'modifierCategorie',
    'DELETE /categories' => 'supprimerCategorie',

    'GET /clients' => 'afficherClients',
    'GET /client' => 'afficherClient',
    'GET /rechercher-clients' => 'rechercherClients',
    'PUT /client' => 'modifierClient',

];

$action = $routes[$_SERVER['REQUEST_METHOD'] . ' ' . $chemin] ?? null;

if ($action === null) {
    repondre(['erreur' => 'Route introuvable'], 404);
}

try {
    $action();
} catch (Throwable $e) {
    error_log((string) $e);   // détail visible dans le terminal
    repondre(['erreur' => 'Erreur serveur'], 500);
}
