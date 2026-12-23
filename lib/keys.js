// One id per post, identical whether it arrives through the API or a CSV export.
export function instagramKey(permalink, id) {
  const code = permalink?.match(/instagram\.com\/(?:[^/]+\/)?(?:p|reel|reels|tv)\/([\w-]+)/)?.[1];
  return `ig:${code || id}`;
}
export const facebookKey = (id) => `fb:${/^[\d_]+$/.test(id) ? String(id).split("_").pop() : id}`;
