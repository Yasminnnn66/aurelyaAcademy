-- Consulta limitada de conta confirmada, exclusiva da secretaria.
CREATE SCHEMA IF NOT EXISTS aurelia_private;
REVOKE ALL ON SCHEMA aurelia_private FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA aurelia_private TO authenticated;
CREATE OR REPLACE FUNCTION aurelia_private.buscar_conta(codigo uuid)
RETURNS TABLE(nome text, email text, matricula integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.administradores a WHERE a.user_id = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Acesso reservado à secretaria.' USING ERRCODE = '42501';
    END IF;
    RETURN QUERY
    SELECT left(trim(coalesce(u.raw_user_meta_data->>'nome', '')),100),
           u.email::text, f.id
    FROM auth.users u
    LEFT JOIN public.fadas f ON f.user_id = u.id
    WHERE u.id = codigo AND u.email_confirmed_at IS NOT NULL;
END;
$$;
REVOKE ALL ON FUNCTION aurelia_private.buscar_conta(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION aurelia_private.buscar_conta(uuid) TO authenticated;
