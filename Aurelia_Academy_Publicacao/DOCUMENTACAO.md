# Aurelia Academy — Parte 2: documentação sistêmica e banco de dados
Versão PHP + PDO + PostgreSQL, código de referência d2f9ba13. Faculdade Senac, 2026.

## 1. Documentação da aplicação
A Aurelia é uma universidade fictícia de fadas fundada pela guardiã Aurelia. O portal divulga a instituição, formações, campus e mentoras. A secretaria centraliza cadastros de fadas, cursos e mentoras, evitando alterações manuais no banco. A área pessoal exibe a matrícula, situação, notas, faltas e frequência quando vinculada. O dashboard mostra estudantes, formações, mentoras, reinos, distribuição por curso e situação acadêmica.

### Arquivos e fluxo
| Arquivo | Responsabilidade |
|---|---|
| index.html / src/main.js | Entrada, telas, formulários, confirmação de exclusão, indicadores |
| src/style.css / public/img | Identidade visual |
| src/api.js | FormData/URLSearchParams, GET para leitura, POST para escrita; recebe JSON |
| src/supabase.js | Login, cadastro, confirmação e reenvio via Supabase Auth |
| api/dados.php | Recebe $_GET ou $_POST, valida ação/método, conecta, autoriza e chama função |
| php/conexao.php | conectar() usa PDO pgsql; executar() prepara, vincula valores, executa |
| php/registros.php | validar(), listar(), localizar(), salvar(), excluir(), boletim() |
| php/autenticacao.php | Valida token com Auth; inicia transação, assume papel restrito e verifica e_admin() |
| supabase/schema.sql | Tabelas, PK/FK, CHECK, UNIQUE, RLS e dados iniciais |

```mermaid
flowchart TD
 A[Formulário HTML] --> B[JavaScript: validação inicial]
 B --> C[GET consulta ou POST alteração]
 C --> D[api/dados.php: ação e sessão]
 D --> E{Permissão válida?}
 E -->|Não| F[Erro JSON e mensagem]
 E -->|Sim| G[Validar dados no PHP]
 G --> H{Dados válidos?}
 H -->|Não| F
 H -->|Sim| I[PDO prepare e bindValue]
 I --> J[execute no PostgreSQL]
 J --> K{Restrições e RLS permitem?}
 K -->|Não| F
 K -->|Sim| L[commit e JSON]
 L --> M[Atualiza tela]
```
A conexão e a autorização são iniciadas antes da validação de campos; a gravação ocorre somente após validar. Em erro, rollback desfaz a transação. Cadastro INSERT, consulta SELECT, edição busca pelo ID e preenche formulário, valida e UPDATE; exclusão solicita confirmação e envia DELETE por POST. A pesquisa usa LOWER(nome) LIKE LOWER(:busca), com % em ambos os lados e escape de curingas digitados. Filtro por área em cursos ou curso_id em fadas/mentoras; ordenação nome ASC/DESC ou criado_em DESC, lista permitida. COUNT calcula total; LIMIT 6 OFFSET (página-1)*6; estado dos filtros permanece ao trocar de página. Textos exibidos são escapados por esc() em JavaScript, equivalente em finalidade a htmlspecialchars no HTML gerado por PHP.

## 2. Modelo lógico
```mermaid
erDiagram
 CURSOS ||--o{ FADAS : forma
 CURSOS ||--o{ MENTORAS : orienta
 AUTH_USERS o|--o| FADAS : vincula
 AUTH_USERS ||--o| ADMINISTRADORES : autoriza
 CURSOS {
 int id PK
 varchar nome
 varchar area
 text descricao
 timestamptz criado_em
 }
 FADAS {
 int id PK
 varchar nome
 varchar especie
 varchar reino
 varchar afinidade
 text status
 int curso_id FK
 timestamptz criado_em
 uuid user_id FK,UK
 numeric nota1
 numeric nota2
 int aulas
 int faltas
 }
 MENTORAS {
 int id PK
 varchar nome
 varchar especialidade
 varchar reino
 int curso_id FK
 timestamptz criado_em
 }
 ADMINISTRADORES {
 uuid user_id PK,FK
 }
 AUTH_USERS {
 uuid id PK
 }
```
auth.users é gerenciada pelo Supabase Auth; não é CRUD da aplicação. Não se documentam senhas nem campos internos do serviço.

### Dicionário de dados
| Tabela | Campo | Tipo | Descrição / restrição |
|---|---|---|---|
| cursos | id | integer identity | PK |
| cursos | nome | varchar(100) | obrigatório, mínimo 2, único sem distinção de maiúsculas |
| cursos | area | varchar(80) | área da magia, mínimo 2 |
| cursos | descricao | text | descrição, 10–2000 caracteres |
| cursos | criado_em | timestamptz | data/hora automática |
| fadas | id | integer identity | PK |
| fadas | nome | varchar(100) | nome, obrigatório, mínimo 2 |
| fadas | especie | varchar(80) | espécie, obrigatório, mínimo 2 |
| fadas | reino | varchar(80) | origem, obrigatório, mínimo 2 |
| fadas | afinidade | varchar(80) | dom mágico, obrigatório, mínimo 2 |
| fadas | status | text | Matriculada, Trancada, Concluída |
| fadas | curso_id | integer | FK obrigatória para cursos.id |
| fadas | criado_em | timestamptz | data/hora automática |
| fadas | user_id | uuid | FK opcional e única para auth.users.id |
| fadas | nota1 | numeric(4,2) | avaliação 1, nula ou 0–10 |
| fadas | nota2 | numeric(4,2) | avaliação 2, nula ou 0–10 |
| fadas | aulas | integer | 0–1000, padrão 0 |
| fadas | faltas | integer | 0 até aulas, padrão 0 |
| mentoras | id | integer identity | PK |
| mentoras | nome | varchar(100) | nome, obrigatório, mínimo 2 |
| mentoras | especialidade | varchar(80) | especialidade, obrigatório, mínimo 2 |
| mentoras | reino | varchar(80) | origem, obrigatório, mínimo 2 |
| mentoras | curso_id | integer | FK obrigatória para cursos.id |
| mentoras | criado_em | timestamptz | data/hora automática |
| administradores | user_id | uuid | PK e FK para auth.users.id |
| auth.users | id | uuid | PK gerenciada pelo Auth |

1. Separar entidades evita repetir dados de curso e facilita atualizar informações. Cada fada/mentora tem um curso; curso pode ter zero ou muitas fadas/mentoras. Uma conta pode ter zero ou uma matrícula e zero ou uma autorização administrativa.
2. PK identifica; FK impede vínculo inexistente; NOT NULL, CHECK e UNIQUE limitam dados; PHP valida e RLS controla acesso.
3. Curso com vínculo: ON DELETE RESTRICT bloqueia; alteração de ID propaga por ON UPDATE CASCADE. Excluir conta Auth desvincula a fada (SET NULL) e remove autorização (CASCADE). Excluir fada não exclui curso ou conta.
4. Separar disciplinas, turmas, matrículas, avaliações e presenças permitiria histórico por semestre e várias formações. Normalizar reinos reduziria variações de grafia.

## 3. Cinco regras de negócio
| Regra e justificativa | Arquivos/tabelas | Aplicação | Verificação |
|---|---|---|---|
| R1: Toda fada e mentora deve ter formação existente; evita vínculo órfão. | registros.php; fadas, mentoras, cursos | numeroId e FK NOT NULL, RESTRICT | cadastrar com curso inexistente; excluir curso vinculado |
| R2: Avaliações entre 0 e 10, até duas casas; ausência de nota é nula. | registros.php, main.js; fadas | validar() e CHECK; média só com duas notas | tentar nota 11 |
| R3: Faltas não excedem aulas; frequência não pode ser negativa. | registros.php, main.js; fadas | inteiros 0–1000 e CHECK; frequência = (aulas-faltas)/aulas × 100, só com aulas > 0 | 20 aulas, 21 faltas |
| R4: Apenas secretaria altera cadastros; estudante lê só matrícula vinculada. | autenticacao.php, dados.php; administradores, fadas | token validado, e_admin(), RLS e user_id único | conta comum tenta CRUD e consulta própria |
| R5: Curso tem nome único, sem distinção de maiúsculas; evita duplicidade no catálogo. | registros.php; cursos | trim, texto mínimo, índice UNIQUE lower(trim(nome)) | cadastrar nome existente em outra capitalização |

## 4. Testes e auditoria
Ver TESTES.md: seis testes de banco executados com transação e rollback, mais teste de FK. Confirmação de e-mail validada pela autora. Rotas públicas e bloqueio de dashboard sem autorização testados na Vercel. Os testes integrados autenticados no navegador ainda exigem evidência da autora. Não há capturas fabricadas.
Possível falha: a secretaria pode vincular um UUID válido à estudante errada. Consequência: exposição indevida de boletim. Solução: conferir identidade antes de vincular, mostrar confirmação com identificação mínima da conta, registrar auditoria e permitir correção controlada. Atualmente a FK e UNIQUE impedem vínculo inexistente ou duplicado, mas não verificam a correspondência humana.

## 5. Análise crítica
1. A integração PHP/PDO com Auth foi a parte mais complexa: validar a sessão, aplicar papel restrito e preservar RLS na transação.
2. O vínculo de conta incorreto e grafias diferentes de reinos são riscos; FK, UNIQUE e validação mitigam inconsistência estrutural, mas não toda inconsistência semântica.
3. PDO padroniza acesso; prepare separa SQL dos dados, bindValue vincula valores e execute executa. Isso reduz injeção de SQL; nomes de tabelas/ordens são listas permitidas, não parâmetros livres.
4. Separaria controladores por entidade, adicionaria testes automatizados e consultas agregadas no dashboard para bases maiores. Se exigido, migraria a entrada para PHP renderizado no servidor.
5. Adicionaria disciplinas e histórico semestral, com tabelas disciplinas, turmas, matriculas, avaliacoes e presencas, PK/FK e relacionamento N:N via matrícula.

## 6. Entrega e ressalvas
O repositório contém PHP, SQL, CSS, imagens, README, documentação e diagramas Mermaid. A versão PHP usa PostgreSQL por escolha da autora; a aceitação formal pelo professor não foi verificada. A entrada é index.html, não index.php; o enunciado original pede o nome index.php. O dashboard é adicional, não requisito expresso da Parte 1/2. A proteção de saída usa esc() no JavaScript, não htmlspecialchars() no PHP, porque a API retorna JSON. Não confundir os exemplos de MySQL da prova com a sintaxe PostgreSQL do projeto.

## Atualização: consulta de conta e desempenho

O campo código da conta foi movido ao início do formulário de fadas. Buscar conta envia GET ao PHP, que exige administrador e usa PDO para consultar a função `aurelia_private.buscar_conta(uuid)`. Ela retorna somente nome, e-mail confirmado e matrícula existente, verificando novamente a identidade administrativa. O nome é preenchido no novo cadastro, o e-mail é mostrado para conferência (não armazenado em fadas), e espécie, reino, curso e avaliações são preenchidos pela secretaria. A gravação verifica novamente confirmação e vínculo único. Não foi criada tabela nova; o modelo lógico permanece igual. A função privada usa SECURITY DEFINER com search_path fixo, sem acesso direto a auth.users, e execução não concedida a anon. Para reduzir chamadas, portal_inicial reúne autenticação e tela inicial, dados públicos têm cache de 60 s e as formações da listagem são reaproveitadas. As funções da Vercel foram configuradas na região gru1.

## Base de demonstração ampliada

Foram acrescentados 60 registros fictícios, mantendo os 10 originais. A distribuição por formação e reino, situações, notas e frequência são exemplos para apresentação. Os novos registros não possuem user_id; não são novas contas Auth. O portal utiliza o user_id da sessão verificada, com RLS, para consultar apenas o próprio boletim. A visualização individual ganhou barras das duas avaliações e o dashboard uma distribuição por reino e situação, calculadas com os dados já retornados pelo PHP, sem consultas extras.

## Atualização do boletim: resultado e perfil mágico

A situação da matrícula permanece independente do resultado acadêmico. `mediaAcademica` calcula a média arredondada a duas casas, `resultadoAcademico` usa as regras fictícias (frequência mínima 75%, aprovação média >=7, exame >=5 e <7, reprovação média <5 ou frequência <75%; sem dados completos aguarda avaliações; trancada não avaliada). O resultado é calculado, não persistido; ainda não há lançamento de nota de exame. `perfilMagico` usa a afinidade e o nome da formação para apresentar técnicas sugeridas e áreas de estudo. A descrição da formação vem de cursos.descricao, consultada no mesmo JOIN do boletim. Não há nova tabela, mudança de permissões ou requisição adicional. As sugestões não são certificados de habilidades. Ambas as visualizações (secretaria e estudante) usam a mesma função studentReport.

## Cadastro guiado e dashboard ampliado

Listas oficiais: 10 espécies, 7 reinos, 14 afinidades e 6 áreas. O formulário usa select e required; o PHP valida as opções com in_array e mantém as verificações de notas, faltas, identificadores, textos, vínculo e situação. O banco continua com suas restrições de integridade anteriores. O dashboard apresenta contagem por curso, reino, espécie e afinidade, distribuição de matrículas e resultados acadêmicos calculados com as mesmas regras do boletim. Usa os dados retornados em uma requisição e CSS para desenhar gráficos. Nenhuma biblioteca de gráficos foi instalada.

## Reforço das validações de texto

Nomes e especialidades: letras Unicode e espaços entre palavras, com trim e normalização de espaços repetidos; mínimo de dois caracteres e limites anteriores. A descrição permite pontuação e números, mas exige ao menos uma letra e comprimento de 10 a 2000. As listas de opções, notas, aulas, faltas e vínculos mantêm suas validações. O formulário de criação de conta também valida o nome; a autenticação continua no Supabase. O PHP trata a violação de FK ao excluir um curso e informa que existem estudantes ou mentoras vinculadas. Nenhum registro existente foi alterado.

## Validação adicional: cadastro único de fadas

O índice `fadas_cadastro_unico` impede repetir a combinação de nome, espécie, reino, afinidade e curso, ignorando maiúsculas/minúsculas e espaços extras no nome. A regra vale para INSERT e UPDATE, inclusive no SQL Editor. Notas, faltas e situação não fazem parte da combinação. O PHP trata a violação 23505 desse índice e apresenta uma mensagem específica. Homônimas com a mesma combinação precisam de revisão manual; não há identificação civil no modelo fictício.
