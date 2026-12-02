// Public files live under the GitHub Pages base (/Portfolio/), so never link them with a bare leading slash.
export const asset = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, '');
