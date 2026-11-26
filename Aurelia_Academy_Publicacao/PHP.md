# Adequação PHP + PostgreSQL — versão de teste

Preserva o visual e a autenticação existente do Supabase. A interface envia GET para consultas e POST para cadastro, edição e exclusão. O PHP recebe pela superglobal correspondente, valida, conecta com PDO, executa SQL e retorna JSON. `src/main.js` não consulta mais tabelas via SDK. A autenticação continua no SDK Supabase Auth; o token é validado pelo PHP antes de aplicar o papel de banco. As políticas RLS existentes continuam ativas.

## Arquivos
- `api/dados.php`: recebe as requisições e seleciona a operação.
- `php/conexao.php`: PDO, prepare, bindValue, execute, fetch.
- `php/autenticacao.php`: validação de identidade, papel e acesso.
- `php/registros.php`: SELECT, INSERT, UPDATE, DELETE, LIKE, ORDER BY, LIMIT, OFFSET e validações.
- `src/api.js`: envia os formulários com GET/POST.
- `api/saude.php`: verifica a disponibilidade de PHP e suas extensões.

## Configuração pendente
Usar um login de banco dedicado, sem privilégios administrativos, capaz de assumir somente anon e authenticated. Não usar a conta postgres nem publicar sua senha. Preencher DB_DSN (PDO pgsql, pooler session mode, porta 5432, sslmode=require), DB_USER e DB_PASSWORD como variáveis privadas da hospedagem. Preservar as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY. A aplicação usa prepared statements nativos; não use a porta de transaction pooling sem revisar a compatibilidade.

O runtime vercel-php@0.9.0 é mantido pela comunidade. Primeiro testar o runtime e a conexão em preview, depois os três CRUDs, papéis de acesso, pesquisa e paginação. Não publicar em produção antes de testar. A versão atual usa escape HTML no JavaScript porque a interface recebe JSON, e não HTML renderizado pelo PHP. O requisito de htmlspecialchars em páginas PHP deve ser alinhado à escolha de interface. A Parte 2 só será concluída com evidências da versão PHP validada.

Não é necessário reaplicar o schema ao banco existente.
