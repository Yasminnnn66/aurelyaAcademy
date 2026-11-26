# Aurelia Academy 3.0 — Portal online

Universidade fictícia de fadas, com estética fairytale night. Esta versão substitui PHP/MySQL por JavaScript (Vite) e PostgreSQL (Supabase). O site pode ser hospedado na Vercel, sem XAMPP.

> Atenção acadêmica: o enunciado original pede PHP, MySQL e PDO. Esta migração não cumpre esses requisitos específicos. Confirme a autorização do professor; a versão 2.0 em PHP continua separada.

## Publicação já configurada

O banco de dados `aurelia-academy` já foi criado, com as quatro tabelas e os dados iniciais. O projeto Vercel `aurelia-academy` foi vinculado ao repositório `Yasminnnn66/aurelyaAcademy`, com as variáveis de ambiente publicáveis configuradas. Não execute novamente o schema no banco existente. O site está publicado em https://aurelia-academy-five.vercel.app. A Vercel usa o diretório Aurelia_Academy_Publicacao. Falta autorizar o primeiro administrador e testar a confirmação de e-mail e o CRUD completo.

## 1. Configurar o Supabase (para uma nova instalação)

1. Crie um projeto novo no Supabase. Use um projeto dedicado para não misturar dados de outras aplicações.
2. Abra SQL Editor e execute todo o arquivo `supabase/schema.sql` uma única vez. Ele cria as tabelas, relações, políticas de acesso e dados fictícios iniciais (6 cursos, 10 fadas, 8 mentoras).
3. Em Authentication > Users, crie um usuário com seu e-mail e uma senha forte. Confirme o e-mail conforme necessário. Mantenha o cadastro público por e-mail habilitado para a tela Criar conta. Preserve a confirmação de e-mail e configure um provedor SMTP autorizado para envio a novos usuários.
4. Edite o e-mail de exemplo em `supabase/autorizar_admin.sql` e execute o script. Isso autoriza apenas esse usuário a gerenciar a secretaria. Não compartilhe a senha.
5. Em Project Settings / API ou Connect, copie a URL do projeto e a chave **publishable** (ou a chave legada `anon`). Nunca use a chave secret/service_role no frontend.

## 2. Testar localmente (opcional)

Com Node.js 22+ instalado, abra a pasta deste projeto:

```bash
npm install
```

Crie `.env.local` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. Depois:

```bash
npm run dev
```

Abra o endereço que o Vite mostrar. Sem as variáveis, a página pública apresenta uma prévia de exemplo; a secretaria não funciona até conectar o banco.

## 3. Publicar na Vercel

1. Crie um repositório no GitHub e envie o conteúdo desta pasta (não envie `.env.local` nem `node_modules`).
2. Na Vercel, New Project > Import Git Repository. Selecione o repositório e o preset Vite.
3. Em Environment Variables, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`, com os valores do Supabase.
4. Deploy. O projeto usa rotas por hash, então não precisa de regras de redirecionamento. Se alterar as variáveis depois, faça novo deploy.
5. No Supabase, ajuste Authentication > URL Configuration > Site URL para a URL final da Vercel. Adicione também a URL base às Redirect URLs. Configure o serviço SMTP se necessário. Teste o cadastro, a confirmação do e-mail e o login.

## 4. Verificar após a publicação

- Abra a página inicial, A Academia, Formações, Campus e Mentoras sem login.
- Verifique que o portal exige login e que um usuário sem autorização não acessa a secretaria.
- Entre com o administrador. Confira os indicadores e teste criar, pesquisar, filtrar, ordenar, editar e excluir registros nos três módulos.
- Teste excluir um curso com fadas ou mentoras vinculadas: deve ser impedido pelo banco.
- Teste os filtros e paginação; a página deve mostrar seis registros por vez.
- Teste o acesso em celular e a saída da sessão.

## Estrutura

- `index.html`: página base.
- `src/main.js`: navegação, telas, login, dashboard e CRUDs.
- `src/supabase.js`: cliente Supabase.
- `src/style.css`: identidade visual responsiva.
- `public/img/`: ilustrações vetoriais da versão anterior.
- `supabase/`: SQL de instalação e autorização.
- `vercel.json`: configuração de hospedagem.

## Escopo

A secretaria é administrativa. Novos usuários podem criar conta com nome, e-mail e senha e acessar uma área pessoal de visitante. Isso não equivale a uma matrícula, nem concede acesso a registros acadêmicos. O nome é metadado de exibição, não autorização. Há boletim e frequência; não há pagamentos. Os registros iniciais são fictícios. O sistema utiliza RLS e autorização no banco, não apenas ocultação de telas. O pacote não contém senhas ou chaves secretas.

## Portal da estudante e demonstração

A conta comum recebe um código UUID no portal. A secretaria copia esse código para o campo opcional Código da conta no CRUD Fadas, associando a matrícula à conta correta. A estudante consulta apenas sua matrícula, duas notas, média, faltas e frequência; não pode editar. A secretaria pode usar o botão Boletim na lista de fadas para demonstrar a área sem sair da conta administrativa. Três estudantes fictícias têm notas e frequência de exemplo. Para uma instalação existente anterior a esta versão, execute uma única vez `supabase/atualizacao_portal.sql`; em uma instalação nova, execute somente `schema.sql`.

## Confirmação de e-mail

Em Authentication > URL Configuration, defina Site URL como `https://aurelia-academy-five.vercel.app/`. Autorize essa URL e a URL fixa de teste `https://aurelia-academy-git-adequacao-php-nathgamer36-3733.vercel.app/` em Redirect URLs. O cadastro e o botão Reenviar confirmação usam o endereço fixo da respectiva versão. Links expirados direcionam para o formulário de reenvio; o intervalo de 60 segundos da interface não elimina os limites de envio impostos pelo Supabase. O envio para destinatários externos pode exigir SMTP próprio. A confirmação continua obrigatória.

## PHP para estudo

`php/conexao.php` cria o PDO e executa SQL com `prepare`, `bindValue` e `execute`. `php/registros.php` valida os campos e contém INSERT/UPDATE explícitos para cada entidade, além da pesquisa, filtros, ordenação, paginação e exclusão. `api/dados.php` recebe GET/POST; `php/autenticacao.php` verifica a sessão no Supabase e restringe as permissões no PostgreSQL. As partes de autenticação e transação foram preservadas por segurança.
