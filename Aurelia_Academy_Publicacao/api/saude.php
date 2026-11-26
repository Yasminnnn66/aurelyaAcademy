<?php
require_once __DIR__ . '/../php/conexao.php';
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
$r=['php'=>PHP_MAJOR_VERSION.'.'.PHP_MINOR_VERSION,'pdo_pgsql'=>in_array('pgsql',PDO::getAvailableDrivers(),true),'curl'=>extension_loaded('curl'),'mbstring'=>extension_loaded('mbstring')];
try {
    $pdo=conectar();
    $pdo->beginTransaction();
    $pdo->exec('SET LOCAL ROLE anon');
    $r['conexao']='ok';
    $r['cursos']=(int)executar($pdo,'SELECT COUNT(*) FROM public.cursos')->fetchColumn();
    $pdo->rollBack();
} catch (Throwable $e) {
    $m=strtolower($e->getMessage());
    $r['conexao']='falhou';
    $r['diagnostico']=match(true) {
        str_contains($m,'tenant or user not found') || str_contains($m,'tenant not found') => 'tenant_ou_usuario_nao_encontrado',
        str_contains($m,'password authentication failed') || str_contains($m,'wrong password') || str_contains($m,'authentication failed') => 'autenticacao_falhou',
        str_contains($m,'could not translate host') || str_contains($m,'name or service not known') => 'dns',
        str_contains($m,'timeout') || str_contains($m,'timed out') => 'timeout',
        str_contains($m,'permission denied') => 'permissao',
        str_contains($m,'ssl') => 'ssl',
        str_contains($m,'connection refused') => 'conexao_recusada',
        str_contains($m,'não configurada') => 'variaveis_ausentes',
        str_contains($m,'not allowed') => 'acesso_nao_permitido',
        default => 'outra_falha'
    };
}
echo json_encode($r);
