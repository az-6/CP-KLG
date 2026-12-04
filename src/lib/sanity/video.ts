/** Kolom GROQ untuk objek `videoFile`: URL dan mime diambil langsung dari aset. */
export const VIDEO_PROJECTION = `
  "url": asset->url,
  "mimeType": asset->mimeType,
  title,
  caption,
  titleEn,
  captionEn,
  poster
`;
