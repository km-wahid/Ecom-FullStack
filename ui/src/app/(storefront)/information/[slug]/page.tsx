import Link from "@/components/ui/link";
import { notFound } from "@/routing/navigation";
import { store } from "@/lib/settings";
import styles from "./information.module.css";
const pages = {
  about: {
    title: `A little about ${store.name}`,
    intro: "Thoughtful finds for the way you live.",
    paragraphs: [
      `${store.name} is a general lifestyle storefront bringing home, kitchen, everyday and tech essentials into one considered collection.`,
      "Catalog information is supplied by the store API. Order placement and payments are not yet available.",
    ],
  },
  contact: {
    title: "Here to help",
    intro: "Use the customer support form for questions.",
    paragraphs: [
      "You can create a support ticket and read replies through the support page. Guest tickets require the private credential returned when the ticket is created. Do not include payment details.",
      "You can explore products, save favourites and review your bag without an account.",
    ],
  },
  shopping: {
    title: "Shopping information",
    intro: "A clear picture before you buy.",
    paragraphs: [
      "Ordering and payments are not yet available. Select a delivery area in checkout to see the store’s currently configured delivery options. Cancellation and return policies have not been supplied.",
      "The API refreshes bag prices and availability. Checkout can request an informational quote including delivery and taxes. Quotes do not place orders, collect payments or reserve stock.",
    ],
  },
  faq: {
    title: "A few useful answers",
    intro: "Getting to know the storefront.",
    paragraphs: [
      "Can I place an order? Not yet. Checkout ends at order review with submission disabled.",
      "Do I need an account? No. The store keeps a guest bag using cookies. Guest favourites stay in this browser; signing in merges them into your account after a successful API response.",
      "Where do you deliver? Choose a delivery area during checkout to check configured coverage and fees. Ordering is not yet open.",
    ],
  },
  privacy: {
    title: "Your browser, your finds",
    intro: "How the storefront handles shopping information.",
    paragraphs: [
      "The API uses cookies for sessions and guest bags. Guest favourites and up to eight recently viewed product identifiers stay in local storage. Signed-in favourites and saved addresses are stored by the API. You can clear your bag, favourites and browsing history through the storefront.",
      "Checkout drafts and guest support credentials are stored in session storage for this browser tab. Closing the tab normally clears them, although browser restoration may retain them. Guest support credentials can be forgotten from the ticket screen. Contact details entered for accounts, saved addresses or support are sent to the API for those features.",
      "Optional GA4 analytics remain disabled unless explicitly configured for a production build. When enabled, they record shopping interactions using product identifiers and sanitized page categories. Checkout contact details, addresses, private ticket credentials, raw search terms and purchase events are excluded. A complete production privacy policy and consent requirements must be reviewed before launch.",
    ],
  },
};
function getPage(slug: string) {
  return Object.entries(pages).find(([key]) => key === slug)?.[1];
}
export function generateStaticParams() {
  return Object.keys(pages).map((slug) => ({ slug }));
}
export async function loadPage({
  params,
}: {
  params: Record<string, string>;
}) {
  const { slug } = params;
  const page = getPage(slug);
  if (!page) notFound();
  return (
    <article className={`container ${styles.article}`}>
      <p className="eyebrow">{store.name} · A considered everyday</p>
      <h1>{page.title}</h1>
      <p className={styles.intro}>{page.intro}</p>
      {page.paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      {slug === "contact" && (
        <Link className="button" href="/support">
          Customer support
        </Link>
      )}
      {slug === "contact" && store.contactEmail && (
        <a href={`mailto:${store.contactEmail}`}>{store.contactEmail}</a>
      )}
      <Link href="/shop" className="underlined-link">
        Explore the collection →
      </Link>
    </article>
  );
}
