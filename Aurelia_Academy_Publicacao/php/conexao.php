<?php
// A senha e o endereço ficam nas variáveis de ambiente da hospedagem.
function conectar(): PDO {
    $dsn = getenv('DB_DSN');
    $usuario = getenv('DB_USER');
    $senha = getenv('DB_PASSWORD');
    if (!$dsn || !$usuario || !$senha) {
        throw new RuntimeException('Conexão PDO ainda não configurada.', 503);
    }
    return new PDO($dsn, $usuario, $senha, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_STRINGIFY_FETCHES => false
    ]);
}

function executar(PDO $pdo, string $sql, array $parametros = []): PDOStatement {
    $stmt = $pdo->prepare($sql);
    foreach ($parametros as $campo => $valor) {
        // Escolhemos o tipo de cada valor antes de enviá-lo ao banco.
        if (is_int($valor)) {
            $tipo = PDO::PARAM_INT;
        } elseif ($valor === null) {
            $tipo = PDO::PARAM_NULL;
        } else {
            $tipo = PDO::PARAM_STR;
        }
        $stmt->bindValue(':' . $campo, $valor, $tipo);
    }
    $stmt->execute();
    return $stmt;
}
