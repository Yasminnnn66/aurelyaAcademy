<?php
// Somente os nomes de tabelas e campos desta lista entram no SQL.
const CAMPOS = [
    'cursos' => ['nome'=>100, 'area'=>80, 'descricao'=>2000],
    'mentoras' => ['nome'=>100, 'especialidade'=>80, 'reino'=>80, 'curso_id'=>'id'],
    'fadas' => ['nome'=>100, 'especie'=>80, 'reino'=>80, 'afinidade'=>80, 'curso_id'=>'id',
        'status'=>'status', 'nota1'=>'nota', 'nota2'=>'nota', 'aulas'=>'inteiro', 'faltas'=>'inteiro', 'user_id'=>'uuid']
];

const OPCOES = [
    'especie' => ['Fada alquimista', 'Fada da aurora', 'Fada das flores', 'Fada do fogo', 'Fada do vento', 'Fada elemental', 'Fada estelar', 'Fada guardiã', 'Fada lunar', 'Fada silvestre'],
    'reino' => ['Bosque de Verdelume', 'Ilhas Celestes', 'Montes de Cindral', 'Reino das Brumas', 'Reino de Astralis', 'Reino de Lúmen', 'Vale de Aurelia'],
    'afinidade' => ['Água', 'Constelações', 'Elixires', 'Escudos mágicos', 'Essências', 'Fogo', 'Luz', 'Luz das estrelas', 'Plantas', 'Proteção de portais', 'Raízes antigas', 'Runas antigas', 'Terra', 'Vento'],
    'area' => ['Alquimia', 'Cosmos', 'Elementos', 'Feitiços', 'Natureza', 'Proteção']
];

function texto(array $dados, string $campo): string {
    $valor = $dados[$campo] ?? '';
    if (!is_string($valor)) throw new RuntimeException('Campo inválido: ' . $campo, 400);
    return trim($valor);
}

function numeroId(string $valor): int {
    $n = filter_var($valor, FILTER_VALIDATE_INT, ['options'=>['min_range'=>1,'max_range'=>2147483647]]);
    if ($n === false) throw new RuntimeException('Identificador inválido.', 400);
    return $n;
}

function tabelaValida(array $dados): string {
    $tabela = texto($dados, 'tabela');
    if (!isset(CAMPOS[$tabela])) throw new RuntimeException('Tabela inválida.', 400);
    return $tabela;
}

function validar(string $tabela, array $dados): array {
    $valores = [];
    foreach (CAMPOS[$tabela] as $campo => $tipo) {
        $v = texto($dados, $campo);
        // Nomes e especialidades não podem conter números, símbolos ou só espaços.
        if (in_array($campo, ['nome','especialidade'], true)) {
            $v = preg_replace('/ +/', ' ', $v);
            if (!preg_match('/^\p{L}+(?: +\p{L}+)*$/uD', $v)) {
                throw new RuntimeException('O campo ' . $campo . ' deve conter apenas letras e espaços entre palavras.', 400);
            }
        }
        if ($campo === 'descricao' && !preg_match('/\p{L}/u', $v)) {
            throw new RuntimeException('Informe um texto válido para a descrição.', 400);
        }
        if (isset(OPCOES[$campo]) && !in_array($v, OPCOES[$campo], true)) {
            throw new RuntimeException('Selecione uma opção válida para ' . $campo . '.', 400);
        }
        if (is_int($tipo)) {
            $min = $campo === 'descricao' ? 10 : 2;
            if (mb_strlen($v) < $min || mb_strlen($v) > $tipo) {
                throw new RuntimeException("Confira o tamanho do campo $campo.", 400);
            }
        } elseif ($tipo === 'id') {
            $v = numeroId($v);
        } elseif ($tipo === 'status') {
            if (!in_array($v, ['Matriculada','Trancada','Concluída'], true)) throw new RuntimeException('Situação inválida.', 400);
        } elseif ($tipo === 'nota') {
            if ($v === '') $v = null;
            elseif (!is_numeric($v) || (float)$v < 0 || (float)$v > 10 || !preg_match('/^\d+(\.\d{1,2})?$/', $v)) throw new RuntimeException('Notas devem estar entre 0 e 10, com até duas casas decimais.', 400);
        } elseif ($tipo === 'inteiro') {
            $v = filter_var($v, FILTER_VALIDATE_INT, ['options'=>['min_range'=>0,'max_range'=>1000]]);
            if ($v === false) throw new RuntimeException('Informe aulas e faltas inteiras, de 0 a 1000.', 400);
        } elseif ($tipo === 'uuid') {
            if ($v === '') $v = null;
            elseif (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $v)) throw new RuntimeException('Código de conta inválido.', 400);
        }
        $valores[$campo] = $v;
    }
    if ($tabela === 'fadas' && $valores['faltas'] > $valores['aulas']) throw new RuntimeException('As faltas não podem ultrapassar as aulas.', 400);
    return $valores;
}

function catalogo(PDO $pdo): array {
    return executar($pdo, 'SELECT id, nome, area, descricao FROM public.cursos ORDER BY nome')->fetchAll();
}

function listar(PDO $pdo, array $dados): array {
    $tabela = tabelaValida($dados);
    $busca = mb_substr(texto($dados, 'search'), 0, 100);
    $filtro = texto($dados, 'filter');
    $ordens = ['nome:asc'=>'t.nome ASC', 'nome:desc'=>'t.nome DESC', 'criado_em:desc'=>'t.criado_em DESC'];
    $ordem = $ordens[texto($dados, 'sort')] ?? $ordens['nome:asc'];
    $pagina = numeroId(texto($dados, 'page') ?: '1');
    $where = [];
    $parametros = [];
    if ($busca !== '') {
        $where[] = "LOWER(t.nome) LIKE LOWER(:busca) ESCAPE '!'";
        $parametros['busca'] = '%' . str_replace(['!','%','_'], ['!!','!%','!_'], $busca) . '%';
    }
    if ($filtro !== '') {
        $where[] = $tabela === 'cursos' ? 't.area = :filtro' : 't.curso_id = :filtro';
        $parametros['filtro'] = $tabela === 'cursos' ? $filtro : numeroId($filtro);
    }
    $condicao = $where ? ' WHERE ' . implode(' AND ', $where) : '';
    $total = (int) executar($pdo, "SELECT COUNT(*) FROM public.$tabela t" . $condicao, $parametros)->fetchColumn();
    $campos = $tabela === 'cursos' ? 't.*' : 't.*, c.nome AS curso_nome';
    $join = $tabela === 'cursos' ? '' : ' JOIN public.cursos c ON c.id = t.curso_id';
    $parametros['limite'] = 6;
    $parametros['offset'] = ($pagina - 1) * 6;
    $linhas = executar($pdo, "SELECT $campos FROM public.$tabela t$join$condicao ORDER BY $ordem, t.id LIMIT :limite OFFSET :offset", $parametros)->fetchAll();
    foreach ($linhas as &$linha) {
        if (isset($linha['curso_nome'])) {
            $linha['cursos'] = ['nome'=>$linha['curso_nome']];
            unset($linha['curso_nome']);
        }
    }
    unset($linha);
    $cursos = $tabela !== 'cursos' ? catalogo($pdo) : [];
    $areas = $tabela === 'cursos' ? executar($pdo, 'SELECT DISTINCT area FROM public.cursos ORDER BY area')->fetchAll(PDO::FETCH_COLUMN) : [];
    return ['rows'=>$linhas,'count'=>$total,'courses'=>$cursos,'areas'=>$areas];
}

function localizar(PDO $pdo, string $tabela, int $id): array {
    $linha = executar($pdo, "SELECT * FROM public.$tabela WHERE id = :id", ['id'=>$id])->fetch();
    if (!$linha) throw new RuntimeException('Registro não encontrado.', 404);
    return $linha;
}

function salvar(PDO $pdo, string $tabela, array $dados, bool $editar): array {
    // A tabela já passou pela lista permitida no controlador.
    $valores = validar($tabela, $dados);
    if ($tabela === 'fadas' && $valores['user_id'] !== null) {
        $conta = buscarConta($pdo, $valores['user_id']);
        if ($conta['matricula'] !== null && (!$editar || (int)$conta['matricula'] !== numeroId(texto($dados,'id')))) {
            throw new RuntimeException('Esta conta já possui uma matrícula. Edite o registro existente.',400);
        }
    }
    // SQL explícito de cada CRUD, com placeholders iguais aos campos do formulário.
    if ($editar) {
        $valores['id'] = numeroId(texto($dados, 'id'));
        if ($tabela === 'cursos') {
            $sql = 'UPDATE public.cursos SET nome=:nome, area=:area, descricao=:descricao WHERE id=:id RETURNING id';
        } elseif ($tabela === 'mentoras') {
            $sql = 'UPDATE public.mentoras SET nome=:nome, especialidade=:especialidade, reino=:reino, curso_id=:curso_id WHERE id=:id RETURNING id';
        } else {
            $sql = 'UPDATE public.fadas SET nome=:nome, especie=:especie, reino=:reino, afinidade=:afinidade, curso_id=:curso_id, status=:status, nota1=:nota1, nota2=:nota2, aulas=:aulas, faltas=:faltas, user_id=:user_id WHERE id=:id RETURNING id';
        }
    } else {
        if ($tabela === 'cursos') {
            $sql = 'INSERT INTO public.cursos (nome, area, descricao) VALUES (:nome, :area, :descricao) RETURNING id';
        } elseif ($tabela === 'mentoras') {
            $sql = 'INSERT INTO public.mentoras (nome, especialidade, reino, curso_id) VALUES (:nome, :especialidade, :reino, :curso_id) RETURNING id';
        } else {
            $sql = 'INSERT INTO public.fadas (nome, especie, reino, afinidade, curso_id, status, nota1, nota2, aulas, faltas, user_id) VALUES (:nome, :especie, :reino, :afinidade, :curso_id, :status, :nota1, :nota2, :aulas, :faltas, :user_id) RETURNING id';
        }
    }
    try {
        $linha = executar($pdo, $sql, $valores)->fetch();
    } catch (PDOException $e) {
        // O índice UNIQUE também protege inserções diretas e simultâneas.
        if ($tabela === 'fadas' && (string)$e->getCode() === '23505'
            && strpos($e->getMessage(), 'fadas_cadastro_unico') !== false) {
            throw new RuntimeException('Já existe uma estudante cadastrada com essas informações.', 400);
        }
        throw $e;
    }
    if (!$linha) throw new RuntimeException('Registro não encontrado.', 404);
    return $linha;
}

function excluir(PDO $pdo, string $tabela, int $id): array {
    try {
        $linha = executar($pdo, "DELETE FROM public.$tabela WHERE id = :id RETURNING id", ['id'=>$id])->fetch();
    } catch (PDOException $e) {
        // A chave estrangeira impede a exclusão de cursos em uso.
        if ($tabela === 'cursos' && (string)$e->getCode() === '23503') {
            throw new RuntimeException('Não é possível excluir este curso: existem estudantes ou mentoras vinculadas.', 400);
        }
        throw $e;
    }
    if (!$linha) throw new RuntimeException('Registro não encontrado.', 404);
    return $linha;
}

function boletim(PDO $pdo, string $campo, $valor): ?array {
    // O campo é escolhido no servidor, não vem de um formulário.
    if (!in_array($campo, ['id','user_id'], true)) throw new RuntimeException('Filtro inválido.', 400);
    $linha = executar($pdo, "SELECT f.*, c.nome AS curso_nome, c.descricao AS curso_descricao FROM public.fadas f JOIN public.cursos c ON c.id=f.curso_id WHERE f.$campo = :valor", ['valor'=>$valor])->fetch();
    if (!$linha) return null;
    $linha['cursos'] = ['nome'=>$linha['curso_nome'],'descricao'=>$linha['curso_descricao']];
    unset($linha['curso_nome'],$linha['curso_descricao']);
    return $linha;
}

// Consulta de uma conta pelo código. A função privada também verifica o administrador.
function buscarConta(PDO $pdo, string $codigo): array {
    if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $codigo)) {
        throw new RuntimeException('Código de conta inválido.', 400);
    }
    $conta = executar($pdo, 'SELECT nome, email, matricula FROM aurelia_private.buscar_conta(CAST(:codigo AS uuid))', ['codigo'=>$codigo])->fetch();
    if (!$conta) throw new RuntimeException('Conta não encontrada ou e-mail ainda não confirmado.',404);
    return $conta;
}

function dadosDashboard(PDO $pdo): array {
    return [
        'fadas'=>executar($pdo,'SELECT id,reino,especie,afinidade,curso_id,status,nota1,nota2,aulas,faltas FROM public.fadas')->fetchAll(),
        'cursos'=>catalogo($pdo),
        'mentoras'=>executar($pdo,'SELECT id FROM public.mentoras')->fetchAll()
    ];
}
