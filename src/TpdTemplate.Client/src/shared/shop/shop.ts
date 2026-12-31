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
  pondPicture: string
  corners: { picture: string; pictureText: ShopText; name: ShopText; text: ShopText }[]
  steps: { title: ShopText; text: ShopText }[]
  address: ShopText
  openingHours: OpeningHours
  phone: string
  map: string
  articleTopics: { id: string; name: ShopText }[]
  suggestedBook?: SuggestedBook
}

export interface SuggestedBook {
  /** The address of the article about it. */
  article: string
  title: ShopText
  author: ShopText
}

/** Such as "7:00" or "17:30". */
type TimeOfDay = `${number}:${number}`

/** The same every day, on the clock at the shop. The closing time is the later one; midnight is "24:00". */
export interface OpeningHours {
  opens: TimeOfDay
  closes: TimeOfDay
  /** The IANA name, such as "Europe/Paris": with it the site knows what time it is at the shop. */
  timeZone: string
  timeZoneName: ShopText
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
  /** What Home shows, from here to the message. The line above the slogan, and its two lines. */
  sloganIntro: 'Coffee & Books',
  slogan: [
    { en: 'The shop without a name, without sorrow,', vi: 'Quán Không tên không muộn phiền,' },
    { en: 'The shop with you, with love', vi: 'Quán có bạn có tình yêu' },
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
  /** What First visit shows, from here to the map. The fish swim in this picture. */
  pondPicture: new URL('./first-visit/pond.webp', import.meta.url).href,
  /** `pictureText` says what is on the picture, for somebody who cannot see it. */
  corners: [
    {
      picture: new URL('./first-visit/table-by-the-pond.webp', import.meta.url).href,
      pictureText: {
        en: 'A wooden table with a laptop and an iced coffee, beside a planted pond in the garden',
        vi: 'Bàn gỗ với laptop và cà phê đá cạnh hồ thủy sinh giữa vườn',
      },
      name: { en: 'A table by the pond, outdoors', vi: 'Bàn cạnh hồ, ngoài trời' },
      text: {
        en: 'A desk right beside the planted pond. Look up from your screen and see the fish swim.',
        vi: 'Bàn làm việc đặt sát hồ thủy sinh. Ngẩng lên khỏi màn hình là thấy cá bơi.',
      },
    },
    {
      picture: new URL('./first-visit/reading-room.webp', import.meta.url).href,
      pictureText: {
        en: 'A green armchair at the window, a reading table and wooden shelves',
        vi: 'Ghế bành xanh cạnh cửa sổ, bàn đọc sách và kệ gỗ',
      },
      name: { en: 'The reading room, air-conditioned', vi: 'Phòng đọc máy lạnh' },
      text: {
        en: 'There are books on the shelves. Put your phone away for a while, if you like.',
        vi: 'Sách có sẵn trên kệ. Gác điện thoại một chút nhé, không bắt buộc đâu.',
      },
    },
    {
      picture: new URL('./first-visit/flowers.webp', import.meta.url).href,
      pictureText: {
        en: 'A vase of yellow chrysanthemums on a coffee table at the window',
        vi: 'Bình cúc vàng trên bàn cà phê bên cửa sổ',
      },
      name: { en: 'The corner with flowers of the season', vi: 'Góc hoa theo mùa' },
      text: {
        en: 'Each season the shop has other flowers. Now it is yellow chrysanthemums: take as many photos as you like.',
        vi: 'Mỗi mùa quán bày một kiểu hoa mới. Mùa này là cúc vàng, bạn cứ chụp ảnh thoải mái.',
      },
    },
  ],
  steps: [
    {
      title: { en: 'Choose what you like', vi: 'Chọn món bạn thích' },
      text: {
        en: 'Cakes and drinks that are ready: take them from the shelf. Coffee: order it at the counter, and we make it for you.',
        vi: 'Bánh và nước có sẵn thì tự lấy trên kệ. Cà phê thì gọi ở quầy, quán pha cho bạn.',
      },
    },
    {
      title: { en: 'Pay at the counter', vi: 'Trả tiền ở quầy' },
      text: { en: 'Cash or bank transfer, both are fine.', vi: 'Tiền mặt hoặc chuyển khoản đều được.' },
    },
    {
      title: { en: 'Find a seat', vi: 'Tìm chỗ ngồi' },
      text: {
        en: 'Outdoors by the pond, or in the air-conditioned reading room.',
        vi: 'Ngoài trời cạnh hồ, hoặc trong phòng đọc máy lạnh.',
      },
    },
  ],
  /** The address and the phone number of the sample are invented. */
  address: { en: '12 Sample Street, Sample Ward', vi: '12 Đường Mẫu, Phường Mẫu' },
  openingHours: {
    opens: '7:00',
    closes: '21:00',
    timeZone: 'Asia/Ho_Chi_Minh',
    timeZoneName: { en: 'Vietnam time', vi: 'Giờ Việt Nam' },
  },
  phone: '0900 000 000',
  /** The link that Google Maps gives for the shop, under "Share". */
  map: 'https://www.google.com/maps/search/?api=1&query=12%20%C4%90%C6%B0%E1%BB%9Dng%20M%E1%BA%ABu%2C%20Ph%C6%B0%E1%BB%9Dng%20M%E1%BA%ABu',
  /** What the articles are about, in the order of the buttons. An article names the `id` of its topic, which is in the address of the page too. */
  articleTopics: [
    { id: 'coffee', name: { en: 'Coffee', vi: 'Cà phê' } },
    { id: 'books', name: { en: 'Books', vi: 'Sách' } },
    { id: 'knowledge', name: { en: 'Knowledge', vi: 'Tri thức' } },
    { id: 'essays', name: { en: 'Essays', vi: 'Tản văn' } },
  ],
  /** The book on Home, and the name of the file of the article about it. Without this part Home suggests none. */
  suggestedBook: {
    article: 'khu-vuon-bi-mat',
    title: { en: 'The Secret Garden', vi: 'Khu vườn bí mật' },
    author: 'Frances Hodgson Burnett',
  },
}
