# Aurelia Academy 3.0 — Portal online

Universidade fictícia de fadas, com estética fairytale night. Esta versão substitui PHP/MySQL por JavaScript (Vite) e PostgreSQL (Supabase). O site pode ser hospedado na Vercel, sem XAMPP.

> Atenção acadêmica: o enunciado original pede PHP, MySQL e PDO. Esta migração não cumpre esses requisitos específicos. Confirme a autorização do professor; a versão 2.0 em PHP continua separada.

## Publicação já configurada

O banco de dados `aurelia-academy` já foi criado, com as quatro tabelas e os dados iniciais. O projeto Vercel `aurelia-academy` foi vinculado ao repositório `Yasminnnn66/aurelyaAcademy`, com as variáveis de ambiente publicáveis configuradas. Não execute novamente o schema no banco existente. Envie o conteúdo desta pasta à raiz do repositório para iniciar o deploy. Falta criar e autorizar o usuário administrador e validar o site após a publicação.

## 1. Configurar o Supabase (para uma nova instalação)

1. Crie um projeto novo no Supabase. Use um projeto dedicado para não misturar dados de outras aplicações.
2. Abra SQL Editor e execute todo o arquivo `supabase/schema.sql` uma única vez. Ele cria as tabelas, relações, políticas de acesso e dados fictícios iniciais (6 cursos, 10 fadas, 8 mentoras).
3. Em Authentication > Users, crie um usuário com seu e-mail e uma senha forte. Confirme o e-mail conforme necessário. Desative o cadastro público em Authentication > Sign In / Providers se não for necessário.
4. Edite o e-mail de exemplo em `supabase/autorizar_admin.sql` e execute o script. Isso autoriza apenas esse usuário a gerenciar a secretaria. Não compartilhe a senha.
5. Em Project Settings / API ou Connect, copie a URL do projeto e a chave **publishable** (ou a chave legada `anon`). Nunca use a chave secret/service_role no frontend.

## 2. Testar localmente (opcional)

Com Node.js 20+ instalado, abra a pasta deste projeto:

```bash
npm install
```

Copie `.env.example` para `.env.local` e preencha as duas variáveis. Depois:

```bash
npm run dev
```

Abra o endereço que o Vite mostrar. Sem as variáveis, a página pública apresenta uma prévia de exemplo; a secretaria não funciona até conectar o banco.

## 3. Publicar na Vercel

1. Crie um repositório no GitHub e envie o conteúdo desta pasta (não envie `.env.local` nem `node_modules`).
2. Na Vercel, New Project > Import Git Repository. Selecione o repositório e o preset Vite.
3. Em Environment Variables, adicione `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`, com os valores do Supabase.
4. Deploy. O projeto usa rotas por hash, então não precisa de regras de redirecionamento. Se alterar as variáveis depois, faça novo deploy.
5. No Supabase, ajuste Authentication > URL Configuration > Site URL para a URL final da Vercel. Acesse o portal e faça login.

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

A secretaria é administrativa. Não há login individual de estudantes/mentoras, boletim, frequência ou pagamentos. Os registros iniciais são fictícios. O sistema utiliza RLS e autorização no banco, não apenas ocultação de telas. O pacote não contém senhas ou chaves secretas.
