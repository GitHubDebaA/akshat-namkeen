ALTER TABLE "CustomerActivitySession"
  ADD COLUMN "locationCity" VARCHAR(100),
  ADD COLUMN "locationRegion" VARCHAR(100),
  ADD COLUMN "locationCountry" VARCHAR(100),
  ADD COLUMN "locationCountryCode" VARCHAR(2),
  ADD COLUMN "latitude" DOUBLE PRECISION,
  ADD COLUMN "longitude" DOUBLE PRECISION;
