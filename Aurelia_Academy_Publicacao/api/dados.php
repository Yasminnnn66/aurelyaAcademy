<?php
// Avisos do PHP vão para o log, nunca para o corpo JSON da API.
ini_set('display_errors', '0');
ini_set('log_errors', '1');
error_reporting(E_ALL);
require_once __DIR__ . '/../php/conexao.php';
require_once __DIR__ . '/../php/autenticacao.php';
require_once __DIR__ . '/../php/registros.php';

header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
$pdo = null;

try {
    $metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($metodo,['GET','POST'],true)) throw new RuntimeException('Método não permitido.',405);
    $dados = $metodo === 'POST' ? $_POST : $_GET;
    $acao = texto($dados, 'acao');
    $leituras = ['catalogo','conselho','admin','meu_boletim','dashboard','boletim','listar','registro','buscar_conta','portal_inicial'];
    $escritas = ['cadastrar','editar','excluir'];
    if (!in_array($acao, array_merge($leituras,$escritas), true)) throw new RuntimeException('Ação inválida.',400);
    if (in_array($acao, $leituras, true) && $metodo !== 'GET') {
        throw new RuntimeException('Método não permitido.', 405);
    }
    if (in_array($acao, $escritas, true) && $metodo !== 'POST') {
        throw new RuntimeException('Método não permitido.', 405);
    }
    $id = in_array($acao, ['catalogo','conselho'], true) ? null : usuarioAutenticado();
    $pdo = conectar();
    aplicarPermissao($pdo, $id);
    if (!in_array($acao,['catalogo','conselho','admin','meu_boletim','portal_inicial'],true)) exigirAdmin($pdo,$id);

    switch ($acao) {
        case 'catalogo': $resultado = catalogo($pdo); break;
        case 'conselho':
            $resultado = executar($pdo,'SELECT m.nome,m.especialidade,m.reino,c.nome AS curso_nome FROM public.mentoras m JOIN public.cursos c ON c.id=m.curso_id ORDER BY m.nome')->fetchAll();
            foreach ($resultado as &$linha) { $linha['cursos']=['nome'=>$linha['curso_nome']]; unset($linha['curso_nome']); }
            unset($linha);
            break;
        case 'admin': $resultado = administrador($pdo,$id); break;
        case 'portal_inicial':
            if ($id === null) throw new RuntimeException('Entre na sua conta.',401);
            $ehAdmin = administrador($pdo,$id);
            $resultado = ['admin'=>$ehAdmin];
            if ($ehAdmin) {
                $resultado['dashboard'] = dadosDashboard($pdo);
            } else {
                $resultado['boletim'] = boletim($pdo,'user_id',$id);
            }
            break;
        case 'buscar_conta':
            $resultado = buscarConta($pdo, texto($dados,'codigo'));
            break;
        case 'meu_boletim':
            if ($id === null) throw new RuntimeException('Entre na sua conta.',401);
            $resultado = boletim($pdo,'user_id',$id);
            break;
        case 'dashboard':
            $resultado = dadosDashboard($pdo);
            break;
        case 'boletim':
            $resultado = boletim($pdo,'id',numeroId(texto($dados,'id')));
            if (!$resultado) throw new RuntimeException('Matrícula não encontrada.',404);
            break;
        case 'listar': $resultado = listar($pdo,$dados); break;
        case 'registro': $resultado = localizar($pdo,tabelaValida($dados),numeroId(texto($dados,'id'))); break;
        case 'cadastrar': $resultado = salvar($pdo,tabelaValida($dados),$dados,false); break;
        case 'editar': $resultado = salvar($pdo,tabelaValida($dados),$dados,true); break;
        case 'excluir': $resultado = excluir($pdo,tabelaValida($dados),numeroId(texto($dados,'id'))); break;
    }
    $pdo->commit();
    echo json_encode(['data'=>$resultado], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
 } catch (Throwable $e) {
    // Diagnóstico sem tokens, senhas ou dados pessoais.
    error_log('Aurelia API: ' . ($acao ?? 'desconhecida') . ' / ' . get_class($e) . ' / ' . $e->getCode());
    if ($pdo && $pdo->inTransaction()) $pdo->rollBack();
    if ($e instanceof PDOException) {
        $codigo = (string)$e->getCode();
        $mensagens = [
            '23503'=>'Registro relacionado: confira o vínculo antes de salvar ou excluir.',
            '23505'=>'Registro duplicado.',
            '23514'=>'Os dados não atendem às regras da academia.',
            '42501'=>'Acesso não autorizado.',
            '22P02'=>'Formato de dados inválido.'
        ];
        http_response_code(isset($mensagens[$codigo]) ? 400 : 503);
        echo json_encode(['error'=>['code'=>$codigo,'message'=>$mensagens[$codigo] ?? 'Não foi possível acessar o banco de dados.']], JSON_UNESCAPED_UNICODE);
    } elseif ($e instanceof RuntimeException && in_array($e->getCode(),[400,401,403,404,405,503],true)) {
        http_response_code($e->getCode());
        echo json_encode(['error'=>['message'=>$e->getMessage()]],JSON_UNESCAPED_UNICODE);
    } else {
        http_response_code(500);
        echo json_encode(['error'=>['message'=>'Erro interno do servidor.']],JSON_UNESCAPED_UNICODE);
    }
}
