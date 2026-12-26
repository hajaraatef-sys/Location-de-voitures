<?php

function repondre(array $data, int $code = 200): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function corpsJson(): array
{
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';

    if (!preg_match('/^application\/json(?:\s*;|$)/i', $contentType)) {
        repondre([
            'erreur' => 'Requête JSON attendue'
        ], 415);
    }

    $contenu = file_get_contents('php://input');

    $data = json_decode($contenu, true);

    if (json_last_error() !== JSON_ERROR_NONE || !is_array($data)) {
        repondre([
            'erreur' => 'JSON invalide'
        ], 400);
    }

    return $data;
}

function champ(array $data, string $nom): string
{
    return is_string($data[$nom] ?? null) ? trim($data[$nom]) : '';
}

// Pour les routes protégées : exigerRole('client') ou exigerRole('administrateur')
function exigerRole(string $role): int
{
    if (!isset($_SESSION['user_id'])) {
        repondre(['erreur' => 'Connexion requise'], 401);
    }
    if ($_SESSION['role'] !== $role) {
        repondre(['erreur' => 'Accès refusé'], 403);
    }

    return $_SESSION['user_id'];
}
