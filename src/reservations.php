<?php

function ajouterReservation(): never
{
    $clientId = exigerRole('client');
    $d = corpsJson();

    $vehiculeId = filter_var(
        $d['vehicule_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    $dateDepart = champ($d, 'dateDepart');
    $dateRetour = champ($d, 'dateRetour');

    $depart = DateTime::createFromFormat('!Y-m-d', $dateDepart);
    $retour = DateTime::createFromFormat('!Y-m-d', $dateRetour);

    if (
        !$vehiculeId ||
        !$depart ||
        !$retour ||
        $depart->format('Y-m-d') !== $dateDepart ||
        $retour->format('Y-m-d') !== $dateRetour ||
        $depart < new DateTime('today') ||
        $retour <= $depart
    ) {
        repondre(['erreur' => 'Dates ou véhicule invalides'], 422);
    }

    $pdo = db();

    try {
        $pdo->beginTransaction();

        $req = $pdo->prepare(
            "SELECT id, prixParJour, statut
             FROM vehicule
             WHERE id = ?
             FOR UPDATE"
        );

        $req->execute([$vehiculeId]);
        $vehicule = $req->fetch();

        if (!$vehicule || $vehicule['statut'] !== 'DISPONIBLE') {
            $pdo->rollBack();
            repondre(['erreur' => 'Véhicule indisponible'], 409);
        }

        $req = $pdo->prepare(
            "SELECT COUNT(*)
             FROM reservation
             WHERE vehicule_id = ?
             AND statut = 'ACCEPTEE'
             AND dateDepart < ?
             AND dateRetour > ?"
        );

        $req->execute([
            $vehiculeId,
            $dateRetour,
            $dateDepart
        ]);

        if ($req->fetchColumn() > 0) {
            $pdo->rollBack();

            repondre([
                'erreur' => 'Véhicule déjà réservé pour ces dates'
            ], 409);
        }

        $jours = $depart->diff($retour)->days;

        $prixTotal = $jours * (float) $vehicule['prixParJour'];

        $req = $pdo->prepare(
            "INSERT INTO reservation
            (dateDepart, dateRetour, prixTotal, client_id, vehicule_id)
            VALUES (?, ?, ?, ?, ?)"
        );

        $req->execute([
            $dateDepart,
            $dateRetour,
            $prixTotal,
            $clientId,
            $vehiculeId
        ]);

        $id = $pdo->lastInsertId();

        $pdo->commit();

        repondre([
            'message' => 'Réservation créée avec succès',
            'id' => (int) $id,
            'prixTotal' => $prixTotal,
            'statut' => 'EN_ATTENTE'
        ], 201);

    } catch (Throwable $e) {

        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        throw $e;
    }
}


function mesReservations(): never
{
    $clientId = exigerRole('client');

    $req = db()->prepare(
        "SELECT r.*, v.marque, v.modele, v.image
         FROM reservation r
         JOIN vehicule v ON r.vehicule_id = v.id
         WHERE r.client_id = ?
         ORDER BY r.dateCreation DESC"
    );

    $req->execute([$clientId]);

    repondre($req->fetchAll());
}

function toutesReservations(): never
{
    exigerRole('administrateur');

    $req = db()->query(
        "SELECT r.*,
                u.nom AS nomClient,
                u.email,
                c.telephone,
                v.marque,
                v.modele
         FROM reservation r
         JOIN client c ON r.client_id = c.id
         JOIN utilisateur u ON c.id = u.id
         JOIN vehicule v ON r.vehicule_id = v.id
         ORDER BY r.dateCreation DESC"
    );

    repondre($req->fetchAll());
}


function changerStatutReservation(): never
{
    exigerRole('administrateur');

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        repondre(['erreur' => 'ID invalide'], 422);
    }

    $d = corpsJson();
    $statut = champ($d, 'statut');

    if (!in_array($statut, ['ACCEPTEE', 'REFUSEE'], true)) {
        repondre(['erreur' => 'Statut invalide'], 422);
    }

    $pdo = db();

    try {
        $pdo->beginTransaction();

        $req = $pdo->prepare(
            "SELECT * FROM reservation WHERE id = ?"
        );

        $req->execute([$id]);

        $reservation = $req->fetch();

        if (!$reservation) {
            $pdo->rollBack();

            repondre(['erreur' => 'Réservation introuvable'], 404);
        }

        $req = $pdo->prepare(
            "SELECT id, statut
             FROM vehicule
             WHERE id = ?
             FOR UPDATE"
        );

        $req->execute([$reservation['vehicule_id']]);

        $vehicule = $req->fetch();

        if (!$vehicule) {
            $pdo->rollBack();

            repondre(['erreur' => 'Véhicule introuvable'], 404);
        }

        $req = $pdo->prepare(
            "SELECT * FROM reservation WHERE id = ? FOR UPDATE"
        );

        $req->execute([$id]);

        $reservation = $req->fetch();

        if ($reservation['statut'] !== 'EN_ATTENTE') {
            $pdo->rollBack();

            repondre([
                'erreur' => 'Cette réservation a déjà été traitée'
            ], 409);
        }

        if ($statut === 'ACCEPTEE') {

            if ($vehicule['statut'] !== 'DISPONIBLE') {
                $pdo->rollBack();

                repondre([
                    'erreur' => 'Ce véhicule est indisponible'
                ], 409);
            }

            $req = $pdo->prepare(
                "SELECT COUNT(*)
                 FROM reservation
                 WHERE vehicule_id = ?
                 AND id <> ?
                 AND statut = 'ACCEPTEE'
                 AND dateDepart < ?
                 AND dateRetour > ?
                 FOR UPDATE"
            );

            $req->execute([
                $reservation['vehicule_id'],
                $id,
                $reservation['dateRetour'],
                $reservation['dateDepart']
            ]);

            if ($req->fetchColumn() > 0) {
                $pdo->rollBack();

                repondre([
                    'erreur' => 'Conflit : ce véhicule possède déjà une réservation acceptée pour ces dates'
                ], 409);
            }
        }

        $req = $pdo->prepare(
            "UPDATE reservation
             SET statut = ?
             WHERE id = ?"
        );

        $req->execute([$statut, $id]);

        $pdo->commit();

        repondre([
            'message' => $statut === 'ACCEPTEE'
                ? 'Réservation acceptée avec succès'
                : 'Réservation refusée avec succès',

            'statut' => $statut
        ]);

    } catch (Throwable $e) {

        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        throw $e;
    }
}

function annulerReservation(): never
{
    $clientId = exigerRole('client');

    $id = filter_input(INPUT_GET, 'id', FILTER_VALIDATE_INT);

    if (!$id) {
        repondre(['erreur' => 'ID invalide'], 422);
    }

    $req = db()->prepare(
        "UPDATE reservation
         SET statut = 'ANNULEE'
         WHERE id = ?
         AND client_id = ?
         AND statut = 'EN_ATTENTE'"
    );

    $req->execute([$id, $clientId]);

    if ($req->rowCount() === 0) {
        repondre([
            'erreur' => 'Réservation introuvable ou impossible à annuler'
        ], 409);
    }

    repondre([
        'message' => 'Réservation annulée avec succès'
    ]);
}