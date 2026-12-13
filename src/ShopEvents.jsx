import { Link } from "react-router-dom";
import { UnifiedHeader } from "./Account.jsx";

function PageFrame({crumb, note, children, shopCart=false}) {
  return <>
    <UnifiedHeader crumbs={[{label:"explore",to:"/explore/"},{label:crumb}]} showCart={shopCart}/>
    {children}
    <footer className="site-footer"><span>hrt.us.mw</span><span>♡</span></footer>
  </>;
}

function PageLink({href, children}) {
  return <a className="shop-events-link" href={href} target="_blank" rel="noopener noreferrer">{children}<span aria-hidden="true">↗</span></a>;
}

export function ShopPage() {
  return <PageFrame crumb="shop" shopCart>
    <main className="page-shell shop-events-page">
      <section className="shop-events-hero">
        <p className="eyebrow">THE HRT STORE</p>
        <h1>little things.<br/><em>made with love.</em></h1>
        <p>merch, artwork and small pieces of hrt to take with you.</p>
        <span className="shop-events-stamp">SHOP <b>♡</b> HRT</span>
      </section>
      <section className="shop-events-section">
        <div className="shop-events-section-heading">
          <div><p className="eyebrow">THE COLLECTION</p><h2>the shop.</h2></div>
          <span className="shop-events-count">01 / COMING SOON</span>
        </div>
        <div className="shop-empty-card">
          <div className="shop-empty-art" aria-hidden="true"><span>hrt</span><b>♡</b><i>001</i></div>
          <div className="shop-empty-copy">
            <span className="shop-status">FIRST DROP — IN THE WORKS</span>
            <h3>something is on its way.</h3>
            <p>the first collection is being put together. expect clothing, accessories, prints and other little things.</p>
            <PageLink href="https://www.instagram.com/heartgallerie/">follow for drop updates</PageLink>
          </div>
        </div>
      </section>
      <section className="shop-category-row" aria-label="Planned shop categories">
        <span>APPAREL</span><span>ACCESSORIES</span><span>PRINTS & ART</span><span>MUSIC</span>
      </section>
    </main>
  </PageFrame>;
}

export function EventsPage() {
  return <PageFrame crumb="events">
    <main className="page-shell shop-events-page events-page">
      <section className="shop-events-hero events-hero">
        <p className="eyebrow">LIVE / IN PERSON</p>
        <h1>see you<br/><em>somewhere.</em></h1>
        <p>shows, little gatherings and nights made to remember.</p>
        <span className="events-hero-mark" aria-hidden="true">✳</span>
      </section>
      <section className="shop-events-section">
        <div className="shop-events-section-heading">
          <div><p className="eyebrow">WHAT'S HAPPENING</p><h2>upcoming events.</h2></div>
          <span className="shop-events-count">LIVE CALENDAR</span>
        </div>
        <div className="events-empty-card">
          <span className="events-empty-icon" aria-hidden="true">♡</span>
          <div><span className="shop-status">NOTHING ANNOUNCED YET</span><h3>the next one is still being planned.</h3><p>when a show is announced, you'll find the date, venue, lineup and RSVP details here.</p></div>
          <PageLink href="https://www.instagram.com/heartgallerie/">get event updates</PageLink>
        </div>
      </section>
      <section className="events-note"><span>01</span><p>good music. good people. somewhere to be.</p><span>♡</span></section>
    </main>
  </PageFrame>;
}
