<?php

function categorieExiste(int $id): bool
{
    $req = db()->prepare(
        "SELECT id FROM categorie WHERE id = ?"
    );

    $req->execute([$id]);

    return (bool) $req->fetch();
}

function afficherVehicules(): never
{
    $req = db()->query(
        "SELECT v.*, c.nom AS categorie
         FROM vehicule v
         JOIN categorie c ON v.categorie_id = c.id
         ORDER BY v.id DESC"
    );

    repondre($req->fetchAll());
}

function afficherVehicule(): never
{
    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        repondre(['erreur' => 'ID invalide'], 422);
    }

    $req = db()->prepare(
        "SELECT v.*, c.nom AS categorie
         FROM vehicule v
         JOIN categorie c ON v.categorie_id = c.id
         WHERE v.id = ?"
    );

    $req->execute([$id]);
    $vehicule = $req->fetch();

    if (!$vehicule) {
        repondre(['erreur' => 'Véhicule introuvable'], 404);
    }

    repondre($vehicule);
}

function ajouterVehicule(): never
{
    exigerRole('administrateur');

    $d = corpsJson();

    $marque = champ($d, 'marque');
    $modele = champ($d, 'modele');
    $prix = $d['prixParJour'] ?? 0;
    $carburant = champ($d, 'carburant');
    $transmission = champ($d, 'transmission');
    $places = filter_var($d['nbPlaces'] ?? null, FILTER_VALIDATE_INT);
    $image = champ($d, 'image');
    $categorie = filter_var($d['categorie_id'] ?? null, FILTER_VALIDATE_INT);

    if (
        $marque === '' || strlen($marque) > 50 ||
        $modele === '' || strlen($modele) > 50 ||
        $carburant === '' || strlen($carburant) > 30 ||
        $transmission === '' || strlen($transmission) > 30 ||
        !is_numeric($prix) || $prix <= 0 ||
        !$places || $places <= 0 ||
        !$categorie || $categorie <= 0 ||
        strlen($image) > 255
    ) {
        repondre(['erreur' => 'Données invalides'], 422);
    }

    if (!categorieExiste($categorie)) {
        repondre(['erreur' => 'Catégorie introuvable'], 404);
    }

    $req = db()->prepare(
        "INSERT INTO vehicule
        (marque, modele, prixParJour, carburant,
         transmission, nbPlaces, image, categorie_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );

    $req->execute([
        $marque,
        $modele,
        $prix,
        $carburant,
        $transmission,
        $places,
        $image !== '' ? $image : null,
        $categorie
    ]);

    repondre([
        'message' => 'Véhicule ajouté avec succès',
        'id' => (int) db()->lastInsertId()
    ], 201);
}

function modifierVehicule(): never
{
    exigerRole('administrateur');

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        repondre(['erreur' => 'ID invalide'], 422);
    }

    $d = corpsJson();

    $marque = champ($d, 'marque');
    $modele = champ($d, 'modele');
    $prix = $d['prixParJour'] ?? 0;
    $carburant = champ($d, 'carburant');
    $transmission = champ($d, 'transmission');
    $places = filter_var($d['nbPlaces'] ?? null, FILTER_VALIDATE_INT);
    $image = champ($d, 'image');
    $categorie = filter_var($d['categorie_id'] ?? null, FILTER_VALIDATE_INT);
    $statut = champ($d, 'statut');

    $statuts = ['DISPONIBLE', 'EN_MAINTENANCE', 'INDISPONIBLE'];

    if (
        $marque === '' || strlen($marque) > 50 ||
        $modele === '' || strlen($modele) > 50 ||
        $carburant === '' || strlen($carburant) > 30 ||
        $transmission === '' || strlen($transmission) > 30 ||
        !is_numeric($prix) || $prix <= 0 ||
        !$places || $places <= 0 ||
        !$categorie || $categorie <= 0 ||
        strlen($image) > 255 ||
        !in_array($statut, $statuts, true)
    ) {
        repondre(['erreur' => 'Données invalides'], 422);
    }

    if (!categorieExiste($categorie)) {
        repondre(['erreur' => 'Catégorie introuvable'], 404);
    }

    $req = db()->prepare(
        "UPDATE vehicule SET
        marque = ?,
        modele = ?,
        prixParJour = ?,
        carburant = ?,
        transmission = ?,
        nbPlaces = ?,
        image = ?,
        categorie_id = ?,
        statut = ?
        WHERE id = ?"
    );

    $req->execute([
        $marque,
        $modele,
        $prix,
        $carburant,
        $transmission,
        $places,
        $image !== '' ? $image : null,
        $categorie,
        $statut,
        $id
    ]);

    if ($req->rowCount() === 0) {
        $check = db()->prepare("SELECT id FROM vehicule WHERE id = ?");
        $check->execute([$id]);

        if (!$check->fetch()) {
            repondre(['erreur' => 'Véhicule introuvable'], 404);
        }
    }

    repondre(['message' => 'Véhicule modifié avec succès']);
}

function supprimerVehicule(): never
{
    exigerRole('administrateur');

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        repondre(['erreur' => 'ID invalide'], 422);
    }

    $req = db()->prepare(
        "DELETE FROM vehicule WHERE id = ?"
    );

    try {
        $req->execute([$id]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            repondre([
                'erreur' => 'Impossible de supprimer ce véhicule : il possède des réservations.'
            ], 409);
        }

        throw $e;
    }

    if ($req->rowCount() === 0) {
        repondre(['erreur' => 'Véhicule introuvable'], 404);
    }

    repondre(['message' => 'Véhicule supprimé avec succès']);
}

function rechercherVehicules(): never
{
    $marque = is_string($_GET['marque'] ?? null) ? trim($_GET['marque']) : '';
    $categorie = filter_var(
        $_GET['categorie_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    $sql = "SELECT v.*, c.nom AS categorie
            FROM vehicule v
            JOIN categorie c ON v.categorie_id = c.id
            WHERE v.statut = 'DISPONIBLE'";

    $params = [];

    if ($marque !== '') {
        $sql .= " AND v.marque LIKE ?";
        $params[] = '%' . $marque . '%';
    }

    if ($categorie) {
        $sql .= " AND v.categorie_id = ?";
        $params[] = $categorie;
    }

    $sql .= " ORDER BY v.prixParJour ASC";

    $req = db()->prepare($sql);
    $req->execute($params);

    repondre($req->fetchAll());
}