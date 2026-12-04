<?php
/**
 * Client PHP du service REST de traduction vers la darija.
 *
 * Utilisation (en ligne de commande) :
 *     php translate_client.php "How are you my friend?"
 *
 * Variables d'environnement (facultatives) :
 *     TRANSLATOR_URL       (http://localhost:8080/api/translate)
 *     TRANSLATOR_USER      (admin)
 *     TRANSLATOR_PASSWORD  (monmotdepasse)
 *
 * Utilise file_get_contents (aucune extension à activer).
 */

$url      = getenv('TRANSLATOR_URL') ?: 'http://localhost:8080/api/translate';
$user     = getenv('TRANSLATOR_USER') ?: 'admin';
$password = getenv('TRANSLATOR_PASSWORD') ?: 'monmotdepasse';

function translate(string $text, string $url, string $user, string $password): string
{
    $options = [
        'http' => [
            'method'        => 'POST',
            'header'        => "Content-Type: application/json\r\n"
                             . "Accept: application/json\r\n"
                             . "Authorization: Basic " . base64_encode("$user:$password") . "\r\n",
            'content'       => json_encode(['text' => $text], JSON_UNESCAPED_UNICODE),
            'timeout'       => 40,
            'ignore_errors' => true,   // pour pouvoir lire le corps des réponses 4xx / 5xx
        ],
    ];

    $response = @file_get_contents($url, false, stream_context_create($options));
    if ($response === false) {
        throw new RuntimeException("Impossible de joindre $url : le service est-il démarré ?");
    }

    // $http_response_header[0] ressemble à "HTTP/1.1 200 OK"
    preg_match('#HTTP/\S+\s+(\d{3})#', $http_response_header[0] ?? '', $m);
    $status = (int) ($m[1] ?? 0);
    $data   = json_decode($response, true);

    if ($status !== 200) {
        $explications = [
            400 => 'requête invalide',
            401 => 'identifiants refusés (vérifie TRANSLATOR_USER / TRANSLATOR_PASSWORD)',
            502 => "le service d'IA est indisponible",
            503 => "quota de l'IA dépassé, réessaie dans un instant",
        ];
        $texte = $explications[$status] ?? 'erreur';
        throw new RuntimeException("Erreur $status : $texte - " . ($data['error'] ?? ''));
    }
    return $data['translation'];
}

if ($argc < 2) {
    fwrite(STDERR, "Utilisation : php translate_client.php \"texte à traduire\"\n");
    exit(1);
}

try {
    echo translate($argv[1], $url, $user, $password), PHP_EOL;
} catch (RuntimeException $e) {
    fwrite(STDERR, $e->getMessage() . PHP_EOL);
    exit(1);
}
