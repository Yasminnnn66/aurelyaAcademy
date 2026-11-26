-- Execute uma única vez em um banco Aurelia já criado.
BEGIN;
ALTER TABLE public.fadas
 ADD COLUMN user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
 ADD COLUMN nota1 numeric(4,2) CHECK (nota1 BETWEEN 0 AND 10),
 ADD COLUMN nota2 numeric(4,2) CHECK (nota2 BETWEEN 0 AND 10),
 ADD COLUMN aulas integer NOT NULL DEFAULT 0 CHECK (aulas BETWEEN 0 AND 1000),
 ADD COLUMN faltas integer NOT NULL DEFAULT 0 CHECK (faltas BETWEEN 0 AND aulas),
 ADD CONSTRAINT fadas_textos_minimos CHECK (length(trim(nome)) >= 2 AND length(trim(especie)) >= 2 AND length(trim(reino)) >= 2 AND length(trim(afinidade)) >= 2);
ALTER TABLE public.cursos ADD CONSTRAINT cursos_textos_minimos CHECK (length(trim(nome)) >= 2 AND length(trim(area)) >= 2 AND length(trim(descricao)) >= 10);
ALTER TABLE public.mentoras ADD CONSTRAINT mentoras_textos_minimos CHECK (length(trim(nome)) >= 2 AND length(trim(especialidade)) >= 2 AND length(trim(reino)) >= 2);
CREATE UNIQUE INDEX cursos_nome_unico ON public.cursos (lower(trim(nome)));
CREATE POLICY estudante_propria_matricula ON public.fadas FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
-- Exemplos fictícios.
UPDATE public.fadas SET nota1=8.5,nota2=9.2,aulas=40,faltas=2 WHERE nome='Nympha Fernveil' AND nota1 IS NULL AND nota2 IS NULL AND aulas=0;
UPDATE public.fadas SET nota1=7.5,nota2=8.0,aulas=40,faltas=5 WHERE nome='Elowen Thistle' AND nota1 IS NULL AND nota2 IS NULL AND aulas=0;
UPDATE public.fadas SET nota1=9.0,nota2=9.5,aulas=40,faltas=1 WHERE nome='Liora Moonwhisper' AND nota1 IS NULL AND nota2 IS NULL AND aulas=0;
COMMIT;
