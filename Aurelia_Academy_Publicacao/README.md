# Aurelia Academy — My Crazy University

Universidade fictícia de fadas, projeto acadêmico de Desenvolvimento Web. Autoria: Yasmin (Faculdade Senac, 2026). Tema fairytale night. A secretaria organiza estudantes, cursos e mentoras; o portal permite consultar matrícula, notas e frequência.

**Versão PHP + PDO + PostgreSQL.** HTML/CSS/JavaScript (Vite) compõem a interface; PHP recebe GET/POST e executa SQL via PDO; Supabase hospeda PostgreSQL e autenticação. Vercel hospeda a aplicação. PostgreSQL substitui MySQL por escolha do projeto; a entrada é index.html, não index.php. Esses desvios do enunciado original devem ser alinhados com o professor.

## Executar em nova instalação
1. Crie um projeto dedicado no Supabase. Execute `supabase/schema.sql` uma única vez no SQL Editor. Em banco existente, não reaplique o schema; `atualizacao_portal.sql` é apenas para instalações antigas sem os campos do boletim.
2. Em Authentication > Users, crie e confirme a conta administrativa. Ajuste o e-mail de exemplo em `supabase/autorizar_admin.sql` e execute. A conta comum não recebe autorização administrativa automaticamente.
3. Crie um login PostgreSQL dedicado, sem privilégios de administrador, sem BYPASSRLS e sem acesso direto às tabelas; conceda apenas associação aos papéis anon e authenticated (NOINHERIT). Defina a senha forte diretamente no painel SQL, nunca no Git. Exemplo em `supabase/login_php_exemplo.sql`.
4. Importe o repositório na Vercel com Root Directory `Aurelia_Academy_Publicacao`, framework Vite. Configure as variáveis:
   - VITE_SUPABASE_URL: URL do projeto Supabase.
   - VITE_SUPABASE_PUBLISHABLE_KEY: chave publicável.
   - DB_DSN: `pgsql:host=HOST_DO_SESSION_POOLER;port=5432;dbname=postgres;sslmode=require`.
   - DB_USER: usuário dedicado no formato indicado pelo Session Pooler (login.projeto).
   - DB_PASSWORD: senha do login dedicado.
   Use Session Pooler (porta 5432) para IPv4 e prepared statements nativos. Não use a conta postgres na aplicação. As três variáveis DB_* são privadas, sem prefixo VITE_. 
5. Deploy. O runtime PHP da comunidade é configurado em vercel.json. A build usa npm install e npm run build; a saída é dist. npm run dev sozinho não executa PHP. Para reproduzir a integração completa sem XAMPP, use a hospedagem configurada.
6. Authentication > URL Configuration: Site URL e Redirect URLs devem incluir o domínio fixo de produção e o domínio de preview autorizado. Para este projeto: https://aurelia-academy-five.vercel.app/ e https://aurelia-academy-git-adequacao-php-nathgamer36-3733.vercel.app/. Para outro domínio, ajuste confirmationUrl() em src/supabase.js. Configure SMTP autorizado se necessário. O reenvio tem intervalo de 60 s na interface e respeita os limites do serviço.
7. Abra o site, confira o catálogo, confirme o e-mail, entre como administradora, teste os CRUDs. A conta comum recebe um UUID para vincular à matrícula por meio da secretaria.

## Arquivos
- index.html: entrada; src/main.js: telas, formulários, dashboard e boletim; src/style.css: visual; public/img: imagens.
- src/api.js: envia GET/POST ao PHP; src/supabase.js: cliente de autenticação e URL de confirmação.
- api/dados.php: controlador, recebe $_GET/$_POST, autoriza, chama funções e retorna JSON.
- php/conexao.php: PDO e prepared statements; php/registros.php: validações e CRUDs; php/autenticacao.php: sessão e papéis.
- api/saude.php: diagnóstico do runtime; vercel.json: hospedagem.
- supabase/: SQL de criação, atualização, autorização e exemplo de login.
- DOCUMENTACAO.md: Parte 2, modelo lógico, regras, análise crítica e testes. TESTES.md: evidências de banco e roteiro de interface.

## Demonstração
A secretaria apresenta quatro indicadores (estudantes, formações, mentoras e reinos), distribuição por curso e situação. A base inicial contém 70 fadas fictícias (10 originais + 60 novas), 6 cursos, 8 mentoras e 7 reinos. A área de estudante só exibe sua própria matrícula quando vinculada. A prévia Boletim na secretaria permite demonstrar sem alterar permissões. O projeto não contém senhas, tokens ou chaves secretas. 

## Melhoria de desempenho e vínculo de matrícula

A versão atual fixa as funções Vercel em São Paulo (gru1), reutiliza catálogo/conselho por até 60 segundos na memória do navegador, limpa o cache após alterações e reaproveita as formações da listagem nos formulários. A ação `portal_inicial` reúne autorização e dados da primeira tela do portal em uma requisição. Para vincular uma estudante, cole o UUID em Registro de Fadas > Novo cadastro > Buscar conta: o PHP verifica se a conta está confirmada, retorna nome e e-mail para conferência e impede vínculo duplicado. Os dados acadêmicos e a confirmação do cadastro continuam sob responsabilidade da secretaria. A função SQL fica em schema privado; `schema.sql` já inclui a função. Em instalação anterior, aplique somente `consulta_conta.sql` (já aplicada no projeto publicado). Não há acesso direto do cliente à tabela auth.users.

## Base de demonstração ampliada

`supabase/estudantes_demonstracao.sql` insere 60 fadas fictícias com notas, presenças e situações variadas, sem criar contas de autenticação. Já está incluído no schema de nova instalação e aplicado ao banco publicado. O script não sobrescreve nomes existentes. O boletim continua individual; a secretaria deve conferir a identidade antes de vincular uma conta real a um registro, e não deve atribuir notas fictícias a uma pessoa real.

## Boletim e grimório pessoal

O resultado acadêmico é calculado em `src/boletim.js`, sem coluna extra no banco: média das duas notas arredondada a duas casas; frequência mínima de 75%; média a partir de 7,0 aprovada, de 5,0 a 6,99 em exame, abaixo de 5,0 reprovada. Frequência abaixo de 75% reprova. Sem duas notas ou aulas, aguarda avaliações; matrícula trancada não é avaliada. Resultado atual, não histórico de exame. O grimório descreve a afinidade e sugere técnicas e áreas de estudo de acordo com a formação, sem afirmar que foram dominadas. A descrição da formação vem do banco pelo PHP. As regras são fictícias, adotadas para o projeto.

## Cadastro guiado e painel de indicadores

Os campos tipo de fada, reino, afinidade mágica e área de curso têm opções fixas no formulário, verificadas novamente em PHP por `in_array`. Reino também é selecionado no cadastro de mentoras. A formação continua vindo do banco. Foram mantidos os valores existentes e não há restrição artificial entre espécie e afinidade. O dashboard usa barras horizontais (formações, afinidades e espécies), colunas (reinos), rosca (matrículas) e barra empilhada (resultado acadêmico), com números e legendas. Os gráficos usam HTML/CSS e JavaScript simples, sem biblioteca adicional; a mesma consulta PHP retorna as informações necessárias. As notas aceitam até duas casas decimais, de 0 a 10. Não foi necessária alteração de tabela.

## Validação de textos e exclusão

Nomes de fadas, cursos, mentoras e especialidades aceitam somente letras (incluindo acentos) e espaços entre palavras. Espaços nas extremidades são removidos e espaços repetidos entre palavras são reduzidos a um. Campos vazios, só com espaços, números ou símbolos são rejeitados. A descrição aceita pontuação e números, mas deve conter letras e ter de 10 a 2000 caracteres. A criação de conta verifica o nome no formulário; os CRUDs verificam no JavaScript e no PHP. O banco mantém a chave estrangeira que impede excluir cursos com fadas ou mentoras vinculadas; o PHP apresenta uma mensagem específica nesse caso.

### Cadastro duplicado de fadas

Novas instalações já incluem o índice `fadas_cadastro_unico` em `schema.sql`. Em instalações antigas, após revisar duplicidades, aplique `supabase/impedir_fadas_duplicadas.sql` uma única vez. O PHP informa quando nome, espécie, reino, afinidade e curso já existem na mesma combinação.
