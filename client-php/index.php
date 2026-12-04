<?php
/**
 * Interface web du client PHP : un formulaire pour traduire vers la darija.
 *
 * Lancement :
 *     php -S localhost:8000
 * puis ouvrir http://localhost:8000 dans le navigateur.
 *
 * Variables d'environnement (facultatives) :
 *     TRANSLATOR_URL, TRANSLATOR_USER, TRANSLATOR_PASSWORD
 */

$url      = getenv('TRANSLATOR_URL') ?: 'http://localhost:8080/api/translate';
$user     = getenv('TRANSLATOR_USER') ?: 'admin';
$password = getenv('TRANSLATOR_PASSWORD') ?: 'monmotdepasse';

$text = trim($_POST['text'] ?? '');
$translation = '';
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($text === '') {
        $error = 'Écris un texte à traduire.';
    } else {
        $options = ['http' => [
            'method'        => 'POST',
            'header'        => "Content-Type: application/json\r\n"
                             . "Authorization: Basic " . base64_encode("$user:$password") . "\r\n",
            'content'       => json_encode(['text' => $text], JSON_UNESCAPED_UNICODE),
            'timeout'       => 40,
            'ignore_errors' => true,
        ]];
        $response = @file_get_contents($url, false, stream_context_create($options));

        if ($response === false) {
            $error = "Service injoignable : est-il démarré sur $url ?";
        } else {
            preg_match('#HTTP/\S+\s+(\d{3})#', $http_response_header[0] ?? '', $m);
            $status = (int) ($m[1] ?? 0);
            $data = json_decode($response, true);
            if ($status === 200) {
                $translation = $data['translation'];
            } else {
                $messages = [
                    400 => 'Texte invalide.',
                    401 => 'Identifiants refusés : vérifie TRANSLATOR_USER et TRANSLATOR_PASSWORD.',
                    502 => "Le service d'IA est indisponible.",
                    503 => "Quota de l'IA dépassé, réessaie dans un instant.",
                ];
                $error = "Erreur $status : " . ($messages[$status] ?? 'erreur du service.');
            }
        }
    }
}

function h(string $s): string { return htmlspecialchars($s, ENT_QUOTES, 'UTF-8'); }
?>
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Traducteur Darija - Client PHP</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 640px; margin: 40px auto; padding: 0 16px; }
    textarea { width: 100%; box-sizing: border-box; padding: 10px; font-size: 16px; border: 1px solid #bbb; border-radius: 6px; }
    button { margin-top: 10px; padding: 10px 20px; font-size: 16px; border: none; border-radius: 6px; background: #1a73e8; color: #fff; cursor: pointer; }
    .result { margin-top: 20px; padding: 14px; background: #f1f3f4; border-radius: 6px; font-size: 22px; direction: rtl; }
    .error { margin-top: 20px; color: #b00020; }
  </style>
</head>
<body>
  <h1>Traducteur Darija</h1>
  <p>Client PHP du service REST (anglais vers darija marocaine).</p>
  <form method="post">
    <textarea name="text" rows="5" placeholder="Écris un texte à traduire..."><?= h($text) ?></textarea>
    <button type="submit">Traduire</button>
  </form>
  <?php if ($error): ?><p class="error"><?= h($error) ?></p><?php endif; ?>
  <?php if ($translation): ?><div class="result"><?= h($translation) ?></div><?php endif; ?>
</body>
</html>
