<?php

function afficherClients(): never
{
    exigerRole('administrateur');

    $req = db()->query(
        "SELECT
            u.id,
            u.nom,
            u.email,
            c.telephone
         FROM utilisateur u
         INNER JOIN client c ON u.id = c.id
         ORDER BY u.nom"
    );

    repondre($req->fetchAll());
}


function afficherClient(): never
{
    exigerRole('administrateur');

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        repondre(['erreur' => 'ID invalide'], 422);
    }

    $req = db()->prepare(
        "SELECT
            u.id,
            u.nom,
            u.email,
            c.telephone
         FROM utilisateur u
         INNER JOIN client c ON u.id = c.id
         WHERE c.id = ?"
    );

    $req->execute([$id]);

    $client = $req->fetch();

    if (!$client) {
        repondre(['erreur' => 'Client introuvable'], 404);
    }

    repondre($client);
}

function modifierClient(): never
{
    exigerRole('administrateur');

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);
    $d = corpsJson();

    $nom = champ($d, 'nom');
    $email = champ($d, 'email');
    $telephone = champ($d, 'telephone');

    if (
        !$id ||
        $nom === '' ||
        strlen($nom) > 100 ||
        !filter_var($email, FILTER_VALIDATE_EMAIL) ||
        strlen($email) > 150 ||
        !preg_match('/^\+?[0-9 ]{9,20}$/', $telephone) ||
        strlen($telephone) > 20
    ) {
        repondre(['erreur' => 'Données invalides'], 422);
    }

    $pdo = db();

    $req = $pdo->prepare("SELECT id FROM client WHERE id = ?");
    $req->execute([$id]);

    if (!$req->fetch()) {
        repondre(['erreur' => 'Client introuvable'], 404);
    }

    try {
        $pdo->beginTransaction();

        $req = $pdo->prepare(
            "UPDATE utilisateur SET nom = ?, email = ? WHERE id = ?"
        );

        $req->execute([$nom, $email, $id]);

        $req = $pdo->prepare(
            "UPDATE client SET telephone = ? WHERE id = ?"
        );

        $req->execute([$telephone, $id]);

        $pdo->commit();

    } catch (PDOException $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        if (($e->errorInfo[1] ?? null) === 1062) {
            repondre(['erreur' => 'Email déjà utilisé'], 409);
        }

        throw $e;
    }

    repondre(['message' => 'Client modifié avec succès']);
}


function rechercherClients(): never
{
    exigerRole('administrateur');

    $recherche = is_string($_GET['q'] ?? null) ? trim($_GET['q']) : '';

    $req = db()->prepare(
        "SELECT
            u.id,
            u.nom,
            u.email,
            c.telephone
         FROM utilisateur u
         INNER JOIN client c ON u.id = c.id
         WHERE u.nom LIKE ?
            OR u.email LIKE ?
            OR c.telephone LIKE ?
         ORDER BY u.nom"
    );

    $mot = '%' . $recherche . '%';

    $req->execute([$mot, $mot, $mot]);

    repondre($req->fetchAll());
}