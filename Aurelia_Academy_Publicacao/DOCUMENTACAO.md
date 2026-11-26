# Documentação técnica — Aurelia Academy 3.0

## Objetivo
Portal institucional de uma universidade de fadas e secretaria acadêmica com persistência em nuvem. A versão anterior PHP/MySQL é preservada separadamente; a versão 3.0 usa PostgreSQL e Supabase, não PDO.

## Modelo relacional

- `cursos`: id (PK), nome, area, descricao, criado_em.
- `fadas`: id (PK), nome, especie, reino, afinidade, status, curso_id (FK), criado_em.
- `mentoras`: id (PK), nome, especialidade, reino, curso_id (FK), criado_em.
- `administradores`: user_id (PK/FK de auth.users.id).

Um curso possui zero ou mais fadas e mentoras. Cada fada e mentora pertence a um curso. As chaves estrangeiras usam ON DELETE RESTRICT para evitar registros órfãos. A situação acadêmica pode ser Matriculada, Trancada ou Concluída.

## Fluxo

Visitante → páginas públicas → catálogo e conselho (leitura pública). Visitante cadastrado → Criar conta → Supabase Auth → confirmação de e-mail quando habilitada → área pessoal sem permissões administrativas. Administrador → autenticação Supabase → verificação e_admin() → dashboard ou módulo → consulta / formulário → validação → operação via SDK → políticas RLS e restrições do banco → mensagem de resultado.

## CRUDs e consultas

Os três módulos usam insert, select, update e delete do SDK. Pesquisa por nome com ILIKE, filtro por área ou formação, ordenação por nome ou data e paginação de seis registros via range. As opções de ordenação são predefinidas. Os formulários mantêm dados em caso de erro e exclusões exigem confirmação. A dashboard consulta registros para calcular indicadores; é dimensionada para a pequena base acadêmica inicial (para grandes bases, adotar agregações SQL e paginação das consultas de indicadores).

## Segurança

Supabase Auth autentica o usuário; a tabela de administradores autoriza o acesso de gestão. RLS bloqueia operações de escrita de usuários não autorizados e protege os registros de fadas. Cursos e mentoras são públicos para leitura. A função e_admin é SECURITY INVOKER, com search_path fixo e execução restrita. A política de leitura da tabela administradores permite que cada usuário autenticado consulte apenas seu próprio registro; não permite que ele se conceda privilégios. As entradas exibidas em HTML são escapadas, e as operações utilizam filtros do SDK em vez de SQL concatenado. Restrições no PostgreSQL validam campos e relações. Apenas a chave publicável fica no cliente. Não há senha padrão ou chave secreta no código.

## Limitações e verificação

Projeto acadêmico com dados fictícios, cadastro público de contas e acesso administrativo separado. O cadastro grava o nome apenas nos metadados de usuário e não cria registros de fadas nem concede privilégios. Teste da entrega de e-mails exige configuração do Supabase Auth. A publicação e o teste integrado dependem de um projeto Supabase real e de uma conta Vercel. Não é uma solução de produção com gestão de notas, frequência ou matrículas independentes.

## Boletim e validações

A tabela fadas contém user_id opcional, único e referenciado em auth.users, nota1, nota2, aulas e faltas. A média é (nota1 + nota2) / 2 quando ambas existem. Frequência = (aulas - faltas) / aulas × 100 quando aulas > 0. A secretaria lança dados pelo CRUD existente. A política RLS de SELECT permite à estudante consultar somente a linha vinculada ao seu ID; as políticas de escrita continuam exclusivas da administração. O código de conta não é senha nem concede acesso por si só. Validações no formulário e no banco: textos mínimos, curso único por nome sem distinção de maiúsculas, notas de 0 a 10, aulas e faltas inteiras de 0 a 1000 e faltas não superiores às aulas. O vínculo deve ser confirmado pela secretaria com a estudante correta. A prévia administrativa não muda permissões.
