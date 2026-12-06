CREATE TYPE "CustomerActivityType" AS ENUM ('LOGIN', 'PAGE_VIEW', 'CLICK');

CREATE TABLE "CustomerActivitySession" (
    "id" UUID NOT NULL,
    "userId" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "CustomerActivitySession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CustomerActivityEvent" (
    "id" TEXT NOT NULL,
    "eventType" "CustomerActivityType" NOT NULL,
    "userId" TEXT,
    "sessionId" UUID,
    "path" VARCHAR(200) NOT NULL,
    "target" VARCHAR(100),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CustomerActivityEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "CustomerActivitySession_startedAt_idx" ON "CustomerActivitySession"("startedAt");
CREATE INDEX "CustomerActivitySession_userId_startedAt_idx" ON "CustomerActivitySession"("userId", "startedAt");
CREATE INDEX "CustomerActivityEvent_eventType_createdAt_idx" ON "CustomerActivityEvent"("eventType", "createdAt");
CREATE INDEX "CustomerActivityEvent_userId_createdAt_idx" ON "CustomerActivityEvent"("userId", "createdAt");
CREATE INDEX "CustomerActivityEvent_sessionId_createdAt_idx" ON "CustomerActivityEvent"("sessionId", "createdAt");

ALTER TABLE "CustomerActivitySession" ADD CONSTRAINT "CustomerActivitySession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CustomerActivityEvent" ADD CONSTRAINT "CustomerActivityEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CustomerActivityEvent" ADD CONSTRAINT "CustomerActivityEvent_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "CustomerActivitySession"("id") ON DELETE SET NULL ON UPDATE CASCADE;
