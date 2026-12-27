/** What identifies the shop. To make the site yours, follow README.md in this folder. */
export const shop = {
  name: 'Coffee Shop',
  welcomeText: 'Sign in to see the menu and place your order.',
  /** What the shop calls its list of products, and the bag. No other text may use these words: they would stay behind. */
  productsName: 'Menu',
  bagName: 'My bag',
  // Written this way because vite.config.ts reads this file too, and cannot import a picture.
  picture: new URL('./picture.webp', import.meta.url).href,
}
