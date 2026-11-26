<?php
// Supabase Auth continua responsável pelas senhas e sessões.
// O PHP verifica o token antes de confiar na identidade do usuário.
function usuarioAutenticado(): ?string {
    $token = $_SERVER['HTTP_X_AURELIA_SESSION'] ?? '';
    $cabecalho = $token !== '' ? 'Bearer ' . $token : ($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if ($cabecalho === '') return null;
    if (!preg_match('/^Bearer ([A-Za-z0-9._-]+)$/i', $cabecalho, $match)) {
        throw new RuntimeException('Sessão inválida.', 401);
    }
    $url = getenv('VITE_SUPABASE_URL');
    $chave = getenv('VITE_SUPABASE_PUBLISHABLE_KEY');
    if (!$url || !$chave) throw new RuntimeException('Autenticação não configurada.', 503);
    $curl = curl_init(rtrim($url, '/') . '/auth/v1/user');
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ['apikey: ' . $chave, 'Authorization: Bearer ' . $match[1]],
        CURLOPT_TIMEOUT => 12,
        CURLOPT_FOLLOWLOCATION => false
    ]);
    $resposta = curl_exec($curl);
    $status = curl_getinfo($curl, CURLINFO_HTTP_CODE);
    // PHP 8.5: o objeto CurlHandle é liberado automaticamente.
    unset($curl);
    if ($resposta === false || $status >= 500 || $status === 0) throw new RuntimeException('Não foi possível verificar a sessão. Tente novamente.', 503);
    if ($status !== 200) throw new RuntimeException('Sessão inválida ou expirada.', 401);
    $usuario = json_decode($resposta, true);
    $id = $usuario['id'] ?? '';
    if (!is_string($id) || !preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $id) || empty($usuario['email_confirmed_at'])) {
        throw new RuntimeException('Confirme sua conta antes de entrar.', 401);
    }
    return $id;
}

function aplicarPermissao(PDO $pdo, ?string $id): void {
    // A transação limita o papel e a identidade a esta requisição.
    $pdo->beginTransaction();
    $pdo->exec($id === null ? 'SET LOCAL ROLE anon' : 'SET LOCAL ROLE authenticated');
    executar($pdo, "SELECT set_config('request.jwt.claim.sub', :id, true)", ['id' => $id ?? '']);
}

function administrador(PDO $pdo, ?string $id): bool {
    if ($id === null) return false;
    $linha = executar($pdo, 'SELECT public.e_admin() AS permitido')->fetch();
    return in_array($linha['permitido'], [true, 't', '1', 1], true);
}

function exigirAdmin(PDO $pdo, ?string $id): void {
    if (!administrador($pdo, $id)) throw new RuntimeException('Acesso reservado à secretaria.', 403);
}
