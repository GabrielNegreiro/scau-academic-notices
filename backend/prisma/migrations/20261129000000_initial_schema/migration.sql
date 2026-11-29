-- CreateEnum
CREATE TYPE "PerfilUsuario" AS ENUM ('ALUNO', 'SETOR');

-- CreateEnum
CREATE TYPE "StatusAviso" AS ENUM ('RASCUNHO', 'PUBLICADO', 'ARQUIVADO');

-- CreateTable
CREATE TABLE "setores" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "sigla" VARCHAR(20) NOT NULL,
    "descricao" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "setores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "descricao" TEXT,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "categorias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "nome" VARCHAR(150) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "senha_hash" VARCHAR(255) NOT NULL,
    "perfil" "PerfilUsuario" NOT NULL,
    "matricula" VARCHAR(30),
    "setor_id" UUID,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "avisos" (
    "id" UUID NOT NULL,
    "titulo" VARCHAR(200) NOT NULL,
    "conteudo" TEXT NOT NULL,
    "status" "StatusAviso" NOT NULL DEFAULT 'RASCUNHO',
    "setor_id" UUID NOT NULL,
    "categoria_id" UUID NOT NULL,
    "autor_id" UUID NOT NULL,
    "data_publicacao" TIMESTAMPTZ(3),
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizado_em" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "avisos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "setores_sigla_key" ON "setores"("sigla");
CREATE UNIQUE INDEX "categorias_nome_key" ON "categorias"("nome");
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");
CREATE UNIQUE INDEX "usuarios_matricula_key" ON "usuarios"("matricula");
CREATE INDEX "usuarios_perfil_idx" ON "usuarios"("perfil");
CREATE INDEX "usuarios_setor_id_idx" ON "usuarios"("setor_id");
CREATE INDEX "avisos_status_data_publicacao_idx" ON "avisos"("status", "data_publicacao");
CREATE INDEX "avisos_setor_id_status_idx" ON "avisos"("setor_id", "status");
CREATE INDEX "avisos_categoria_id_idx" ON "avisos"("categoria_id");
CREATE INDEX "avisos_autor_id_idx" ON "avisos"("autor_id");

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_setor_id_fkey"
FOREIGN KEY ("setor_id") REFERENCES "setores"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "avisos" ADD CONSTRAINT "avisos_setor_id_fkey"
FOREIGN KEY ("setor_id") REFERENCES "setores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "avisos" ADD CONSTRAINT "avisos_categoria_id_fkey"
FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "avisos" ADD CONSTRAINT "avisos_autor_id_fkey"
FOREIGN KEY ("autor_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

