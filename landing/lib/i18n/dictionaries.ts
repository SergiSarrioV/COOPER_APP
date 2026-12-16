/*
 * COOPER — Landing · i18n dictionaries
 * © 2026 Sergi Sarrió. Todos los derechos reservados.
 *
 * English is the PRIMARY language (served at `/`); Spanish is secondary (`/es`).
 * `en` is the reference shape (`type Dict = typeof en`); `es` must mirror it
 * exactly — TypeScript enforces key parity, like the app's identical key trees.
 *
 * UI terminology mirrors the app's own locales (src/i18n/locales): the savings
 * hierarchy is "the Ladder", the log is "the Log", the hero is "Money left".
 */

export const locales = ['en', 'es'] as const;
export type Lang = (typeof locales)[number];
export const defaultLocale: Lang = 'en';

/** Rich-text segment: a run of copy, optionally the accent colour or bold. */
export type Seg = { t: string; accent?: boolean; bold?: boolean };
/** Small helper so `typeof en` infers `Seg[]` for mixed accent/plain runs. */
const rich = (...s: Seg[]): Seg[] => s;

/* ============================== ENGLISH ============================== */
const en = {
  htmlLang: 'en',
  meta: {
    title: 'COOPER — Personal finance without subscriptions',
    description:
      'Free personal finance for iPhone. Track income and expenses, budget, and climb the savings Ladder. The guidance layer unlocks with a single payment — no subscription, no account, no bank connection.',
    ogTitle: 'COOPER — Your money in order. No subscription.',
    ogDescription:
      'Track, budget and climb the savings Ladder. Free to start, private, on your iPhone. No subscription, ever.',
    keywords: [
      'personal finance',
      'expense tracker',
      'budget app',
      'saving money',
      'no subscription',
      'offline',
      'privacy',
      'money manager',
      'iPhone',
    ],
  },

  nav: {
    links: [
      { href: '#como', label: 'How it works' },
      { href: '#herramientas', label: 'Tools' },
      { href: '#escalera', label: 'The Ladder' },
      { href: '#privacidad', label: 'Privacy' },
      { href: '#precio', label: 'Pricing' },
    ],
    cta: 'Get the app',
    menuOpen: 'Open menu',
    menuClose: 'Close menu',
    ctaFull: 'Get the app',
  },

  appStore: {
    soonLine: 'Coming soon to the',
    liveLine: 'Download on the',
    store: 'App Store',
    flag: 'Soon',
    soonAria: 'Coming soon to the App Store',
    liveAria: 'Download on the App Store',
  },

  hero: {
    eyebrow: 'iPhone finance app · Private by design',
    title: rich({ t: 'Your money in order. ' }, { t: 'No subscription.', accent: true }),
    lead: rich(
      { t: 'COOPER is the app you ' },
      { t: 'buy once and own forever', bold: true },
      { t: '. Track, budget and climb the ' },
      { t: 'savings Ladder', bold: true },
      { t: ' — all on your iPhone, no account and no bank connection.' },
    ),
    ctaSecondary: 'See how it works',
    badges: ['Free download', '100% offline', 'Face ID', 'Data Not Collected'],
    chipAmount: '+2,100 €',
    chipIncome: 'Salary',
    chipLadder: 'The Ladder ·',
    chipLevel: 'Level 3',
  },

  marquee: [
    'No subscription',
    'Radical privacy',
    'No bank connection',
    'No account',
    'Offline-first',
    'Face ID',
    'OLED dark mode',
    'Your own backup',
    'The savings Ladder',
  ],

  pillars: {
    eyebrow: 'Why COOPER',
    title: rich(
      { t: 'The exact gap the rest of the market ' },
      { t: "doesn't fill", accent: true },
      { t: '.' },
    ),
    items: [
      {
        title: 'No subscription, ever',
        text: 'Free to download and free to keep your books. The guidance layer unlocks with one payment of €4.99 — no renewals, no monthly surprises. Less than a single month of the others.',
      },
      {
        title: 'Radical privacy',
        text: 'Everything lives on your iPhone: no account, no sign-up, no bank connection. On the App Store it reads “Data Not Collected”. Your data never travels to a server.',
      },
      {
        title: 'A real method',
        text: 'The Ladder tells you your next step with money: cushion → debts → fund → future → goals. Other apps just log expenses.',
      },
      {
        title: 'Made in two languages',
        text: 'Native English and Spanish — method and copy, not a machine translation. Spanish conventions built in for the market it was born in.',
      },
    ],
  },

  how: {
    eyebrow: 'How it works',
    title: rich(
      { t: 'From tracking expenses to ' },
      { t: 'having a plan', accent: true },
      { t: ', in three steps.' },
    ),
    steps: [
      {
        title: 'Track',
        text: 'Log income, expenses and savings in seconds. Mark the fixed ones so they repeat themselves and set a budget per category.',
      },
      {
        title: 'See',
        text: 'The Dashboard shows your Money left, budget vs. actual and your spending breakdown. By day, week or month.',
      },
      {
        title: 'Climb the Ladder',
        text: 'COOPER turns your numbers into a plan: you know which level you\'re on and what to do next to build peace of mind.',
      },
    ],
  },

  tools: {
    eyebrow: 'Tools',
    title: rich(
      { t: 'Everything you need to ' },
      { t: 'take control', accent: true },
      { t: '.' },
    ),
    lead: 'Every tool explained in detail — and how to use it well.',
    items: {
      registro: {
        eyebrow: 'The Log',
        title: 'Log every movement in seconds',
        lead: 'The journal of your money. Every income, expense or saving is one line. It\'s the single source of truth: everything else is calculated from here.',
        steps: [
          'Tap the + button in the bar to open the form.',
          'Pick the type: Income, Expense or Savings — the categories change with the type.',
          'Enter the amount and note; the date uses a DD/MM/YYYY mask.',
          'Mark it “Fixed” if it repeats monthly, and “Paid” or leave it pending.',
        ],
        features: [
          'Income · Expense · Savings',
          'Fixed items that repeat',
          'Paid / Pending',
          'Day separators',
        ],
      },
      dashboard: {
        eyebrow: 'Dashboard',
        title: 'Your whole month at a glance',
        lead: 'The headline number is Money left = Income − Expenses − Savings. Below it: budget vs. actual, breakdown by category and the monthly close. Switch it to day, week or month.',
        steps: [
          'Pick the month in the top carousel or open the calendar to jump to a date.',
          'Change the period: Day, Week or Month depending on what you want to review.',
          'Check your Money left and the budget-used bar.',
          'Scroll to the Monthly check: pending payments and categories over budget.',
        ],
        features: [
          'Money left',
          'Budget vs. actual',
          'Spending breakdown',
          'Day · Week · Month',
          'Monthly check',
          'Secondary currency',
        ],
      },
      conversor: {
        eyebrow: 'Currency converter',
        title: 'Convert currencies offline',
        lead: 'Convert between currencies with the last exchange rate saved on your iPhone. Works on the plane, on the metro or with no signal: the rates travel with you.',
        steps: [
          'Open the converter from the Dashboard.',
          'Pick the source currency and the target currency.',
          'Type the amount and see the conversion instantly.',
          'Set your secondary currency to see it on the Dashboard too.',
        ],
        features: ['Multiple currencies', 'EUR · USD · GBP · NOK…', 'Rates saved offline'],
      },
      ajustes: {
        eyebrow: 'Settings & security',
        title: 'Your app, your rules, your data',
        lead: 'Protect COOPER with Face ID, make backups only you control, turn on reminders and choose theme and language. None of it leaves your device.',
        steps: [
          'Turn on Face ID lock so only you get in.',
          'Export a backup and store it wherever you like; restore it whenever you need.',
          'Schedule a daily reminder so you never forget to log.',
          'Switch the theme (light / dark / automatic) and language (English / Spanish).',
        ],
        features: [
          'Lock with Face ID',
          'Export / Restore',
          'Daily reminder',
          'Theme & language',
          'Data Not Collected',
        ],
      },
    },
    widgets: {
      eyebrow: 'iOS widgets',
      title: 'Your finances on the home screen',
      lead: 'Add the COOPER widget and see your Money left and your Ladder level without opening the app. Long-press the home screen, tap “+” and choose COOPER.',
      features: ['Money left', 'Small and medium sizes'],
    },
  },

  escalera: {
    eyebrow: 'The savings Ladder',
    title: rich(
      { t: 'The method that tells you what to do with your money, ' },
      { t: 'now', accent: true },
      { t: '.' },
    ),
    lead: 'Five levels, one at a time. COOPER knows which one you\'re on from your own numbers and points you to the next step. Tap a level to see it.',
    detailBadge: 'Level',
    cooperLabel: 'In COOPER:',
    levels: [
      {
        title: 'Starter cushion',
        tag: 'Start',
        what: 'A small fund for everyday surprises: the fridge that breaks, the fine, the tooth. It keeps a small scare from pushing you back into the red.',
        cooper: 'COOPER measures your liquid savings and shows how far you are from €1,000.',
      },
      {
        title: 'Expensive debts',
        tag: 'Free',
        what: 'Clear high-interest debt (cards, consumer loans). Every euro you pay there returns more than any investment.',
        cooper: 'You log each debt with its balance and interest; COOPER projects when you clear it and tells you which to attack first.',
      },
      {
        title: 'Emergency fund',
        tag: 'Shield',
        what: '3 to 6 months of your expenses, to take a big hit without going into debt: losing your job, a forced move, a sick leave.',
        cooper: 'It works out the target from your real expenses in the Log and tracks your progress month by month.',
      },
      {
        title: 'Your future',
        tag: 'Grow',
        what: 'With the base shielded, you start building for the long term: investing, retirement, money that works for you while you sleep.',
        cooper: 'The “investment” savings in the Log feed this level and keep the long term separate from spending.',
      },
      {
        title: 'Personal goals',
        tag: 'Dream',
        what: 'Your goals with a name: a trip, the deposit on a flat, a car. Saving with purpose, not just for the sake of it.',
        cooper: 'You create goals with a target and money set aside (envelope model) and see a progress bar for each one.',
      },
    ],
    cards: [
      {
        title: 'Debt register',
        text: 'Log each debt with its balance and interest. COOPER projects the payoff date and prioritises the most expensive ones, tied into level 2 of the Ladder.',
      },
      {
        title: 'Personal goals',
        text: 'Create savings goals with a target and money set aside. The envelope model splits your savings without touching the Log, with a progress bar per goal.',
      },
    ],
  },

  theme: {
    eyebrow: 'Design',
    title: rich(
      { t: 'Beautiful in the dark. And in the ' },
      { t: 'light', accent: true },
      { t: '.' },
    ),
    lead: 'Giant rounded numbers, soft cards and a single orange accent. OLED dark mode is the star; light is editorial cream. It adapts to your iPhone or you choose.',
    dark: 'Dark',
    light: 'Light',
    toggleAria: 'Choose theme',
  },

  privacy: {
    eyebrow: 'Privacy',
    title: rich({ t: 'Your data never leaves your ' }, { t: 'iPhone', accent: true }, { t: '.' }),
    lead: 'Most finance apps live off your data. COOPER lives off you paying once. That\'s why it doesn\'t even need to see your bank.',
    sealTitle: 'Data Not Collected',
    sealSub: 'App Store privacy · No data collected',
    points: [
      { t: 'No account, no sign-up', s: 'Open the app and start. No email, no password, no profile.' },
      { t: 'No bank connection', s: 'COOPER never asks for access to your accounts. You log; nobody snoops.' },
      { t: 'Everything on device', s: 'Your movements live on your iPhone, not on a server. Truly offline-first.' },
      { t: 'Lock with Face ID', s: 'Protect the app with your face. Only you reach your finances.' },
      { t: 'You control your backups', s: 'Export and import your data whenever you want. It\'s yours, not ours.' },
      { t: '“Data Not Collected”', s: 'That\'s the privacy label we declare on the App Store. Zero collection.' },
    ],
  },

  pricing: {
    eyebrow: 'Pricing',
    title: rich({ t: 'Free to keep books. ' }, { t: 'Once', accent: true }, { t: ' for the guidance.' }),
    lead: 'Download COOPER and track your money for free, with no account and no ads. The layer that guides you unlocks with a single payment — never a subscription.',
    freeFlag: 'Free download',
    freePrice: 'Free',
    freeNote: 'No account, no trial countdown, no ads. Your books and your month stay free forever.',
    freeIncluded: [
      'Unlimited logging of income, expenses and savings',
      'Monthly Dashboard: money left, totals, manual budget vs. actual',
      'Monthly summary carousel and expense split',
      'Small iOS widget',
      'Face ID lock, themes, languages and full backup export',
    ],
    proFlag: 'COOPER Pro · one-time',
    proPrice: '€4.99',
    proNote: 'Paid once, yours for good — Family Sharing included, and every future v1 update.',
    proIncluded: [
      'The full savings Ladder, with debts and the Monthly check',
      'Automatic 50/30/20 budgets',
      'Personal savings goals',
      'Accumulated balance and day / week views',
      'Currency converter and secondary currency',
      'Large and lock-screen widgets',
    ],
    compareTitle: 'The maths that add up',
    cooperLabel: 'COOPER Pro',
    cooperValue: '€4.99 · once',
    rivalLabel: 'Typical subscription app',
    rivalValue: '≈ €120 / year',
    compareNote:
      'One single month of a €10/month subscription already costs twice as much as all of COOPER. Over the first year, twenty-four times more. And COOPER is still yours the second year, and the third.',
  },

  suggestions: {
    eyebrow: 'Your voice counts',
    title: rich({ t: "What's missing from " }, { t: 'COOPER', accent: true }, { t: '?' }),
    lead: 'COOPER is built by one person, and improved by what you ask for. Tell me which tool you\'d like, what you\'d change or what you loved.',
    notes: [
      'It goes straight to my inbox.',
      'No account, no spam, no sharing your email.',
      'I read them all. The best ones make it into the app.',
    ],
    nameLabel: 'Name',
    optional: '(optional)',
    namePh: 'What you go by',
    emailLabel: 'Email',
    emailPh: 'So I can reply',
    ideaLabel: 'Your suggestion',
    ideaPh: 'I\'d love it if COOPER could…',
    submit: 'Send suggestion',
    sending: 'Sending…',
    errorMsg: "Couldn't send. Write to me at",
    privacyNote: 'When you send, your message reaches',
    privacyNote2: '. Nothing else.',
    doneTitle: 'Thank you, truly!',
    doneText: 'Your idea has arrived. If you left your email, I might write back.',
    doneAgain: 'Send another',
  },

  finalCta: {
    badge: 'Coming soon to the App Store',
    badgeLive: 'Available on the App Store',
    title: rich({ t: 'Get your money in order. ' }, { t: 'For good.', accent: true }),
    lead: 'COOPER is coming to iPhone soon. Leave your email and be among the first to know on launch day.',
    leadLive: 'Download COOPER free and start today. COOPER Pro unlocks the guidance layer with a single payment of €4.99.',
    emailPh: 'you@email.com',
    notify: 'Notify me',
    notifyDone: 'Done! I\'ll let you know at launch.',
    sending: '…',
    errorMsg: 'Something failed. Write to me at',
    srLabel: 'Your email',
  },

  footer: {
    tagline:
      'Free, private, bilingual personal finance. Track, budget and climb the Ladder — all on your iPhone.',
    madeIn: '🌍 English & Spanish',
    cols: [
      {
        title: 'Product',
        links: [
          { href: '#como', label: 'How it works' },
          { href: '#escalera', label: 'The Ladder' },
          { href: '#privacidad', label: 'Privacy' },
          { href: '#precio', label: 'Pricing' },
        ],
      },
      {
        title: 'Tools',
        links: [
          { href: '#registro', label: 'The Log' },
          { href: '#dashboard', label: 'Dashboard' },
          { href: '#conversor', label: 'Converter' },
          { href: '#ajustes', label: 'Settings & security' },
        ],
      },
      {
        title: 'More',
        links: [
          { href: '/#sugerencias', label: 'Suggestions' },
          { href: '/#descargar', label: 'Download' },
          { href: '/privacy/', label: 'Privacy policy' },
          { href: '/terms/', label: 'Terms of use' },
          { href: '/legal/', label: 'Legal notice' },
        ],
      },
    ],
    copyright: '© 2026 COOPER · Sergi Sarrió. All rights reserved.',
    trademark:
      'COOPER™ and its visual identity are trademarks of their author. Content protected by copyright.',
    langLabel: 'Language',
    social: {
      label: 'COOPER on social media',
      instagram: 'COOPER on Instagram',
    },
  },

  legal: {
    back: 'Back to COOPER',
    updatedLabel: 'Last updated',
    updated: '22 July 2026',
    identityTitle: 'Publisher',
    labels: {
      owner: 'Owner',
      taxId: 'Tax ID (NIF)',
      address: 'Address',
      email: 'Email',
      country: 'Country',
    },
    contactTitle: 'Contact',
    contactLead: 'Any question about this document — write to',
    otherDocs: 'Other legal documents',

    privacy: {
      title: 'Privacy Policy',
      summary:
        'COOPER keeps your finances on your iPhone. No account, no servers, no analytics, no ads.',
      sections: [
        {
          h: 'The short version',
          p: [
            'COOPER has no backend. Your movements, budgets, debts and goals are written to your device and stay there. There is no account to create, nothing to sync, and no analytics or advertising code inside the app. Nobody — its developer included — can read your finances.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'What the app stores, and where',
          p: [
            'Everything you type into COOPER — income, expenses, savings, budgets, recurring items, debts, goals, monthly closes and your settings — is written to the app’s private container on your iPhone, protected by iOS itself.',
          ],
          list: [
            'It is never uploaded anywhere.',
            'It leaves your device only when you choose to export a backup file — and then it goes only where you send it.',
            'Deleting the app deletes the data with it.',
            '“Erase Cooper data” in Settings wipes your records on demand.',
          ],
          tail: [],
        },
        {
          h: 'The only connection the app makes',
          p: [
            'One feature reaches the internet: the currency converter, which downloads reference exchange rates from the public Frankfurter API (api.frankfurter.dev). The request asks for a range of euro-based rates and carries none of your data — no amounts, no records, no identifier. Like any web request, it does expose your IP address to that service. Rates are cached on the device, so the converter keeps working offline.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'This website',
          p: [
            'This site is a handful of static pages. It sets no cookies, runs no analytics and embeds no trackers or advertising pixels. There is no consent banner because there is nothing to consent to.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'The two forms on this site',
          p: [
            'If you send a suggestion or join the launch list, you share what you type: an email address, optionally a name, and your message. It is used only to reply to you or to tell you when COOPER is out. It is never sold, rented or added to any advertising list.',
            'The legal basis is your consent, given by submitting the form. Delivery happens either through Formspree, acting as a data processor, or straight to the inbox below via your own mail app. You can have your address removed at any time by writing to that same address.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Purchases',
          p: [
            'COOPER Pro is sold by Apple through the App Store. Apple processes the payment and records the entitlement; the app verifies it on the device against Apple’s signed receipts. Card details never reach COOPER or its developer, who receives only the aggregate sales reports Apple provides. Apple’s own privacy policy governs that part of the transaction.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Your rights',
          p: [
            'Under the GDPR you may request access to your personal data, its rectification or its erasure, restrict or object to its processing, and lodge a complaint with a supervisory authority — in Spain, the Agencia Española de Protección de Datos (aepd.es).',
            'In practice the only personal data ever held is what you sent through a form on this site. The finances inside the app are not accessible to us at all, so there is nothing there for us to hand over or delete on your behalf.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Children',
          p: [
            'COOPER is not directed at children under 14, and no data is knowingly collected from them.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Changes to this policy',
          p: [
            'If this policy changes, the new version is published on this page with a new date at the top. Material changes affecting the app are also announced in the App Store release notes.',
          ],
          list: [],
          tail: [],
        },
      ],
    },

    terms: {
      title: 'Terms of Use',
      summary: 'The terms under which you may use COOPER and buy COOPER Pro.',
      sections: [
        {
          h: 'Acceptance',
          p: [
            'By downloading or using COOPER you accept these terms. If you do not agree with them, do not use the app. Your use is also subject to Apple’s standard Licensed Application End User License Agreement, which applies to every app distributed on the App Store.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'What COOPER is — and what it is not',
          p: ['COOPER is a personal bookkeeping tool. It records what you tell it, and does arithmetic on it.'],
          list: [
            'It is not financial, investment, tax or legal advice.',
            'It is not a bank, a payment service or a broker, and it never moves real money.',
            'It does not connect to your bank accounts.',
            'The savings Ladder is an educational method, not a recommendation tailored to your circumstances.',
          ],
          tail: [
            'What you decide to do with your money is yours to decide. Before acting on anything that matters, consult a qualified professional.',
          ],
        },
        {
          h: 'Licence',
          p: [
            'You get a personal, non-exclusive, non-transferable licence to use COOPER on devices you own or control, as permitted by the App Store terms. You may not resell it, rent it, decompile it, or redistribute its content or design. COOPER™, its name, its visual identity and the contents of this site belong to their author and are protected by copyright and trademark law.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Free version and COOPER Pro',
          p: [
            'COOPER is free to download and free to use for logging and for your monthly Dashboard. COOPER Pro is a single non-consumable in-app purchase of €4.99 that permanently unlocks the features listed on the pricing section of this site. It is not a subscription: nothing recurs and nothing expires.',
          ],
          list: [
            'The purchase is tied to your Apple Account, and Family Sharing is enabled.',
            'Reinstalled the app? “Restore purchases” in Settings brings it back.',
            'Prices may change for future buyers; a purchase already made is never revoked.',
          ],
          tail: [],
        },
        {
          h: 'Payments, refunds and withdrawal',
          p: [
            'Apple is the seller of record. All payments, invoices and refunds are handled by Apple under its own terms, so a refund request goes to Apple (reportaproblem.apple.com), not to the developer.',
            'As digital content delivered immediately, the statutory 14-day right of withdrawal ceases to apply once delivery has begun, under article 16(m) of EU Directive 2011/83 and article 103(m) of the Spanish consumer law (RDL 1/2007). This does not affect Apple’s own, more generous refund practice, nor your legal guarantee of conformity if the product is faulty.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'No warranty, and liability',
          p: [
            'COOPER is provided “as is”. It is built carefully and its calculation engines are covered by automated tests, but no software is free of defects, and it comes with no warranty that it will be uninterrupted or error-free.',
            'To the fullest extent permitted by law, the developer is not liable for indirect or consequential damage, for lost profit, or for financial decisions taken on the basis of the app. Nothing here limits liability for wilful misconduct or gross negligence, nor any liability that cannot be excluded under Spanish consumer law — your statutory guarantee of conformity included.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Your data is your responsibility',
          p: [
            'Because COOPER stores everything on your device and nowhere else, there is no copy anyone can restore for you. Deleting the app, losing the device or resetting it destroys the records. Export a backup regularly — Settings → Backup — and keep it somewhere safe.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Availability and changes',
          p: [
            'Features may be added, changed or withdrawn between versions, and support is limited to what is reasonable for a product maintained by one person. These terms may be updated; the version in force is the one published on this page, with its date at the top.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Applicable law',
          p: [
            'Spanish law applies. If you are a consumer resident in the European Union you keep the protection of the mandatory rules of your country of residence, and may bring proceedings before its courts. The European Commission’s online dispute resolution platform is available at ec.europa.eu/consumers/odr.',
          ],
          list: [],
          tail: [],
        },
      ],
    },

    notice: {
      title: 'Legal Notice',
      summary:
        'Ownership and identification details for this website, as required by Spanish law 34/2002 (LSSI-CE).',
      sections: [
        {
          h: 'Purpose of this site',
          p: [
            'This website presents COOPER, a personal-finance app for iOS, and lets visitors send suggestions or ask to be told when it is released. Nothing is sold here directly: the app is distributed exclusively through Apple’s App Store.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Terms of use of the site',
          p: [
            'Browsing this site makes you a user of it, and implies accepting this notice. You agree to use it lawfully, not to attempt to damage it, and not to introduce anything that could impair its operation.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Intellectual property',
          p: [
            'The name COOPER, its logo, its visual identity, the interface mockups, the texts and the source code of this site belong to their author. Reproducing, distributing or publicly communicating them without written permission is not allowed. Quoting with attribution and a link is welcome.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Third-party links',
          p: [
            'This site links to third-party sites — Apple’s App Store among them — that it does not control and for whose content it is not responsible.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Data protection',
          p: [
            'Personal data is handled as described in the Privacy Policy, linked at the bottom of this page. In short: this site sets no cookies and runs no analytics, and the only data ever received is what you choose to type into one of its two forms.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Applicable law',
          p: ['This notice is governed by Spanish law.'],
          list: [],
          tail: [],
        },
      ],
    },
  },

  screens: {
    dashboard: {
      title: 'Dashboard',
      remainingLabel: 'Money left · July',
      amount: '1,240.50 €',
      budgetChip: 'Budget 68%',
      onTrackChip: 'On track',
      income: 'Income',
      incomeVal: '2,100 €',
      expenses: 'Expenses',
      expensesVal: '860 €',
      shareTitle: 'Spending breakdown',
      legend: ['Home', 'Groceries', 'Fun', 'Other'],
    },
    registro: {
      title: 'Log',
      periods: ['Month', 'Week', 'Day'],
      today: 'Today · 12 Jul',
      rows: [
        { t: 'Salary', s: 'Income · Salary', amt: '+2,100.00 €' },
        { t: 'Rent', s: 'Fixed · Home', amt: '−650.00 €' },
        { t: 'Weekly shop', s: 'Variable · Groceries', amt: '−72.30 €' },
        { t: 'Electricity', s: 'Fixed · Home', amt: '−41.90 €' },
      ],
      addTitle: 'Add movement',
      addSub: 'Income · Expense · Savings',
    },
    escalera: {
      title: 'The Ladder',
      pct: '62%',
      levelOf: 'Level 3 of 5',
      steps: ['€1,000 cushion', 'Expensive debts', 'Emergency fund', 'Your future', 'Goals'],
    },
    converter: {
      title: 'Converter',
      rateLabel: 'Exchange rate',
      rateVal: '1 EUR = 1.0840 USD',
      rateNote: 'Saved on your iPhone · works offline',
      eur: '100.00',
      usd: '108.40',
    },
    ajustes: {
      title: 'Settings',
      faceId: 'Lock with Face ID',
      backup: 'Backup',
      secondaryCurrency: 'Secondary currency',
      theme: 'Theme',
      themeVal: 'Automatic',
      reminder: 'Daily reminder',
      sealTitle: 'Data Not Collected',
      sealSub: 'Nothing leaves your iPhone.',
    },
    widget: {
      left: 'Left',
      leftVal: '1,240 €',
      ladder: 'The Ladder',
      level: 'Level 3',
      sub: 'Emergency fund',
    },
  },
};

export type Dict = typeof en;

/* ============================== ESPAÑOL ============================== */
const es: Dict = {
  htmlLang: 'es',
  meta: {
    title: 'COOPER — Finanzas personales sin suscripción, en español',
    description:
      'Finanzas personales gratis para iPhone. Registra ingresos y gastos, presupuesta y sube la Escalera del ahorro. La capa que te guía se desbloquea con un único pago — sin suscripción, sin cuenta, sin conectar tu banco.',
    ogTitle: 'COOPER — Tus finanzas en orden. Sin suscripción.',
    ogDescription:
      'Registra, presupuesta y sube la Escalera del ahorro. Gratis para empezar, privado y en tu iPhone. Sin suscripción, nunca.',
    keywords: [
      'finanzas personales',
      'app de gastos',
      'presupuesto',
      'ahorrar',
      'sin suscripción',
      'offline',
      'privacidad',
      'control de gastos',
      'iPhone',
    ],
  },

  nav: {
    links: [
      { href: '#como', label: 'Cómo funciona' },
      { href: '#herramientas', label: 'Herramientas' },
      { href: '#escalera', label: 'La Escalera' },
      { href: '#privacidad', label: 'Privacidad' },
      { href: '#precio', label: 'Precio' },
    ],
    cta: 'Descargar',
    menuOpen: 'Abrir menú',
    menuClose: 'Cerrar menú',
    ctaFull: 'Descargar la app',
  },

  appStore: {
    soonLine: 'Muy pronto en el',
    liveLine: 'Descárgalo en el',
    store: 'App Store',
    flag: 'Pronto',
    soonAria: 'Muy pronto en el App Store',
    liveAria: 'Descárgalo en el App Store',
  },

  hero: {
    eyebrow: 'App de finanzas para iPhone · Hecha en español',
    title: rich({ t: 'Tus finanzas en orden. ' }, { t: 'Sin suscripción.', accent: true }),
    lead: rich(
      { t: 'COOPER es la app que ' },
      { t: 'compras una vez y es solo tuya', bold: true },
      { t: '. Registra, presupuesta y sube la ' },
      { t: 'Escalera del ahorro', bold: true },
      { t: ' — todo en tu iPhone, sin cuenta y sin conectar tu banco.' },
    ),
    ctaSecondary: 'Ver cómo funciona',
    badges: ['Descarga gratis', '100% sin conexión', 'Face ID', 'Datos no recopilados'],
    chipAmount: '+2.100 €',
    chipIncome: 'Nómina',
    chipLadder: 'La Escalera ·',
    chipLevel: 'Nivel 3',
  },

  marquee: [
    'Sin suscripción',
    'Privacidad radical',
    'Sin conectar el banco',
    'Sin cuenta',
    'Offline-first',
    'Face ID',
    'Modo oscuro OLED',
    'Export propio',
    'La Escalera del ahorro',
  ],

  pillars: {
    eyebrow: 'Por qué COOPER',
    title: rich(
      { t: 'El hueco exacto que el resto del mercado ' },
      { t: 'no cubre', accent: true },
      { t: '.' },
    ),
    items: [
      {
        title: 'Sin suscripción, nunca',
        text: 'Gratis de descargar y gratis para llevar tus cuentas. La capa que te guía se desbloquea con un único pago de 4,99 € — sin renovaciones, sin sorpresas cada mes. Menos que un solo mes de las otras.',
      },
      {
        title: 'Privacidad radical',
        text: 'Todo vive en tu iPhone: sin cuenta, sin registro, sin conectar tu banco. En el App Store figura como “Datos no recopilados”. Tus datos no viajan a ningún servidor.',
      },
      {
        title: 'Método de verdad',
        text: 'La Escalera te dice tu siguiente paso con el dinero: colchón → deudas → fondo → futuro → objetivos. Otras apps solo anotan gastos.',
      },
      {
        title: 'Hecha en dos idiomas',
        text: 'Español e inglés nativos — método y copy, no una traducción automática. Con las convenciones españolas del mercado donde nació.',
      },
    ],
  },

  how: {
    eyebrow: 'Cómo funciona',
    title: rich(
      { t: 'De apuntar gastos a ' },
      { t: 'tener un plan', accent: true },
      { t: ', en tres pasos.' },
    ),
    steps: [
      {
        title: 'Registra',
        text: 'Anota ingresos, gastos y ahorros en segundos. Marca los fijos para que se repitan solos y ponle presupuesto a cada categoría.',
      },
      {
        title: 'Visualiza',
        text: 'El Dashboard te muestra tu Dinero restante, presupuesto vs. real y el reparto de gastos. Por día, semana o mes.',
      },
      {
        title: 'Sube la Escalera',
        text: 'COOPER convierte tus números en un plan: sabes en qué nivel estás y qué toca ahora para construir tu tranquilidad.',
      },
    ],
  },

  tools: {
    eyebrow: 'Herramientas',
    title: rich(
      { t: 'Todo lo que necesitas para ' },
      { t: 'tomar el control', accent: true },
      { t: '.' },
    ),
    lead: 'Cada herramienta explicada a detalle — y cómo usarla bien.',
    items: {
      registro: {
        eyebrow: 'Registro',
        title: 'Anota cada movimiento en segundos',
        lead: 'La bitácora de tu dinero. Cada ingreso, gasto o ahorro es una línea. Es la única fuente de verdad: todo lo demás se calcula a partir de aquí.',
        steps: [
          'Pulsa el botón + de la barra para abrir el formulario.',
          'Elige el tipo: Ingreso, Gasto o Ahorro — las categorías cambian según el tipo.',
          'Escribe importe y concepto; la fecha usa máscara DD/MM/AAAA.',
          'Marca “Fijo” si se repite cada mes y “Pagado” o déjalo pendiente.',
        ],
        features: [
          'Ingreso · Gasto · Ahorro',
          'Fijos que se repiten solos',
          'Pagado / Pendiente',
          'Separadores por día',
        ],
      },
      dashboard: {
        eyebrow: 'Dashboard',
        title: 'Tu mes entero, de un vistazo',
        lead: 'El indicador estrella es el Dinero restante = Ingresos − Gastos − Ahorros. Debajo, presupuesto vs. real, reparto por categoría y el cierre mensual. Cámbialo por día, semana o mes.',
        steps: [
          'Elige el mes en el carrusel superior o abre el calendario para saltar a una fecha.',
          'Cambia el periodo: Día, Semana o Mes según lo que quieras revisar.',
          'Mira tu Dinero restante y la barra de presupuesto usado.',
          'Baja al Check mensual: pendientes de pago y categorías pasadas de presupuesto.',
        ],
        features: [
          'Dinero restante',
          'Presupuesto vs. real',
          'Reparto de gastos',
          'Día · Semana · Mes',
          'Check mensual',
          'Moneda secundaria',
        ],
      },
      conversor: {
        eyebrow: 'Conversor de divisas',
        title: 'Cambia de moneda sin conexión',
        lead: 'Convierte entre divisas con el último tipo de cambio guardado en tu iPhone. Funciona en el avión, en el metro o sin datos: los tipos viven contigo.',
        steps: [
          'Abre el conversor desde el Dashboard.',
          'Elige la moneda de origen y la de destino.',
          'Escribe la cantidad y ve la conversión al instante.',
          'Define tu moneda secundaria para verla también en el Dashboard.',
        ],
        features: ['Múltiples divisas', 'EUR · USD · GBP · NOK…', 'Tipos guardados offline'],
      },
      ajustes: {
        eyebrow: 'Ajustes y seguridad',
        title: 'Tu app, tus reglas, tus datos',
        lead: 'Protege COOPER con Face ID, haz copias de seguridad que solo tú controlas, activa recordatorios y elige tema e idioma. Nada de esto sale de tu dispositivo.',
        steps: [
          'Activa el bloqueo con Face ID para que solo tú entres.',
          'Exporta una copia de seguridad y guárdala donde quieras; restáurala cuando la necesites.',
          'Programa un recordatorio diario para no olvidarte de apuntar.',
          'Cambia el tema (claro / oscuro / automático) y el idioma (español / inglés).',
        ],
        features: [
          'Bloqueo con Face ID',
          'Export / Restaurar',
          'Recordatorio diario',
          'Tema e idioma',
          'Datos no recopilados',
        ],
      },
    },
    widgets: {
      eyebrow: 'Widgets de iOS',
      title: 'Tus finanzas en la pantalla de inicio',
      lead: 'Añade el widget de COOPER y ve tu Dinero restante y tu nivel de la Escalera sin abrir la app. Mantén pulsado en la pantalla de inicio, toca “+” y elige COOPER.',
      features: ['Dinero restante', 'Tamaño pequeño y mediano'],
    },
  },

  escalera: {
    eyebrow: 'La Escalera del ahorro',
    title: rich(
      { t: 'El método que te dice qué hacer con tu dinero, ' },
      { t: 'ahora', accent: true },
      { t: '.' },
    ),
    lead: 'Cinco niveles, uno cada vez. COOPER sabe en cuál estás por tus propios números y te marca el siguiente paso. Toca un nivel para verlo.',
    detailBadge: 'Nivel',
    cooperLabel: 'En COOPER:',
    levels: [
      {
        title: 'Colchón de 1.000 €',
        tag: 'Empezar',
        what: 'Un pequeño fondo para los imprevistos del día a día: la nevera que se rompe, la multa, el diente. Evita que un susto pequeño te devuelva a los números rojos.',
        cooper: 'COOPER mide tu ahorro líquido y te muestra cuánto te falta para llegar a los 1.000 €.',
      },
      {
        title: 'Deudas caras',
        tag: 'Liberar',
        what: 'Liquida las deudas de interés alto (tarjetas, préstamos al consumo). Cada euro que pagas ahí rinde más que cualquier inversión.',
        cooper: 'Registras cada deuda con su saldo e interés; COOPER proyecta cuándo la liquidas y te avisa cuál atacar primero.',
      },
      {
        title: 'Fondo de emergencia',
        tag: 'Blindar',
        what: 'De 3 a 6 meses de tus gastos, para aguantar un golpe grande sin endeudarte: quedarte sin trabajo, una mudanza forzada, una baja.',
        cooper: 'Calcula el objetivo a partir de tus gastos reales del Registro y sigue tu progreso mes a mes.',
      },
      {
        title: 'Tu futuro',
        tag: 'Crecer',
        what: 'Con la base blindada, empiezas a construir a largo plazo: inversión, jubilación, ese dinero que trabaja por ti mientras duermes.',
        cooper: 'El ahorro tipo “inversión” del Registro alimenta este nivel y separa el largo plazo del gasto.',
      },
      {
        title: 'Objetivos personales',
        tag: 'Soñar',
        what: 'Tus metas con nombre y apellido: un viaje, la entrada de un piso, un coche. Ahorro con propósito, no solo por ahorrar.',
        cooper: 'Creas metas con cifra objetivo y dinero apartado (modelo de sobres) y ves una barra de progreso por cada una.',
      },
    ],
    cards: [
      {
        title: 'Registro de deudas',
        text: 'Anota cada deuda con su saldo e interés. COOPER proyecta la fecha de liquidación y prioriza las más caras, integrándolo en el nivel 2 de la Escalera.',
      },
      {
        title: 'Objetivos personales',
        text: 'Crea metas de ahorro con cifra objetivo y dinero apartado. El modelo de sobres reparte tu ahorro sin mover el Registro, con una barra de progreso por meta.',
      },
    ],
  },

  theme: {
    eyebrow: 'Diseño',
    title: rich(
      { t: 'Bonita a oscuras. Y a la ' },
      { t: 'luz', accent: true },
      { t: '.' },
    ),
    lead: 'Números gigantes y redondeados, tarjetas suaves y un único acento naranja. El modo oscuro OLED es la estrella; el claro es crema editorial. Se adapta solo a tu iPhone o lo eliges tú.',
    dark: 'Oscuro',
    light: 'Claro',
    toggleAria: 'Elegir tema',
  },

  privacy: {
    eyebrow: 'Privacidad',
    title: rich({ t: 'Tus datos no salen de tu ' }, { t: 'iPhone', accent: true }, { t: '.' }),
    lead: 'La mayoría de las apps de finanzas viven de tus datos. COOPER vive de que le pagues una vez. Por eso no necesita ni ver tu banco.',
    sealTitle: 'Datos no recopilados',
    sealSub: 'Privacidad del App Store · Ningún dato recopilado',
    points: [
      { t: 'Sin cuenta ni registro', s: 'Abres la app y empiezas. No hay email, no hay contraseña, no hay perfil.' },
      { t: 'Sin conectar el banco', s: 'COOPER nunca pide acceso a tus cuentas. Tú anotas; nadie fisgonea.' },
      { t: 'Todo en el dispositivo', s: 'Tus movimientos viven en tu iPhone, no en un servidor. Offline-first de verdad.' },
      { t: 'Bloqueo con Face ID', s: 'Protege la app con tu cara. Solo tú entras a tus finanzas.' },
      { t: 'Tú controlas tus copias', s: 'Exporta e importa tus datos cuando quieras. Son tuyos, no nuestros.' },
      { t: '“Datos no recopilados”', s: 'Es la etiqueta de privacidad que declaramos en el App Store. Cero recopilación.' },
    ],
  },

  pricing: {
    eyebrow: 'Precio',
    title: rich({ t: 'Gratis para llevar las cuentas. ' }, { t: 'Una vez', accent: true }, { t: ' por la guía.' }),
    lead: 'Descarga COOPER y controla tu dinero gratis, sin cuenta y sin anuncios. La capa que te guía se desbloquea con un único pago — nunca una suscripción.',
    freeFlag: 'Descarga gratis',
    freePrice: 'Gratis',
    freeNote: 'Sin cuenta, sin cuenta atrás de prueba, sin anuncios. Tus cuentas y tu mes son gratis para siempre.',
    freeIncluded: [
      'Registro ilimitado de ingresos, gastos y ahorros',
      'Dashboard del mes: dinero restante, totales y presupuesto vs. real manual',
      'Carrusel de resumen mensual y reparto de gastos',
      'Widget pequeño de iOS',
      'Bloqueo con Face ID, temas, idiomas y copia de seguridad completa',
    ],
    proFlag: 'COOPER Pro · pago único',
    proPrice: '4,99 €',
    proNote: 'Se paga una vez y es tuya — En Familia incluido, y todas las futuras actualizaciones de la v1.',
    proIncluded: [
      'La Escalera del ahorro completa, con deudas y Check mensual',
      'Presupuestos automáticos 50/30/20',
      'Objetivos personales de ahorro',
      'Saldo acumulado y vistas por día y semana',
      'Conversor de divisas y moneda secundaria',
      'Widgets grande y de pantalla de bloqueo',
    ],
    compareTitle: 'La cuenta que sale a cuenta',
    cooperLabel: 'COOPER Pro',
    cooperValue: '4,99 € · una vez',
    rivalLabel: 'App de suscripción típica',
    rivalValue: '≈ 120 € / año',
    compareNote:
      'Un solo mes de una suscripción de 10 €/mes ya cuesta el doble que COOPER entera. El primer año, veinticuatro veces más. Y COOPER sigue siendo tuya el segundo, y el tercero.',
  },

  suggestions: {
    eyebrow: 'Tu voz cuenta',
    title: rich({ t: '¿Qué le falta a ' }, { t: 'COOPER', accent: true }, { t: '?' }),
    lead: 'COOPER lo construye una persona, y lo mejora con lo que le pides. Cuéntame qué herramienta te gustaría, qué cambiarías o qué te ha encantado.',
    notes: [
      'Va directa a mi bandeja de entrada.',
      'Sin cuenta, sin spam, sin compartir tu correo.',
      'Leo todas. Las mejores acaban en la app.',
    ],
    nameLabel: 'Nombre',
    optional: '(opcional)',
    namePh: 'Cómo te llamas',
    emailLabel: 'Email',
    emailPh: 'Para responderte',
    ideaLabel: 'Tu sugerencia',
    ideaPh: 'Me encantaría que COOPER pudiera…',
    submit: 'Enviar sugerencia',
    sending: 'Enviando…',
    errorMsg: 'No se pudo enviar. Escríbeme a',
    privacyNote: 'Al enviar, tu mensaje llega a',
    privacyNote2: '. Nada más.',
    doneTitle: '¡Gracias, de verdad!',
    doneText: 'Tu idea ha llegado. Si dejaste tu correo, quizá te escriba.',
    doneAgain: 'Enviar otra',
  },

  finalCta: {
    badge: 'Muy pronto en el App Store',
    badgeLive: 'Ya en el App Store',
    title: rich({ t: 'Pon tus finanzas en orden. ' }, { t: 'De una vez.', accent: true }),
    lead: 'COOPER llega pronto a iPhone. Déjame tu correo y serás de los primeros en saberlo el día del lanzamiento.',
    leadLive: 'Descarga COOPER gratis y empieza hoy. COOPER Pro desbloquea la capa que te guía con un único pago de 4,99 €.',
    emailPh: 'tu@correo.com',
    notify: 'Avísame',
    notifyDone: '¡Hecho! Te aviso en el lanzamiento.',
    sending: '…',
    errorMsg: 'Algo falló. Escríbeme a',
    srLabel: 'Tu correo',
  },

  footer: {
    tagline:
      'Finanzas personales gratis, privadas y bilingües. Registra, presupuesta y sube la Escalera — todo en tu iPhone.',
    madeIn: '🌍 Español e inglés',
    cols: [
      {
        title: 'Producto',
        links: [
          { href: '#como', label: 'Cómo funciona' },
          { href: '#escalera', label: 'La Escalera' },
          { href: '#privacidad', label: 'Privacidad' },
          { href: '#precio', label: 'Precio' },
        ],
      },
      {
        title: 'Herramientas',
        links: [
          { href: '#registro', label: 'Registro' },
          { href: '#dashboard', label: 'Dashboard' },
          { href: '#conversor', label: 'Conversor' },
          { href: '#ajustes', label: 'Ajustes y seguridad' },
        ],
      },
      {
        title: 'Más',
        links: [
          { href: '/es/#sugerencias', label: 'Sugerencias' },
          { href: '/es/#descargar', label: 'Descargar' },
          { href: '/es/privacidad/', label: 'Política de privacidad' },
          { href: '/es/terminos/', label: 'Términos de uso' },
          { href: '/es/aviso-legal/', label: 'Aviso legal' },
        ],
      },
    ],
    copyright: '© 2026 COOPER · Sergi Sarrió. Todos los derechos reservados.',
    trademark:
      'COOPER™ y su identidad visual son marcas de su autor. Contenido protegido por derechos de autor.',
    langLabel: 'Idioma',
    social: {
      label: 'COOPER en redes sociales',
      instagram: 'COOPER en Instagram',
    },
  },

  legal: {
    back: 'Volver a COOPER',
    updatedLabel: 'Última actualización',
    updated: '22 de julio de 2026',
    identityTitle: 'Titular',
    labels: {
      owner: 'Titular',
      taxId: 'NIF',
      address: 'Domicilio',
      email: 'Correo electrónico',
      country: 'País',
    },
    contactTitle: 'Contacto',
    contactLead: 'Cualquier duda sobre este documento, escribe a',
    otherDocs: 'Otros documentos legales',

    privacy: {
      title: 'Política de privacidad',
      summary:
        'COOPER guarda tus finanzas en tu iPhone. Sin cuenta, sin servidores, sin analítica, sin anuncios.',
      sections: [
        {
          h: 'La versión corta',
          p: [
            'COOPER no tiene backend. Tus movimientos, presupuestos, deudas y metas se escriben en tu dispositivo y ahí se quedan. No hay cuenta que crear, no hay nada que sincronizar y dentro de la app no hay código de analítica ni de publicidad. Nadie —tampoco su desarrollador— puede leer tus finanzas.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Qué guarda la app, y dónde',
          p: [
            'Todo lo que escribes en COOPER —ingresos, gastos, ahorros, presupuestos, movimientos fijos, deudas, metas, cierres mensuales y tus ajustes— se escribe en el contenedor privado de la app en tu iPhone, protegido por el propio iOS.',
          ],
          list: [
            'No se sube a ningún sitio.',
            'Sale de tu dispositivo solo cuando tú exportas una copia de seguridad — y entonces va únicamente a donde tú la mandes.',
            'Si borras la app, se borran los datos con ella.',
            '«Borrar los datos de Cooper», en Ajustes, elimina tus registros cuando quieras.',
          ],
          tail: [],
        },
        {
          h: 'La única conexión que hace la app',
          p: [
            'Una sola función sale a internet: el conversor de divisas, que descarga tipos de cambio de referencia de la API pública Frankfurter (api.frankfurter.dev). La petición pide un rango de tipos con base en el euro y no lleva ningún dato tuyo: ni importes, ni registros, ni identificador. Como cualquier petición web, sí expone tu dirección IP a ese servicio. Los tipos se guardan en caché en el dispositivo, así que el conversor sigue funcionando sin conexión.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Esta web',
          p: [
            'Este sitio son un puñado de páginas estáticas. No pone cookies, no ejecuta analítica y no incrusta rastreadores ni píxeles publicitarios. No hay banner de consentimiento porque no hay nada que consentir.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Los dos formularios de esta web',
          p: [
            'Si envías una sugerencia o te apuntas a la lista de lanzamiento, compartes lo que escribes: un correo electrónico, opcionalmente un nombre, y tu mensaje. Se usa solo para responderte o para avisarte de que COOPER ya está disponible. Nunca se vende, ni se alquila, ni se añade a ninguna lista publicitaria.',
            'La base legal es tu consentimiento, que das al enviar el formulario. El envío se hace a través de Formspree, que actúa como encargado del tratamiento, o directamente al buzón de más abajo desde tu propia aplicación de correo. Puedes pedir que se elimine tu dirección cuando quieras escribiendo a esa misma dirección.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Compras',
          p: [
            'COOPER Pro lo vende Apple a través del App Store. Apple procesa el pago y registra la titularidad; la app la verifica en el dispositivo contra los recibos firmados por Apple. Los datos de tu tarjeta no llegan nunca a COOPER ni a su desarrollador, que solo recibe los informes de ventas agregados que facilita Apple. Esa parte de la transacción se rige por la política de privacidad de Apple.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Tus derechos',
          p: [
            'Conforme al RGPD puedes solicitar el acceso a tus datos personales, su rectificación o su supresión, limitar u oponerte a su tratamiento, y presentar una reclamación ante una autoridad de control — en España, la Agencia Española de Protección de Datos (aepd.es).',
            'En la práctica, los únicos datos personales que llegan a existir son los que hayas enviado por un formulario de esta web. Las finanzas que viven dentro de la app no nos son accesibles en absoluto, así que ahí no hay nada que podamos entregar ni borrar en tu nombre.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Menores',
          p: [
            'COOPER no se dirige a menores de 14 años, y no se recogen conscientemente datos de ellos.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Cambios en esta política',
          p: [
            'Si esta política cambia, la nueva versión se publica en esta página con una fecha nueva arriba. Los cambios relevantes que afecten a la app se anuncian además en las notas de versión del App Store.',
          ],
          list: [],
          tail: [],
        },
      ],
    },

    terms: {
      title: 'Términos de uso',
      summary: 'Las condiciones con las que puedes usar COOPER y comprar COOPER Pro.',
      sections: [
        {
          h: 'Aceptación',
          p: [
            'Al descargar o usar COOPER aceptas estos términos. Si no estás de acuerdo con ellos, no uses la app. Tu uso queda además sujeto al Contrato de licencia de usuario final para aplicaciones con licencia de Apple, que se aplica a toda app distribuida en el App Store.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Qué es COOPER — y qué no es',
          p: ['COOPER es una herramienta de contabilidad personal. Registra lo que tú le dices y hace aritmética con ello.'],
          list: [
            'No es asesoramiento financiero, de inversión, fiscal ni legal.',
            'No es un banco, ni un servicio de pago, ni un bróker, y nunca mueve dinero real.',
            'No se conecta a tus cuentas bancarias.',
            'La Escalera del ahorro es un método educativo, no una recomendación adaptada a tus circunstancias.',
          ],
          tail: [
            'Lo que decidas hacer con tu dinero lo decides tú. Antes de actuar sobre algo importante, consulta a un profesional cualificado.',
          ],
        },
        {
          h: 'Licencia',
          p: [
            'Obtienes una licencia personal, no exclusiva e intransferible para usar COOPER en dispositivos de tu propiedad o bajo tu control, según permiten los términos del App Store. No puedes revenderla, alquilarla, descompilarla ni redistribuir su contenido o su diseño. COOPER™, su nombre, su identidad visual y los contenidos de esta web pertenecen a su autor y están protegidos por la normativa de propiedad intelectual y de marcas.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Versión gratuita y COOPER Pro',
          p: [
            'COOPER es gratis de descargar y gratis de usar para el Registro y para tu Dashboard del mes. COOPER Pro es una única compra integrada no consumible de 4,99 € que desbloquea de forma permanente las funciones que se listan en la sección de precio de esta web. No es una suscripción: no se renueva nada y no caduca nada.',
          ],
          list: [
            'La compra queda asociada a tu cuenta de Apple, y En Familia está activado.',
            '¿Has reinstalado la app? «Restaurar compras», en Ajustes, la recupera.',
            'Los precios pueden cambiar para futuros compradores; una compra ya hecha no se revoca nunca.',
          ],
          tail: [],
        },
        {
          h: 'Pagos, reembolsos y desistimiento',
          p: [
            'Apple es el vendedor. Todos los pagos, facturas y reembolsos los gestiona Apple conforme a sus propias condiciones, así que una solicitud de reembolso se dirige a Apple (reportaproblem.apple.com), no al desarrollador.',
            'Al tratarse de contenido digital de entrega inmediata, el derecho legal de desistimiento de 14 días deja de ser aplicable una vez comenzada la ejecución, conforme al artículo 16.m) de la Directiva 2011/83/UE y al artículo 103.m) del texto refundido de la Ley General para la Defensa de los Consumidores y Usuarios (RDL 1/2007). Esto no afecta a la práctica de reembolsos de Apple, más generosa, ni a tu garantía legal de conformidad si el producto es defectuoso.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Sin garantía, y responsabilidad',
          p: [
            'COOPER se ofrece «tal cual». Está construida con cuidado y sus motores de cálculo están cubiertos por pruebas automáticas, pero ningún software está libre de defectos, y se ofrece sin garantía de que funcione ininterrumpidamente o sin errores.',
            'En la máxima medida que permita la ley, el desarrollador no responde de daños indirectos o consecuenciales, del lucro cesante ni de las decisiones financieras tomadas a partir de la app. Nada de lo anterior limita la responsabilidad por dolo o culpa grave, ni ninguna responsabilidad que no pueda excluirse conforme a la normativa española de consumo — incluida tu garantía legal de conformidad.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Tus datos son responsabilidad tuya',
          p: [
            'Como COOPER guarda todo en tu dispositivo y en ningún otro sitio, no existe una copia que nadie pueda restaurarte. Borrar la app, perder el dispositivo o restablecerlo destruye los registros. Exporta una copia de seguridad con regularidad —Ajustes → Copia de seguridad— y guárdala en un sitio seguro.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Disponibilidad y cambios',
          p: [
            'Las funciones pueden añadirse, cambiar o retirarse entre versiones, y el soporte se limita a lo razonable para un producto mantenido por una sola persona. Estos términos pueden actualizarse; la versión en vigor es la publicada en esta página, con su fecha arriba.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Ley aplicable',
          p: [
            'Se aplica la ley española. Si eres consumidor con residencia en la Unión Europea, conservas la protección de las normas imperativas de tu país de residencia y puedes acudir a sus tribunales. La plataforma de resolución de litigios en línea de la Comisión Europea está disponible en ec.europa.eu/consumers/odr.',
          ],
          list: [],
          tail: [],
        },
      ],
    },

    notice: {
      title: 'Aviso legal',
      summary:
        'Datos de titularidad e identificación de esta web, conforme a la Ley 34/2002 (LSSI-CE).',
      sections: [
        {
          h: 'Objeto de esta web',
          p: [
            'Esta web presenta COOPER, una app de finanzas personales para iOS, y permite a quien la visita enviar sugerencias o pedir que se le avise cuando se publique. Aquí no se vende nada directamente: la app se distribuye exclusivamente a través del App Store de Apple.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Condiciones de uso del sitio',
          p: [
            'Navegar por esta web te convierte en usuario de ella e implica aceptar este aviso. Te comprometes a usarla conforme a la ley, a no intentar dañarla y a no introducir nada que pueda perjudicar su funcionamiento.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Propiedad intelectual',
          p: [
            'El nombre COOPER, su logotipo, su identidad visual, las maquetas de la interfaz, los textos y el código fuente de esta web pertenecen a su autor. No está permitido reproducirlos, distribuirlos ni comunicarlos públicamente sin autorización escrita. Citar con atribución y enlace es bienvenido.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Enlaces a terceros',
          p: [
            'Esta web enlaza a sitios de terceros —el App Store de Apple, entre ellos— que no controla y de cuyo contenido no se hace responsable.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Protección de datos',
          p: [
            'Los datos personales se tratan como se describe en la Política de privacidad, enlazada al final de esta página. En resumen: esta web no pone cookies ni ejecuta analítica, y los únicos datos que llegan a recibirse son los que tú decidas escribir en uno de sus dos formularios.',
          ],
          list: [],
          tail: [],
        },
        {
          h: 'Ley aplicable',
          p: ['Este aviso se rige por la ley española.'],
          list: [],
          tail: [],
        },
      ],
    },
  },

  screens: {
    dashboard: {
      title: 'Dashboard',
      remainingLabel: 'Dinero restante · Julio',
      amount: '1.240,50 €',
      budgetChip: 'Presupuesto 68%',
      onTrackChip: 'A tiempo',
      income: 'Ingresos',
      incomeVal: '2.100 €',
      expenses: 'Gastos',
      expensesVal: '860 €',
      shareTitle: 'Reparto de gastos',
      legend: ['Hogar', 'Súper', 'Ocio', 'Otros'],
    },
    registro: {
      title: 'Registro',
      periods: ['Mes', 'Semana', 'Día'],
      today: 'Hoy · 12 jul',
      rows: [
        { t: 'Nómina', s: 'Ingreso · Nómina', amt: '+2.100,00 €' },
        { t: 'Alquiler', s: 'Gasto fijo · Hogar', amt: '−650,00 €' },
        { t: 'Compra semanal', s: 'Variable · Súper', amt: '−72,30 €' },
        { t: 'Luz', s: 'Gasto fijo · Hogar', amt: '−41,90 €' },
      ],
      addTitle: 'Añadir movimiento',
      addSub: 'Ingreso · Gasto · Ahorro',
    },
    escalera: {
      title: 'La Escalera',
      pct: '62%',
      levelOf: 'Nivel 3 de 5',
      steps: ['Colchón de 1.000 €', 'Deudas caras', 'Fondo de emergencia', 'Tu futuro', 'Objetivos'],
    },
    converter: {
      title: 'Conversor',
      rateLabel: 'Tipo de cambio',
      rateVal: '1 EUR = 1,0840 USD',
      rateNote: 'Guardado en tu iPhone · funciona sin conexión',
      eur: '100,00',
      usd: '108,40',
    },
    ajustes: {
      title: 'Ajustes',
      faceId: 'Bloqueo con Face ID',
      backup: 'Copia de seguridad',
      secondaryCurrency: 'Moneda secundaria',
      theme: 'Tema',
      themeVal: 'Automático',
      reminder: 'Recordatorio diario',
      sealTitle: 'Datos no recopilados',
      sealSub: 'Nada sale de tu iPhone.',
    },
    widget: {
      left: 'Restante',
      leftVal: '1.240 €',
      ladder: 'La Escalera',
      level: 'Nivel 3',
      sub: 'Fondo de emergencia',
    },
  },
};

export const dictionaries: Record<Lang, Dict> = { en, es };

export function getDictionary(lang: Lang): Dict {
  return dictionaries[lang] ?? dictionaries[defaultLocale];
}

/** The path for a locale ('' for English at `/`, '/es/' for Spanish). */
export function localePath(lang: Lang): string {
  return lang === defaultLocale ? '' : `/${lang}/`;
}

/**
 * Legal documents live at localised URLs (readable in each language, and they
 * are what the App Store listing and the in-app paywall link to).
 */
export const LEGAL_PATHS = {
  privacy: { en: '/privacy/', es: '/es/privacidad/' },
  terms: { en: '/terms/', es: '/es/terminos/' },
  notice: { en: '/legal/', es: '/es/aviso-legal/' },
} as const satisfies Record<string, Record<Lang, string>>;

export type LegalDoc = keyof typeof LEGAL_PATHS;

export function legalPath(doc: LegalDoc, lang: Lang): string {
  return LEGAL_PATHS[doc][lang];
}
