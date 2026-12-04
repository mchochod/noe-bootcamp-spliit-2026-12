-- AlterTable
ALTER TABLE "Group" ADD COLUMN     "previousGroupId" TEXT;

-- AddForeignKey
ALTER TABLE "Group" ADD CONSTRAINT "Group_previousGroupId_fkey" FOREIGN KEY ("previousGroupId") REFERENCES "Group"("id") ON DELETE SET NULL ON UPDATE CASCADE;

