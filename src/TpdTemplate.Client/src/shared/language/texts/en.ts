/**
 * Every text of the site, in English. Another language that lacks one of them shows this one.
 * `{name}` is replaced by a value. A key says where the text is, not what it says.
 */
export const texts = {
  'language.change': 'Change language',

  'page.home': 'Home',
  'page.firstVisit': 'First visit',
  'page.articles': 'Articles',
  'page.signIn': 'Sign in',
  'page.orders': 'My orders',
  'page.order': 'Order',
  'page.mySettings': 'My settings',
  'page.siteSettings': 'Site settings',
  'page.notFound': 'Page not found',
  'notFound.goHome': 'Go to the start page',

  'home.viewProducts': 'View {products}',
  'home.message': 'Message of the morning',
  'home.readArticles': 'Read articles',
  'home.newArticles': 'New articles',
  'home.seeAllArticles': 'See all',
  'home.suggestedBook': 'Suggested book',
  'home.aboutBook': 'What we thought of it',

  'articles.topic': 'Topic',
  'articles.allTopics': 'All',
  'articles.none': 'There is no article yet.',
  'articles.minutesToRead': '{minutes} min read',
  'articles.readOn': 'Read on',
  'articles.all': 'All articles',

  'firstVisit.intro': 'Your first visit',
  'firstVisit.pond': 'Watch the fish',
  'firstVisit.feed': 'A pond with a shoal of fish: drop food',
  'firstVisit.feedHint': 'Touch the pond anywhere to drop food.',
  'firstVisit.feedWithKeys': 'Press Enter or the space bar to drop food in the middle.',
  'firstVisit.toCorners': 'Corners',
  'firstVisit.corners': 'Choose a corner',
  'firstVisit.steps': 'First time at the shop?',
  'firstVisit.visitUs': 'Visit us',
  'firstVisit.address': 'Address',
  'firstVisit.hours': 'Opening hours',
  'firstVisit.everyDay': '{opens} to {closes}, every day',
  'firstVisit.open': 'Open now',
  'firstVisit.closed': 'Closed now, opens at {opens}',
  'firstVisit.phone': 'Phone',
  'firstVisit.map': 'Open the map',

  'menu.title': 'Navigation',
  'menu.open': 'Open navigation',
  'menu.close': 'Close navigation',
  'menu.showNames': 'Show names',
  'menu.showNamesInSidebar': 'Show names in the sidebar',
  'menu.main': 'Main',
  'menu.shop': 'Shop',
  'menu.account': 'My account',
  'menu.admin': 'Admin',
  'menu.notEmpty': 'not empty',
  'menu.welcome': 'Welcome!',
  'menu.signIn': 'Sign in',
  'menu.signOut': 'Sign out',
  'menu.administrator': 'Administrator',
  'menu.userWithoutName': 'Account',

  'signIn.googleBlocked': 'Google sign-in could not be loaded. Check your connection or your ad blocker.',
  'signIn.noProvider': 'No sign-in provider is configured yet.',

  'products.search': 'Search products',
  'products.searchHint': 'Name or description',
  'products.category': 'Category',
  'products.allCategories': 'All',
  'products.none': 'No products match your search.',
  'products.noPrice': 'No price yet',
  'products.outOfStock': 'Out of stock',
  'products.addNamed': 'Add {name}',
  'products.added': '{name} added',

  'stock.adjustNamed': 'Adjust the stock of {name}',
  'stock.title': 'Adjust stock',
  'stock.unconfirmed': 'The adjustment may have been saved',
  'stock.unconfirmedHelp': 'The server did not confirm it. Check the stock below before you send it again.',
  'stock.current': 'In stock:',
  'stock.loading': 'Loading the stock…',
  'stock.notLoaded': 'The stock could not be loaded.',
  'stock.loadAgain': 'Load it again',
  'stock.units': 'Units to add',
  'stock.unitsHelp': 'Use a minus sign to take units away, for example -3.',
  'stock.unitsInvalid': 'Enter a whole number between -10000 and 10000, and not 0.',
  'stock.adjusted': '{name}: {stock} in stock',

  'bag.empty': 'Nothing here yet.',
  'bag.browse': 'Browse products',
  'bag.each': '{price} each',
  'bag.quantityNamed': 'Quantity of {name}',
  'bag.removeNamed': 'Remove {name}',
  'bag.currency': 'Currency',
  'bag.onlyCurrency': 'Your order is in {currency}.',
  'bag.placeOrder': 'Place order',
  'bag.totalHint': "The total is calculated at today's prices when you place the order.",

  'register.intro': 'Tell us your name to place your first order.',
  'register.fullName': 'Full name',
  'register.fullNameMissing': 'Enter your full name.',
  'register.fullNameTooLong': 'Use at most 128 characters.',
  'register.send': 'Register',

  'orders.none': 'You have no orders yet.',
  'orders.order': 'Order',
  'orders.placed': 'Placed',
  'orders.status': 'Status',
  'orders.total': 'Total',
  'order.title': 'Order {number}',
  'order.cancel': 'Cancel order',
  'order.status.Pending': 'Pending',
  'order.status.Confirmed': 'Confirmed',
  'order.status.Cancelled': 'Cancelled',

  'settings.help': 'The defaults are for everybody who has not chosen for themselves. A change of them counts from the next time somebody loads the site.',
  'settings.language': 'Default language',
  'settings.appearance': 'Default for light or dark',
  'settings.byDevice': 'By device',
  'settings.light': 'Light',
  'settings.dark': 'Dark',
  'settings.timeZone': 'Time zone of the shop',
  'settings.timeZoneHelp':
    'It decides when a day starts at the shop: for prices, for the export of orders and for the year in an order number. The opening hours go by it too. A change counts at once, for everybody.',
  'settings.timeZoneWarning':
    'A change can move today by a day. A price then starts earlier or later than planned, and a product that was added today can be without a price, and cannot be ordered, until that day comes again.',
  'settings.searchTimeZone': 'Search by region or city',
  'settings.save': 'Save',
  'settings.saved': 'The site settings are saved',
  'settings.notSaved': 'The site settings could not be saved',
  'settings.notSavedHelp': 'Open "{page}" and try again.',
  'settings.adminsOnly': 'This page is for administrators only.',

  'mySettings.help': 'They count on every device on which you sign in.',
  'mySettings.language': 'Language',
  'mySettings.appearance': 'Light or dark',
  'mySettings.timeZone': 'Time zone',
  'mySettings.timeZoneHelp': 'For the time of your orders.',
  'mySettings.bySite': 'Default of the site',
  'mySettings.onlyHere': 'In this browser only, until you save',
  'mySettings.saved': 'Your settings are saved',
  'mySettings.notSaved': 'Your settings could not be saved',
  'mySettings.notInAccount': 'Your choice is not in your account',
  'mySettings.notInAccountHelp': 'It could not be saved there, and may be gone the next time you load the site.',

  'error.tryAgain': 'Try again',
  'error.unexpected': 'Something went wrong',
  'error.unexpectedHelp': 'An unexpected error occurred. Please try again.',
  'error.noConnection': 'No connection',
  'error.noConnectionHelp': 'The server could not be reached. Check your connection and try again.',
  'error.noReasonHelp': 'The server could not do this. Please try again later.',
  'error.refusedHelp': 'The server refused this and gave no reason.',
  'error.notAllowed': 'Not allowed',
  'error.notAllowedHelp': 'Your account is not allowed to do this.',
  'error.notFound': 'Not found',
  'error.changedMeanwhile': 'Changed in the meantime',
  'error.notAvailable': 'Not available right now',
  'error.notPossible': 'Not possible',
} as const

export type TextKey = keyof typeof texts

/**
 * Every error code that a page can receive (LANG:BR9). In English the user reads the text of the API itself, so there is none here.
 * A page that can receive another code adds it, and its text in every other language.
 */
export type RefusalCode =
  | 'CONCURRENCY_CONFLICT'
  | 'CUSTOMER_ALREADY_REGISTERED'
  | 'CUSTOMER_EMAIL_MISSING'
  | 'CUSTOMER_NOT_REGISTERED'
  | 'EXTERNAL_SERVICE_FAILED'
  | 'ORDER_CURRENCY_NOT_SUPPORTED'
  | 'ORDER_NOT_ELIGIBLE'
  | 'ORDER_NOT_FOUND'
  | 'ORDER_STOCK_INSUFFICIENT'
  | 'PRODUCT_ADJUSTMENT_EXCEEDS_STOCK'
  | 'PRODUCT_NOT_FOUND'
  | 'PRODUCT_STOCK_INSUFFICIENT'
  | 'PRODUCT_STOCK_TOO_HIGH'
