-- Nálepka u vlastní události (id z public/nalepky, např. "zubar").
-- null = aplikace ji vybere sama podle názvu události.
alter table events add column sticker text;
