CREATE TYPE "Papel" AS ENUM ('ADMIN', 'APRESENTADOR', 'MODERADOR');
CREATE TABLE "Usuario" (
  "id" TEXT PRIMARY KEY, "email" TEXT NOT NULL, "senhaHash" TEXT NOT NULL,
  "totp" TEXT NOT NULL, "papel" "Papel" NOT NULL);
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");
CREATE TABLE "Programa" (
  "id" TEXT PRIMARY KEY, "titulo" TEXT NOT NULL, "descricao" TEXT NOT NULL,
  "starts_at" TIMESTAMP(3) NOT NULL);
CREATE INDEX "Programa_starts_at_idx" ON "Programa"("starts_at");
CREATE TABLE "PedidoOracao" (
  "id" TEXT PRIMARY KEY, "nome" TEXT NOT NULL, "contato" TEXT,
  "pedido" TEXT NOT NULL, "status" TEXT NOT NULL DEFAULT 'novo',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "PedidoOracao_status_created_at_idx"
  ON "PedidoOracao"("status", "created_at");
