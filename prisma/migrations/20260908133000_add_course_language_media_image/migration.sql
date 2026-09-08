-- Preserve existing system image paths while allowing uploaded MediaAsset flags.
ALTER TABLE "course_languages"
    ALTER COLUMN "imagePath" DROP NOT NULL,
    ADD COLUMN "imageMediaAssetId" UUID;

CREATE INDEX "course_languages_image_media_asset_id_idx"
    ON "course_languages"("imageMediaAssetId");

ALTER TABLE "course_languages"
    ADD CONSTRAINT "course_languages_imageMediaAssetId_fkey"
    FOREIGN KEY ("imageMediaAssetId") REFERENCES "media_assets"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
