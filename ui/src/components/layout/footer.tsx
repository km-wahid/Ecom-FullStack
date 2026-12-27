import Link from "@/components/ui/link";
import { store } from "@/lib/settings";
import styles from "./layout.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.footerGrid}`}>
        <div className={styles.footerBrand}>
          <Link className={styles.wordmark} href="/">
            {store.name}
            <span className={styles.logoDot}>.</span>
          </Link>
          <p>
            Thoughtful finds.
            <br />A little better, every day.
          </p>
          <span>Made for everyday life in Bangladesh.</span>
        </div>
        <div>
          <h2>Explore</h2>
          <Link href="/shop">Shop all</Link>
          <Link href="/shop?sort=newest">New arrivals</Link>
          <Link href="/account">Your account</Link>
          <Link href="/collections">Collections</Link>
        </div>
        <div>
          <h2>Here to help</h2>
          <Link href="/support">Customer support</Link>
          <Link href="/information/shopping">Shopping information</Link>
          <Link href="/information/faq">Frequently asked questions</Link>
          <Link href="/information/privacy">Privacy</Link>
        </div>
        <div className={styles.footerNote}>
          <h2>A more considered everyday.</h2>
          <p>
            Good design. Useful details. Small things you’ll reach for again and
            again.
          </p>
          <Link className="underlined-link" href="/information/about">
            A little about us <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
      <div className={`container ${styles.footerBottom}`}>
        <span>
          © {new Date().getFullYear()} {store.name}
        </span>
        <span>Bangladesh · BDT ৳</span>
      </div>
    </footer>
  );
}
