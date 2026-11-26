<?php
// Verificação técnica sem exibir credenciais ou detalhes do servidor.
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
echo json_encode(['php'=>PHP_MAJOR_VERSION.'.'.PHP_MINOR_VERSION,'pdo_pgsql'=>in_array('pgsql',PDO::getAvailableDrivers(),true),'curl'=>extension_loaded('curl'),'mbstring'=>extension_loaded('mbstring')]);
