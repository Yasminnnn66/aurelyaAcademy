-- Exemplo para NOVA instalação. Não executar no projeto já configurado.
-- Substitua a senha no SQL Editor por uma senha forte; não a salve no Git.
CREATE ROLE aurelia_php LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS PASSWORD 'SUBSTITUIR_NO_PAINEL';
GRANT anon, authenticated TO aurelia_php;
-- Não conceda acesso direto às tabelas nem associação ao papel postgres.
