/*
  Warnings:

  - A unique constraint covering the columns `[approvalId]` on the table `Refund` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Refund" ADD COLUMN     "approvalId" UUID;

-- CreateIndex
CREATE UNIQUE INDEX "Refund_approvalId_key" ON "Refund"("approvalId");

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_approvalId_fkey" FOREIGN KEY ("approvalId") REFERENCES "Approval"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
