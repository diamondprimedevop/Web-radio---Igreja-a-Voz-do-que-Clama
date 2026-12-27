# Rádio Web: A Voz do que Clama

## Testar no computador
1. `cp .env.exemplo .env` e troque as senhas (`openssl rand -hex 24`).
2. Coloque músicas autorizadas em `audio/musicas` e um aviso em `audio/emergencia.mp3` (obrigatório).
3. `docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build postgres redis icecast liquidsoap hls api web nginx`
4. Abra http://localhost:8080
5. Administrador: `docker compose exec api npm run criar-admin -- email@igreja.org "senha-com-12-ou-mais"`
   e cadastre a chave no autenticador. O painel fica em `/painel`.

As ligações de voz precisam do TURN e de HTTPS; teste-as no servidor.

## Publicar
Siga as etapas 3 e 8 do guia. Depois de `up`, o site fica em `https://SEU_DOMINIO`.
Antes do primeiro push para o deploy automático, faça `npm install` em `api` e `web`
e envie os `package-lock.json`.

## Falta preencher
- Textos entre colchetes em `web/app/{pregacoes,sobre,contato,contribua,privacidade}`
- Senhas, domínio, IP e WhatsApp no `.env`
- Áudios: músicas, pregações, vinhetas, `horas/0.mp3` a `23.mp3`, `emergencia.mp3`
