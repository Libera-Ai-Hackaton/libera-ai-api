INSERT INTO usuarios (
    nome,
    email,
    senha_hash,
    perfil,
    criado_em,
    ativo,
    deve_trocar_senha
)
VALUES (
    'Admin',
    'admin@teste.com',
    '$argon2id$v=19$m=65536,t=3,p=4$IMJCcxTPxrUGWOmg+pzXUg$xkH8gqaNnhW6mZ9kznNBfBwWsXA47UE6xbMYLR1souA',
    'ADMIN',
    NOW(),
    TRUE,
    FALSE
);