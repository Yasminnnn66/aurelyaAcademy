-- Para instalações existentes: revise e resolva duplicidades antes de executar.
-- Não exclui registros automaticamente.
CREATE UNIQUE INDEX fadas_cadastro_unico ON public.fadas (
    lower(regexp_replace(trim(nome), ' +', ' ', 'g')),
    lower(trim(especie)),
    lower(trim(reino)),
    lower(trim(afinidade)),
    curso_id
);
