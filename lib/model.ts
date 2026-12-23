/**
 * `npm run model` data/model.json dosyasını doldurur, next.config.ts derlemede buraya yazar.
 * Boşken yapı koddan üretilir ve GLB yükleyicisi pakete girmez.
 */
export const MODEL_URL = process.env.MODEL_URL || null;
