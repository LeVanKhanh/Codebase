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
  sloganIntro: ShopText
  slogan: [ShopText, ShopText]
  productOfToday?: { sku: string; title: ShopText }
  message: { text: ShopText; author: ShopText; work: ShopText }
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
  /** What Home shows, from here to the end. The line above the slogan, and its two lines. */
  sloganIntro: 'Coffee & Books',
  slogan: [
    { en: 'The shop without a name, without sorrow,', vi: 'Quán Không tên không muộn phiền,' },
    { en: 'The shop with you, with love', vi: 'Quán có bạn có tình tình yêu' },
  ],
  /** The SKU as in the catalogue. Without this part, or when no product has the SKU, Home shows the message only. */
  productOfToday: { sku: 'CF-SALT', title: { en: 'Coffee of today', vi: 'Cà phê hôm nay' } },
  message: {
    text: {
      en: 'Foolish, I look for a quiet place;\nthe wise, they go where the crowd is.',
      vi: 'Ta dại, ta tìm nơi vắng vẻ,\nNgười khôn, người đến chốn lao xao.',
    },
    author: 'Nguyễn Bỉnh Khiêm',
    work: 'Nhàn',
  },
}
