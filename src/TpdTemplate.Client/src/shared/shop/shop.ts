/** One text for all languages, or one for each. A language without its own gets the English one. */
export type ShopText = string | { en: string; [language: string]: string }

interface Shop {
  name: string
  welcomeText: ShopText
  productsName: ShopText
  bagName: ShopText
  languages: string[]
  currencies: [string, ...string[]]
  picture: string
}

/** What identifies the shop. To make the site yours, follow README.md in this folder. */
export const shop: Shop = {
  name: 'Coffee Shop',
  welcomeText: {
    en: 'Sign in to place your order and follow it.',
    vi: 'Đăng nhập để đặt món và theo dõi đơn hàng.',
  },
  /** What the shop calls its list of products, and the bag. No other text may use these words: they would stay behind. */
  productsName: { en: 'Menu', vi: 'Thực đơn' },
  bagName: { en: 'My bag', vi: 'Giỏ hàng' },
  /** The languages to choose from. The first is the main one: for a visitor whose browser wants none of them. */
  languages: ['en', 'vi'],
  /** In what a customer can order, as ISO 4217 codes. The first is the main one. The price of a product has a currency of its own. */
  currencies: ['VND'],
  // Written this way because vite.config.ts reads this file too, and cannot import a picture.
  picture: new URL('./picture.webp', import.meta.url).href,
}
