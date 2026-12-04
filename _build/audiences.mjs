// Evergreen landing pages: who needs a trademark watch and why. Classes drive the "recent filings" block.
export const AUDIENCES = [
    {
        slug: 'etsy-sellers', name: 'Etsy sellers', classes: [25, 14, 16, 18, 21, 28, 3, 20],
        title: 'Trademark watch for Etsy sellers',
        lead: 'Your shop name is your brand. Get an e-mail when someone files a US trademark that looks or sounds like it, before it can be used against your listings.',
        points: [
            ['Shop names get copied', 'Successful Etsy shop names and product lines are often filed as trademarks by other sellers. A registered mark can later be used to file IP complaints against similar listings.'],
            ['Most small sellers never see the filing', 'New applications appear quietly in USPTO data. Without a watch, the first sign is usually a takedown notice, long after the 30-day opposition window has closed.'],
            ['Cheap enough for a one-person shop', 'Clashbell costs $5/month (or $45/year) for one name, with no contract, and $15/month for five names.'],
        ],
    },
    {
        slug: 'shopify-brands', name: 'Shopify and DTC brands', classes: [25, 3, 18, 21, 5, 35, 20, 9],
        title: 'Trademark watch for Shopify and DTC brands',
        lead: 'Know the day a look-alike or sound-alike of your brand is filed at the USPTO, while you still have time to act.',
        points: [
            ['Copycats file early', 'When a DTC brand starts getting attention, similar names often appear in new trademark filings within months, sometimes in neighbouring product classes.'],
            ['Timing is everything', 'Once an application is published, you have 30 days to oppose it or request an extension. Clashbell alerts you when it is filed and again when it is published, with the deadline.'],
            ['Built for small teams', 'One short e-mail when something looks similar. No dashboards to check, no annual contract.'],
        ],
    },
    {
        slug: 'amazon-sellers', name: 'Amazon sellers', classes: [21, 28, 9, 3, 20, 18, 8, 11],
        title: 'Trademark watch for Amazon sellers',
        lead: 'Your trademark is what protects your listings and your Brand Registry. Find out when someone files a similar mark that could be used against you.',
        points: [
            ['Trademarks power Brand Registry', 'Amazon Brand Registry relies on a registered or pending trademark. A competitor with a similar registered mark can use it to report your listings.'],
            ['Hijackers file look-alikes', 'Sellers report competitors filing near-identical marks in the same product classes. Catching the application early gives you options.'],
            ['Every business day', 'Clashbell compares every new USPTO application against your marks each business day and e-mails you only when there is a likely clash.'],
        ],
    },
    {
        slug: 'clothing-brands', name: 'clothing and streetwear brands', classes: [25, 18, 14, 35, 26],
        title: 'Trademark watch for clothing and streetwear brands',
        lead: 'Class 25 is one of the busiest classes at the USPTO. Get alerted when a new apparel filing looks or sounds like your brand.',
        points: [
            ['The most crowded class', 'Clothing (class 25) gets thousands of new US applications every month, so similar names are common and conflicts are frequent.'],
            ['Sound-alikes matter', 'We catch spelling tricks and sound-alikes (KWIK vs QUICK), marks that contain yours, and one-letter changes.'],
            ['Act inside the window', 'After publication you have 30 days to oppose. We include the deadline in every published-mark alert.'],
        ],
    },
    {
        slug: 'beauty-brands', name: 'beauty and skincare brands', classes: [3, 5, 44, 21, 35],
        title: 'Trademark watch for beauty and skincare brands',
        lead: 'Cosmetics and skincare names are filed constantly. Hear about similar filings in class 3 and related classes the next business day.',
        points: [
            ['A fast-moving category', 'New beauty and skincare brands launch every week, and many file trademarks before launch. Similar names in class 3 are common.'],
            ['Related classes too', 'Watch class 3 (cosmetics), class 5 (supplements and medicated products) and class 44 (beauty services), or every class.'],
            ['Clear, short alerts', 'Each alert shows the mark, the owner, the classes, a similarity score and a link to the official USPTO record.'],
        ],
    },
    {
        slug: 'supplement-brands', name: 'supplement and wellness brands', classes: [5, 29, 30, 32, 3],
        title: 'Trademark watch for supplement and wellness brands',
        lead: 'Get an e-mail when someone files a US trademark close to your supplement or wellness brand in class 5 or nearby classes.',
        points: [
            ['Class 5 is busy', 'Dietary supplements, vitamins and protein products attract many similar names, often across classes 5, 29, 30 and 32.'],
            ['Marketplaces enforce trademarks', 'A similar registered mark held by someone else can lead to listing complaints and lost sales channels.'],
            ['From $5/month', 'One name on Starter, five on Pro for $15/month. 14-day free trial, no card.'],
        ],
    },
    {
        slug: 'food-and-beverage-brands', name: 'food and beverage brands', classes: [30, 29, 32, 33, 43],
        title: 'Trademark watch for food, coffee and beverage brands',
        lead: 'Coffee roasters, snack makers, breweries and drink brands: know when a similar name is filed at the USPTO.',
        points: [
            ['Names collide across classes', 'Food and drink marks often clash between classes 29, 30, 32 and 33, so a watch across related classes catches more.'],
            ['Breweries and distilleries', 'Craft beer and spirits names are famously crowded. Early notice of a similar filing gives you time to respond.'],
            ['Daily, not monthly', 'Traditional watch reports arrive monthly. Clashbell checks every business day.'],
        ],
    },
    {
        slug: 'software-and-apps', name: 'software, SaaS and app makers', classes: [9, 42, 35, 41, 38],
        title: 'Trademark watch for software, SaaS and app makers',
        lead: 'Your product name is your distribution. Get alerted when a similar mark is filed for software or tech services.',
        points: [
            ['Classes 9 and 42', 'Software products (class 9) and SaaS/tech services (class 42) receive thousands of new applications a month.'],
            ['App stores act on trademarks', 'App stores and marketplaces handle trademark complaints. A similar registered mark held by someone else can become a problem.'],
            ['No legal jargon', 'Plain-English alerts with a similarity score and the official record, so you can decide quickly whether to call an attorney.'],
        ],
    },
    {
        slug: 'restaurants', name: 'restaurants, cafés and food trucks', classes: [43, 30, 29, 35, 32],
        title: 'Trademark watch for restaurants and cafés',
        lead: 'Planning to grow or franchise? Know when someone files a US trademark close to your restaurant or café name.',
        points: [
            ['Local names, national filings', 'A restaurant name used locally can be filed nationally by someone else. Their registration can complicate expansion.'],
            ['Class 43 and food classes', 'Watch restaurant services (class 43) plus the food and drink classes you sell in.'],
            ['Set and forget', 'Add your name once. You only hear from us when something looks similar, plus a short weekly all-clear.'],
        ],
    },
    {
        slug: 'creators-and-podcasters', name: 'creators, YouTubers and podcasters', classes: [41, 9, 25, 35, 38],
        title: 'Trademark watch for creators and podcasters',
        lead: 'Your channel or show name is a brand. Get alerted when someone files a similar US trademark for entertainment, media or merch.',
        points: [
            ['Show names get filed', 'Podcast and channel names are sometimes filed as trademarks by others, especially once they gain an audience.'],
            ['Merch counts too', 'Watch entertainment (class 41), media (classes 9 and 38) and clothing (class 25) if you sell merch.'],
            ['Affordable', 'Starter is $5/month for one name, or $45/year. Cancel anytime.'],
        ],
    },
    {
        slug: 'agencies-and-attorneys', name: 'agencies and trademark attorneys', classes: [35, 42, 9, 25, 3],
        title: 'Low-cost trademark watch for agencies and attorneys',
        lead: 'Monitor up to 25 client marks for $49/month, with one daily digest and opposition deadlines in every alert.',
        points: [
            ['One digest for all clients', 'All matches for all your watched marks arrive in a single e-mail each business day.'],
            ['Opposition deadlines included', 'Published-mark alerts include the 30-day deadline, so nothing slips.'],
            ['A screening layer, not a substitute', 'Clashbell is an automated first pass on USPTO word marks. It complements, not replaces, professional searching.'],
        ],
    },
];
