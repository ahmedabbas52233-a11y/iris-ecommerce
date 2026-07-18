export const PAGES = {
  'who-we-are': {
    title: 'Who We Are',
    body: [
      "IRIS started as a small unstitched-lawn counter in a single store, built on the idea that a printed suit should hold up to a second and third season, not just the first wash. That focus on cloth quality over trend-chasing is still the whole premise of the brand.",
      "Every collection is designed in-house, printed on combed cotton lawn sourced from mills we've worked with for years, and finished by hand for the details — the neckline embroidery, the pico edging on a dupatta — that a machine alone tends to get wrong.",
      "We keep the catalog deliberately small each season. Fewer prints, but each one tested against real washing and real wear before it goes to production.",
    ],
  },
  careers: {
    title: 'Careers',
    body: [
      "IRIS is a small team by design — design, production, and customer care each run lean, which means everyone on the team ends up close to the product, not several layers removed from it.",
      "We hire in bursts around seasonal launches, mostly for production coordination, retail, and customer support roles. There is no running list of open roles on this page yet; when there is, it will be posted here first.",
      "For now, if you think there's a specific gap we're missing, write to careers@iris.example with what you'd want to work on. Generic \"send me your CV for anything\" messages are, realistically, the ones we're slowest to get to.",
    ],
  },
  stores: {
    title: 'Store Locations',
    body: [
      "IRIS is an online-first brand. At the moment, the full collection is only available through this website — there is no walk-in retail location yet.",
      "Wholesale and multi-brand stockist requests can be sent to wholesale@iris.example with the store name, city, and the kind of assortment you carry.",
    ],
  },
  contact: {
    title: 'Contact Us',
    body: [
      "For anything about an existing order — dispatch timing, a wrong item, a size exchange — the fastest route is including your order number when you write in, since that's the first thing support will ask for anyway.",
      "Customer care: hello@iris.example, UAN 111-000-000, staffed 10am–7pm, Monday to Saturday.",
      "Press and collaborations: press@iris.example.",
    ],
  },
  dispatch: {
    title: 'Dispatch Timeline',
    body: [
      "Ready to Wear and Essentials pieces that are in stock at the time of order are dispatched within 1–2 business days.",
      "Unstitched lawn is printed and cut to order in higher-demand prints, so dispatch on those can run 3–5 business days during the first two weeks of a new collection launch, and 1–2 business days afterward once initial demand has settled.",
      "Delivery within major cities typically takes an additional 1–3 business days after dispatch; other cities can take 3–5. Order status and any delays that come up are visible from the Account page once you're logged in.",
    ],
  },
  exchange: {
    title: 'Exchange & Refund',
    body: [
      "Unstitched pieces can be exchanged for a different size or print within 7 days of delivery, provided the piece is unwashed, unaltered, and still has its original tags.",
      "Stitched and Ready to Wear pieces can be exchanged for a different size within 7 days under the same condition. Because these are cut and finished per size, we're not able to offer exchanges once a piece has been altered by a tailor.",
      "Refunds are only issued if the item received doesn't match what was ordered, or arrives with a manufacturing fault — in both cases, reach out through the Contact page with photos and your order number and we'll sort it from there.",
    ],
  },
};

export const POLICIES = {
  privacy: {
    title: 'Privacy Policy',
    body: [
      "This is a portfolio/assignment project, not a live business, and no real customer data is collected, sold, or shared with third parties by this codebase.",
      "In a production version of a store like this, this page would cover: what account and order data is stored (name, email, phone, shipping address), why (fulfilling orders, account login), how long it's kept, and how someone can request it be deleted. That's genuinely what belongs here — this note is standing in for that until there's a real data-handling policy to describe.",
    ],
  },
  shipping: {
    title: 'Shipping Policy',
    body: [
      "Orders over Rs. 5,000 ship free. Orders under that threshold have a flat Rs. 250 shipping charge added at checkout — the exact same rule the checkout logic in this project enforces server-side, not just in this paragraph.",
      "Cash on delivery is the only payment method currently wired up in this build. A real store would list its card/wallet processors and any COD availability restrictions by city here.",
    ],
  },
  terms: {
    title: 'Terms of Service',
    body: [
      "By placing an order, you're agreeing to pay the total shown at checkout (subtotal plus any shipping charge), which is calculated from the current listed price of each item at the time of purchase — not a price that can be edited by the customer.",
      "IRIS reserves the right to cancel an order if an item goes out of stock between when it was added to cart and when checkout is completed; in that case, the checkout attempt itself is rejected before any charge would occur (see the Shipping Policy for how stock and pricing are handled).",
      "This project is a coding portfolio piece. It is not a real merchant, and no real transactions occur through it.",
    ],
  },
};
