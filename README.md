# Rádio Web A Voz do que Clama

Plataforma de rádio online da Igreja Internacional A Voz do que Clama. Reúne transmissão 24 horas com programação automática, entrada ao vivo do estúdio, chat moderado, participação de ouvintes por voz e pedidos de oração.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Liquidsoap](https://img.shields.io/badge/Liquidsoap-2.4-1F6FEB)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

## Sumário

- [Funcionalidades](#funcionalidades)
- [Arquitetura](#arquitetura)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Execução local](#execução-local)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Áudios e programação](#áudios-e-programação)
- [Transmissão ao vivo](#transmissão-ao-vivo)
- [Painel e API](#painel-e-api)
- [Publicação em produção](#publicação-em-produção)
- [Segurança](#segurança)
- [Pendências de conteúdo](#pendências-de-conteúdo)

## Funcionalidades

**Para o ouvinte**

- Player fixo em todas as páginas, em MP3 com alternativa em HLS
- Chat ao vivo, com publicação após moderação
- Pedido para falar no ar direto do navegador, via WebRTC
- Envio de pedidos de oração, com consentimento LGPD
- Agenda de programação e atalho para o WhatsApp

**Para a equipe**

- Painel com login por senha e código de autenticador (TOTP)
- Aprovação ou rejeição de mensagens do chat
- Fila de ligações, com um ouvinte no ar por vez
- Programação automática com músicas, vinhetas, pregações e hora certa
- Retorno à programação automática após 20 segundos de silêncio no ao vivo

## Arquitetura

```mermaid
flowchart LR
  E[Estúdio: BUTT ou OBS] -->|porta 8005| L[Liquidsoap]
  A[(audio/)] --> L
  L --> I[Icecast]
  I --> H[FFmpeg / HLS]
  O[Ouvinte] --> N[Nginx]
  N --> W[Site: Next.js]
  N --> P[API: NestJS]
  N --> I
  N --> H
  P --> D[(PostgreSQL)]
  P --> R[(Redis)]
  O <-.->|voz| T[TURN: coturn]
```

| Serviço | Função |
|---|---|
| `nginx` | Entrada HTTP/HTTPS e proxy para os demais serviços |
| `web` | Site e painel, em Next.js e Tailwind CSS |
| `api` | API REST, chat e sinalização das ligações, em NestJS e Socket.IO |
| `liquidsoap` | Programação automática e entrada ao vivo |
| `icecast` | Distribuição do áudio em MP3 |
| `hls` | Conversão do áudio para HLS com FFmpeg |
| `turn` | Apoio às ligações de voz em redes restritas |
| `postgres` | Usuários, programação e pedidos de oração |
| `redis` | Histórico do chat e limites de uso |
| `kuma` | Monitoramento, com Uptime Kuma |

## Estrutura do projeto

```text
.
├── api/                      API, chat e banco de dados (Prisma)
├── audio/                    Acervo da rádio (os áudios não são versionados)
├── infra/                    Nginx, Icecast e Liquidsoap
├── scripts/                  Normalização de áudio
├── web/                      Site e painel
├── docker-compose.yml        Serviços de produção
└── docker-compose.local.yml  Ajustes para teste local
```

## Execução local

**Pré-requisitos:** Git e Docker com Docker Compose 2.24.4 ou superior.

1. Clone o repositório:

   ```bash
   git clone https://github.com/diamondprimedevop/Web-radio---Igreja-a-Voz-do-que-Clama.git radio
   cd radio
   ```

2. Crie o arquivo de configuração e preencha os valores:

   ```bash
   cp .env.exemplo .env
   openssl rand -hex 24   # gere um valor diferente para cada senha
   ```

3. Adicione músicas autorizadas em `audio/musicas` e o arquivo obrigatório `audio/emergencia.mp3`.

4. Suba os serviços:

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build \
     postgres redis icecast liquidsoap hls api web nginx
   ```

5. Acesse <http://localhost:8080>.

6. Crie o primeiro administrador, com senha de 12 caracteres ou mais:

   ```bash
   docker compose exec api npm run criar-admin -- email@exemplo.org "sua-senha-longa"
   ```

   Cadastre a chave exibida em um aplicativo autenticador e entre em <http://localhost:8080/painel>.

> [!NOTE]
> O comando acima não inicia o servidor TURN. Teste as ligações de voz no servidor, com HTTPS.

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `DOMINIO` | Domínio público da rádio, sem `https://` |
| `IP_PUBLICO` | IP público do servidor, usado pelo TURN |
| `POSTGRES_PASSWORD` | Senha do banco, somente letras e números |
| `ICECAST_SOURCE_PASSWORD` | Senha entre Liquidsoap e Icecast |
| `ICECAST_ADMIN_PASSWORD` | Senha administrativa do Icecast |
| `HARBOR_PASSWORD` | Senha da entrada ao vivo do estúdio |
| `JWT_SECRET` | Chave de assinatura das sessões do painel |
| `TURN_SECRET` | Chave das credenciais temporárias do TURN |
| `WHATSAPP` | Número com DDI e DDD, somente dígitos |

O número do WhatsApp é incorporado na construção do site. Ao alterá-lo, execute `docker compose up -d --build web`.

## Áudios e programação

| Caminho | Uso |
|---|---|
| `audio/musicas/` | Programação musical, em ordem aleatória |
| `audio/pregacoes/` | Pregações, das 6h às 7h e das 22h às 23h |
| `audio/vinhetas/` | Uma vinheta a cada quatro músicas |
| `audio/horas/` | Hora certa, de `0.mp3` a `23.mp3` |
| `audio/emergencia.mp3` | Reserva para o ar não ficar mudo (obrigatório) |

Os horários seguem o relógio do contêiner `liquidsoap`. O fuso não está definido no Compose, portanto confira-o antes de publicar.

Para padronizar o volume dos arquivos, com FFmpeg instalado:

```bash
sh scripts/normalizar.sh pasta_original audio/musicas
```

Utilize somente conteúdo próprio ou com autorização de transmissão.

## Transmissão ao vivo

Configure o BUTT, o OBS ou outro programa compatível com Icecast:

| Campo | Valor |
|---|---|
| Servidor | Endereço do servidor da rádio |
| Porta | `8005` |
| Ponto de montagem | `ao_vivo` |
| Usuário | `source` |
| Senha | Valor de `HARBOR_PASSWORD` |

O sinal ao vivo assume a transmissão ao conectar. Quando é encerrado ou fica em silêncio por 20 segundos, a programação automática retorna.

## Painel e API

O painel, em `/painel`, concentra a moderação do chat e o atendimento das ligações. O cadastro da programação e a consulta aos pedidos de oração estão disponíveis somente pela API.

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `POST` | `/api/login` | Público | Autentica com `email`, `senha` e `codigo` |
| `GET` | `/api/agora` | Público | Faixa atual e número de ouvintes |
| `GET` | `/api/programacao` | Público | Próximos programas |
| `POST` | `/api/programacao` | Equipe | Cadastra `titulo`, `descricao` e `startsAt` |
| `POST` | `/api/oracao` | Público | Registra um pedido de oração |
| `GET` | `/api/oracao` | Equipe | Lista os 100 pedidos mais recentes |

Rotas da equipe exigem o cabeçalho `Authorization: Bearer <token>`. A sessão dura 8 horas.

## Publicação em produção

1. Aponte o domínio para o servidor e libere as portas:

   | Porta | Protocolo | Uso |
   |---|---|---|
   | 80 e 443 | TCP | Site |
   | 8005 | TCP | Entrada ao vivo, de preferência restrita ao IP do estúdio |
   | 3478 | TCP e UDP | STUN e TURN |
   | 49160 a 49200 | UDP | Áudio das ligações |

2. Clone o projeto em `~/radio`, preencha o `.env` e adicione os áudios.

3. Emita o certificado antes de iniciar o Nginx:

   ```bash
   sudo certbot certonly --standalone -d radio.seudominio.com.br
   ```

   A renovação nesse modo também precisa da porta 80 livre. Programe a parada e o retorno do `nginx` durante o processo.

4. Inicie a plataforma com `docker compose up -d --build` e crie o administrador.

### Deploy automático

A cada push na `main`, o GitHub Actions confere os tipos da API, compila o site e atualiza o servidor por SSH. O fluxo usa o usuário `ubuntu` e a pasta `~/radio`.

Cadastre os segredos em **Settings > Secrets and variables > Actions**:

| Segredo | Conteúdo |
|---|---|
| `SSH_KEY` | Chave privada exclusiva para deploy |
| `HOST` | IP ou domínio do servidor |

Sem esses segredos, a etapa de publicação falha. Para builds previsíveis, execute `npm install` em `api` e `web` e versione os arquivos `package-lock.json`.

### Operação

```bash
docker compose ps                     # estado dos serviços
docker compose logs -f liquidsoap     # registros da programação
docker compose exec postgres pg_dump -U radio radio > backup.sql
ssh -L 3001:localhost:3001 ubuntu@SEU_SERVIDOR   # Uptime Kuma em localhost:3001
```

O backup contém dados pessoais. Guarde-o em local protegido e fora do repositório.

## Segurança

- Senhas armazenadas com Argon2id e segundo fator obrigatório no painel
- Limite de tentativas no login, no chat e nos pedidos de oração
- Credenciais do TURN válidas por uma hora
- Banco, Redis e Icecast sem portas publicadas para a internet
- Arquivo `.env` fora do controle de versão

Nunca publique o `.env`, chaves privadas ou backups. Se uma credencial vazar, substitua-a imediatamente.

## Pendências de conteúdo

- [ ] Textos das páginas Pregações, Sobre, Contato, Contribua e Privacidade
- [ ] Domínio, IP, WhatsApp e senhas no `.env` do servidor
- [ ] Músicas, pregações, vinhetas, hora certa e áudio de emergência
- [ ] Segredos do deploy automático
