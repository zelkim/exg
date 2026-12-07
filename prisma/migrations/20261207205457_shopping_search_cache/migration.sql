-- CreateTable
CREATE TABLE "ShoppingSearchCache" (
    "query" TEXT NOT NULL,
    "results" JSONB NOT NULL,
    "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShoppingSearchCache_pkey" PRIMARY KEY ("query")
);

-- CreateIndex
CREATE INDEX "ShoppingSearchCache_fetchedAt_idx" ON "ShoppingSearchCache"("fetchedAt");
