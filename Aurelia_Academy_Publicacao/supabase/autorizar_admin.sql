-- Primeiro crie o usuário em Authentication > Users > Add user.
-- Substitua o e-mail abaixo pelo e-mail criado. Execute no SQL Editor.
INSERT INTO public.administradores (user_id)
SELECT id FROM auth.users WHERE email = 'SEU_EMAIL_AQUI'
ON CONFLICT DO NOTHING;
-- Verifique se a autorização foi aplicada:
SELECT u.email FROM public.administradores a JOIN auth.users u ON u.id = a.user_id;
