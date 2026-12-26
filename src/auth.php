<?php

function inscription(): never
{
    $d = corpsJson();
    $nom   = champ($d, 'nom');
    $email = champ($d, 'email');
    $tel   = champ($d, 'telephone');
    $mdp   = is_string($d['motDePasse'] ?? null) ? $d['motDePasse'] : '';

    if ($nom === '' || strlen($nom) > 100) {
        repondre(['erreur' => 'Nom invalide'], 422);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
        repondre(['erreur' => 'Email invalide'], 422);
    }
    if (!preg_match('/^\+?[0-9 ]{9,20}$/', $tel) || strlen($tel) > 20) {
        repondre(['erreur' => 'Téléphone invalide'], 422);
    }
    if (strlen($mdp) < 8 || strlen($mdp) > 72) {
        repondre(['erreur' => 'Mot de passe : 8 à 72 caractères'], 422);
    }

    $pdo = db();
    try {
        $pdo->beginTransaction();
        $pdo->prepare('INSERT INTO utilisateur (nom, email, motDePasse) VALUES (?, ?, ?)')
            ->execute([$nom, $email, password_hash($mdp, PASSWORD_DEFAULT)]);
        $pdo->prepare('INSERT INTO client (id, telephone) VALUES (?, ?)')
            ->execute([$pdo->lastInsertId(), $tel]);
        $pdo->commit();
    }  catch (Throwable $e) {

    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    if (
        $e instanceof PDOException &&
        ($e->errorInfo[1] ?? null) === 1062
    ) {
        repondre([
            'erreur' => 'Cet email est déjà utilisé'
        ], 409);
    }

    throw $e;
}

    repondre(['message' => 'Compte créé'], 201);
}

function connexion(): never
{
    $d = corpsJson();
    $email = champ($d, 'email');
    $mdp = is_string($d['motDePasse'] ?? null)
    ? $d['motDePasse']
    : '';

    if (
        !filter_var($email, FILTER_VALIDATE_EMAIL) ||
        $mdp === ''
    ) {
    repondre([
        'erreur' => 'Email ou mot de passe incorrect'], 401);
    }

    $req = db()->prepare(
        'SELECT u.id, u.nom, u.motDePasse, a.id AS admin_id
         FROM utilisateur u
         LEFT JOIN administrateur a ON a.id = u.id
         WHERE u.email = ?'
    );
    $req->execute([$email]);
    $u = $req->fetch();

    if (!$u || !password_verify($mdp, $u['motDePasse'])) {
        repondre(['erreur' => 'Email ou mot de passe incorrect'], 401);
    }

    session_regenerate_id(true);
    $_SESSION['user_id'] = (int) $u['id'];
    $_SESSION['role'] = $u['admin_id'] !== null ? 'administrateur' : 'client';

    repondre(['nom' => $u['nom'], 'role' => $_SESSION['role']]);
}

function deconnexion(): never
{
    corpsJson();

    $_SESSION = [];

    if (ini_get('session.use_cookies')) {

        $params = session_get_cookie_params();

        setcookie(
            session_name(),
            '',
            [
                'expires' => time() - 42000,
                'path' => $params['path'],
                'domain' => $params['domain'],
                'secure' => $params['secure'],
                'httponly' => $params['httponly'],
                'samesite' => $params['samesite']
            ]
        );
    }

    session_destroy();

    repondre([
        'message' => 'Déconnecté avec succès'
    ]);
}
