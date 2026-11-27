# Evidências de testes — 26/11/2026

Código de referência d2f9ba13. Testes SQL no PostgreSQL real do projeto, com papel authenticated e identidade administrativa, em uma transação revertida. Não são capturas de interface.

| Teste | Esperado | Obtido | Resultado |
|---|---|---|---|
| 01 Cadastro curso | 1 registro | Registros encontrados: 1 | PASSOU |
| 02 Cadastro fada | 1 registro com FK válida | Registros encontrados: 1 | PASSOU |
| 03 Edição | Nota 9.50 | Nota: 9.50 | PASSOU |
| 04 Exclusão | 0 registros | Registros encontrados: 0 | PASSOU |
| 05 Pesquisa/paginação | 1 resultado; página 2 com 5 linhas | Pesquisa: 1; página 2: 5 | PASSOU |
| 06 Dado inválido | 23514, nota 11 rejeitada | 23514 | PASSOU |
| Extra FK | 23503, exclusão bloqueada | 23503 | PASSOU |

Após rollback: cursos 6, fadas 10, mentoras 8, temporários 0. Os IDs temporários foram explícitos, sem consumir a sequência.

## Evidência HTTP
Preview dpl_B6utZunpEi95VSaySP9kCryCD2qx: / e /auth/confirm e /auth/auth-code-error retornaram 200 HTML; catálogo retornou 200 JSON com 6 cursos; conselho retornou 200 JSON com 8 mentoras; dashboard sem sessão retornou 403 JSON. A autora confirmou que o e-mail funcionou. Não houve teste de reenvio real automatizado.

## Roteiro para evidência de interface
1. Secretaria > Cursos > Novo cadastro: Curso Teste, área Teste, descrição com mais de 10 caracteres. Capture sucesso.
2. Fadas > Novo cadastro: Fada Teste, espécie, reino, afinidade, Curso Teste, status Matriculada, 20 aulas, 2 faltas. Capture sucesso.
3. Edite a fada: nota1 9,5 (use o separador aceito pelo campo). Capture boletim.
4. Exclua a fada, confirme; exclua o curso temporário. Capture listagem.
5. Pesquise por parte do nome, filtre e avance página. Capture resultado.
6. Tente nota 11 ou faltas > aulas; capture erro e verifique que não gravou.
Não publique senhas, e-mails reais, tokens ou códigos de conta nas capturas. Os resultados de interface devem ser preenchidos após executar cada teste.

## Consulta de conta — teste de banco adicional

Em transação revertida: a consulta por UUID confirmado retornou uma linha para administrador; UUID inexistente retornou zero; identidade comum recebeu 42501; anon não tem USAGE no schema privado; authenticated não tem SELECT direto em auth.users. Nenhum dado pessoal foi exportado. Teste visual de preenchimento ainda pendente.

## Resultado acadêmico e grimório

Testes unitários das funções de cálculo: média 7 e frequência 75 = aprovada; 6,99 e 5 com frequência suficiente = exame; 4,99 = reprovada; frequência 74,99 com média 9 = reprovada; nota ou frequência ausente = aguardando avaliações; trancada = não avaliada; concluída com média 9 e frequência 100 = aprovada. Média de 10 e 7,97 = 8,99; média com nota nula = nula; média 6,99 e 7 = 7,00. Testes executados no código das funções. Teste visual autenticado no navegador ainda pendente.

## Cadastro guiado

Verificar no navegador: novo cadastro exige escolha de espécie, reino, afinidade e curso; edição preserva a opção existente; mentoras selecionam reino; cursos selecionam área; notas com mais de duas casas ou fora de 0–10 e faltas acima de aulas são rejeitadas. PHP rejeita valores fora das listas mesmo em requisições manipuladas. Conferir totais e gráficos do dashboard. Testes visuais e autenticados pendentes.

## Testes de validação de nomes

A regra JavaScript foi testada com 13 exemplos: nomes com espaços e acentos, espaços repetidos, nomes de cursos, espaços isolados, tabulações, números, símbolos e emoji. Todos os resultados esperados passaram. Verificar também o envio pelo PHP e a exclusão de curso vinculado no navegador autenticado; a chave estrangeira já impede essa exclusão. A criação de conta tem validação de nome no formulário, não uma nova restrição na tabela de autenticação.

## Cadastro único de fadas

Teste SQL em transação revertida: INSERT idêntico e INSERT com capitalização/espaços diferentes rejeitados (23505); INSERT com nome diferente permitido; UPDATE de notas permitido; UPDATE que criaria duplicidade rejeitado. A base ficou com 74 registros após remover exclusivamente a duplicidade autorizada (ID 79), preservando ID 78. Nenhum registro de teste permaneceu. Conferir mensagem do PHP no navegador autenticado.
