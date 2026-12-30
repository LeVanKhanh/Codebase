/** One text for all languages, or one for each. A language without its own gets the English one. */
export type ShopText = string | { en: string; [language: string]: string }

interface Shop {
  name: string
  welcomeText: ShopText
  productsName: ShopText
  bagName: ShopText
  languages: string[]
  picture: string
}

/** What identifies the shop. To make the site yours, follow README.md in this folder. */
export const shop: Shop = {
  name: 'Coffee Shop',
  welcomeText: {
    en: 'Sign in to see the menu and place your order.',
    vi: 'Đăng nhập để xem thực đơn và đặt món.',
  },
  /** What the shop calls its list of products, and the bag. No other text may use these words: they would stay behind. */
  productsName: { en: 'Menu', vi: 'Thực đơn' },
  bagName: { en: 'My bag', vi: 'Giỏ hàng' },
  /** The languages to choose from. The first is the main one: for a visitor whose browser wants none of them. */
  languages: ['en', 'vi'],
  // Written this way because vite.config.ts reads this file too, and cannot import a picture.
  picture: new URL('./picture.webp', import.meta.url).href,
}
