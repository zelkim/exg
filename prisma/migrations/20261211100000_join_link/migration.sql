
-- CreateEnum
CREATE TYPE "JoinMethod" AS ENUM ('OWNER', 'EMAIL', 'LINK');

-- AlterTable
ALTER TABLE "Group" ADD COLUMN     "joinToken" TEXT;

-- AlterTable
ALTER TABLE "Membership" ADD COLUMN     "joinedVia" "JoinMethod";

-- CreateIndex
CREATE UNIQUE INDEX "Group_joinToken_key" ON "Group"("joinToken");
