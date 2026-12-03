ALTER TYPE "PerfilUsuario" ADD VALUE 'ADMIN';

ALTER TABLE "setores" ADD COLUMN "ativo" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "usuarios"
  ADD COLUMN "ativo" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "deve_alterar_senha" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "versao_sessao" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "usuarios_email_normalizado_key" ON "usuarios" (lower("email"));
CREATE INDEX "usuarios_perfil_ativo_idx" ON "usuarios" ("perfil", "ativo");
CREATE INDEX "setores_ativo_nome_idx" ON "setores" ("ativo", "nome");
