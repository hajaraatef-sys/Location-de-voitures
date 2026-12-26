<?php

function afficherCategories(): never
{
    $req = db()->query(
        "SELECT * FROM categorie ORDER BY nom"
    );

    repondre($req->fetchAll());
}

function ajouterCategorie(): never
{
    exigerRole('administrateur');

    $d = corpsJson();
    $nom = champ($d, 'nom');

    if ($nom === '' || strlen($nom) > 50) {
        repondre(['erreur' => 'Nom de catégorie invalide'], 422);
    }

    try {
        $req = db()->prepare(
            "INSERT INTO categorie (nom) VALUES (?)"
        );

        $req->execute([$nom]);

    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? null) === 1062) {
            repondre(['erreur' => 'Cette catégorie existe déjà'], 409);
        }

        throw $e;
    }

    repondre([
        'message' => 'Catégorie ajoutée',
        'id' => (int) db()->lastInsertId()
    ], 201);
}


function modifierCategorie(): never
{
    exigerRole('administrateur');

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
    $d = corpsJson();
    $nom = champ($d, 'nom');

    if (!$id || $nom === '' || strlen($nom) > 50) {
        repondre(['erreur' => 'Données invalides'], 422);
    }

    try {
        $req = db()->prepare(
            "UPDATE categorie SET nom = ? WHERE id = ?"
        );

        $req->execute([$nom, $id]);

    } catch (PDOException $e) {
        if (($e->errorInfo[1] ?? null) === 1062) {
            repondre(['erreur' => 'Cette catégorie existe déjà'], 409);
        }

        throw $e;
    }

    if ($req->rowCount() === 0) {
        $check = db()->prepare(
            "SELECT id FROM categorie WHERE id = ?"
        );
        $check->execute([$id]);

        if (!$check->fetch()) {
            repondre(['erreur' => 'Catégorie introuvable'], 404);
        }
    }

    repondre(['message' => 'Catégorie modifiée']);
}


function supprimerCategorie(): never
{
    exigerRole('administrateur');

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        repondre(['erreur' => 'ID invalide'], 422);
    }

    try {
        $req = db()->prepare(
            "DELETE FROM categorie WHERE id = ?"
        );

        $req->execute([$id]);

    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            repondre([
                'erreur' => 'Impossible de supprimer cette catégorie : des véhicules y sont associés.'
            ], 409);
        }

        throw $e;
    }

    if ($req->rowCount() === 0) {
        repondre(['erreur' => 'Catégorie introuvable'], 404);
    }

    repondre(['message' => 'Catégorie supprimée']);
}