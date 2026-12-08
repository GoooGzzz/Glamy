import { useMemo, useState } from "react";
import { ArrowRight, Search, ShoppingBag, UserRound, Menu, Sparkles, Heart, ChevronDown, Instagram, Facebook, Globe2 } from "lucide-react";

type Locale = "en" | "ar";
type Product = { id: number; name: string; category: string; price: number; oldPrice?: number; image: string; tag?: string };

const products: Product[] = [
  { id: 1, name: "Radiance Renewal Serum", category: "SKINCARE", price: 890, oldPrice: 1120, image: "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85", tag: "BESTSELLER" },
  { id: 2, name: "Velvet Matte Lip Colour", category: "MAKEUP", price: 460, image: "https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=900&q=85", tag: "NEW" },
  { id: 3, name: "Botanical Glow Ritual", category: "BODY CARE", price: 720, oldPrice: 850, image: "https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?auto=format&fit=crop&w=900&q=85" },
  { id: 4, name: "Silk Finish Foundation", category: "MAKEUP", price: 680, image: "https://images.unsplash.com/photo-1631214540242-4e8c1f3b4c2b?auto=format&fit=crop&w=900&q=85" }
];

const copy = {
  en: {
    announcement: "A little luxury, delivered anywhere in Egypt",
    nav: ["New arrivals", "Makeup", "Skincare", "Hair", "Brands", "Discover"],
    heroEyebrow: "THE ART OF EVERYDAY BEAUTY",
    heroTitle: "Beauty that feels like you.",
    heroText: "Discover a considered collection of beauty essentials, cult favourites and emerging Egyptian brands.",
    shop: "Explore the collection", story: "Our point of view", categories: "Find your ritual",
    categoryText: "A thoughtful edit for every version of you.",
    featured: "The beauty edit", featuredText: "Considered essentials. Exceptional formulas. Your new favourites.",
    all: "View all products", add: "Add to bag", bestseller: "CURATED FOR YOU",
    journal: "The GLAMY journal", journalText: "Ideas, rituals and the people shaping beauty in Egypt.",
    join: "A more beautiful inbox.", joinText: "Get first access to launches, edits and considered offers.",
    email: "Your email address", subscribe: "Join the list", footer: "Beauty, curated. Confidence, always.",
    search: "Search products, brands and rituals", cart: "Your bag", egp: "EGP"
  },
  ar: {
    announcement: "قليل من الفخامة يصلك أينما كنت في مصر",
    nav: ["وصل حديثاً", "المكياج", "العناية بالبشرة", "الشعر", "العلامات", "اكتشفي"],
    heroEyebrow: "فن الجمال اليومي",
    heroTitle: "جمال يشبهك.",
    heroText: "اكتشفي مجموعة مختارة بعناية من أساسيات الجمال والمنتجات المفضلة والعلامات المصرية الصاعدة.",
    shop: "اكتشفي المجموعة", story: "رؤيتنا", categories: "اكتشفي طقوسك",
    categoryText: "اختيارات مدروسة لكل نسخة منك.",
    featured: "اختيارات الجمال", featuredText: "أساسيات مختارة. تركيبات استثنائية. مفضلاتك الجديدة.",
    all: "عرض كل المنتجات", add: "أضيفي إلى الحقيبة", bestseller: "اختيرت لك",
    journal: "مجلة جلامي", journalText: "أفكار وطقوس وحكايات من عالم الجمال في مصر.",
    join: "رسائل أكثر جمالاً.", joinText: "كوني أول من يعرف عن الإصدارات والعروض المختارة.",
    email: "بريدك الإلكتروني", subscribe: "اشتركي", footer: "جمال مختار بعناية. ثقة في كل وقت.",
    search: "ابحثي عن المنتجات والعلامات", cart: "حقيبتك", egp: "ج.م"
  }
};

const categories = [
  { title: "Skincare", ar: "العناية بالبشرة", image: "https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=1000&q=85" },
  { title: "Makeup", ar: "المكياج", image: "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=1000&q=85" },
  { title: "Hair care", ar: "العناية بالشعر", image: "https://images.unsplash.com/photo-1522338242992-e1a54906a8da?auto=format&fit=crop&w=1000&q=85" }
];

export default function App() {
  const [locale, setLocale] = useState<Locale>("en");
  const [bag, setBag] = useState<number[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const t = copy[locale];
  const isArabic = locale === "ar";
  const filtered = useMemo(() => products.filter(p => p.name.toLowerCase().includes(query.toLowerCase()) || p.category.toLowerCase().includes(query.toLowerCase())), [query]);

  return <div className={isArabic ? "site arabic" : "site"} dir={isArabic ? "rtl" : "ltr"}>
    <div className="announcement">{t.announcement}<span>✦</span> Complimentary delivery on orders over EGP 1,500</div>
    <header className="header">
      <button className="icon-button mobile-menu" aria-label="Open menu"><Menu size={20}/></button>
      <nav className="nav-left">{t.nav.slice(0, 3).map(item => <a href="#categories" key={item}>{item}</a>)}</nav>
      <a className="logo" href="#"><span>GLAMY</span><small>BEAUTY, CURATED</small></a>
      <nav className="nav-right">{t.nav.slice(3).map(item => <a href="#journal" key={item}>{item}</a>)}</nav>
      <div className="header-actions">
        <button className="icon-button" aria-label="Search" onClick={() => setSearchOpen(!searchOpen)}><Search size={19}/></button>
        <button className="icon-button account" aria-label="Account"><UserRound size={19}/></button>
        <button className="bag-button" aria-label="Shopping bag"><ShoppingBag size={18}/><span>{bag.length}</span></button>
        <button className="language" onClick={() => setLocale(isArabic ? "en" : "ar")}><Globe2 size={15}/>{isArabic ? "EN" : "عربي"}</button>
      </div>
    </header>
    {searchOpen && <div className="search-panel"><Search size={18}/><input autoFocus placeholder={t.search} value={query} onChange={e => setQuery(e.target.value)}/><button onClick={() => {setSearchOpen(false);setQuery("");}}>×</button></div>}
    <main>
      <section className="hero">
        <div className="hero-image"></div>
        <div className="hero-shade"></div>
        <div className="hero-content">
          <span className="eyebrow"><Sparkles size={13}/>{t.heroEyebrow}</span>
          <h1>{t.heroTitle}</h1>
          <p>{t.heroText}</p>
          <a className="primary-button" href="#products">{t.shop}<ArrowRight size={16}/></a>
          <span className="hero-note">A NEW PERSPECTIVE ON BEAUTY <i>—</i> EST. 2026</span>
        </div>
        <div className="hero-index"><span>01</span><i></i><span>03</span></div>
      </section>
      <section className="category-section section-wrap" id="categories">
        <div className="section-heading"><div><span className="eyebrow">{t.categories}</span><h2>{t.categoryText}</h2></div><a href="#products" className="text-link">{t.all}<ArrowRight size={15}/></a></div>
        <div className="category-grid">{categories.map((c, i) => <a className="category-card" href="#products" key={c.title}><img src={c.image} alt={c.title}/><span className="category-number">0{i+1}</span><div><h3>{isArabic ? c.ar : c.title}</h3><span>DISCOVER <ArrowRight size={13}/></span></div></a>)}</div>
      </section>
      <section className="product-section">
        <div className="section-wrap">
          <div className="section-heading"><div><span className="eyebrow">{t.bestseller}</span><h2>{t.featured}</h2><p>{t.featuredText}</p></div><a href="#products" className="text-link">{t.all}<ArrowRight size={15}/></a></div>
          <div className="product-grid" id="products">{filtered.map(p => <article className="product-card" key={p.id}><div className="product-image"><img src={p.image} alt={p.name}/>{p.tag && <span className="product-tag">{p.tag}</span>}<button className="wishlist" aria-label="Add to wishlist"><Heart size={17}/></button><button className="quick-add" onClick={() => setBag(b => [...b, p.id])}>{t.add}<ArrowRight size={14}/></button></div><div className="product-meta"><span>{p.category}</span><span>★ ★ ★ ★ ★</span></div><h3>{p.name}</h3><div className="price"><strong>{p.price.toLocaleString()} {t.egp}</strong>{p.oldPrice && <del>{p.oldPrice.toLocaleString()} {t.egp}</del>}</div></article>)}</div>
          {filtered.length === 0 && <p className="empty">No products match your search.</p>}
        </div>
      </section>
      <section className="editorial">
        <div className="editorial-image"></div><div className="editorial-copy"><span className="eyebrow">THE GLAMY STANDARD</span><h2>Less, but<br/><em>exceptional.</em></h2><p>We believe beauty is personal. That is why every product, every brand and every detail earns its place in our edit.</p><a href="#journal" className="text-link">{t.story}<ArrowRight size={15}/></a></div>
      </section>
      <section className="journal section-wrap" id="journal"><span className="eyebrow">{t.journal}</span><h2>{t.journalText}</h2><div className="journal-grid"><article><img src="https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?auto=format&fit=crop&w=900&q=85" alt="Skincare ritual"/><span>SKINCARE NOTES · 05 MIN READ</span><h3>The quiet luxury of a considered routine</h3></article><article><img src="https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=900&q=85" alt="Beauty essentials"/><span>THE EDIT · 04 MIN READ</span><h3>Meet the new names in Egyptian beauty</h3></article></div></section>
      <section className="newsletter"><div><span className="eyebrow">A NOTE FROM GLAMY</span><h2>{t.join}</h2><p>{t.joinText}</p></div><form onSubmit={e => e.preventDefault()}><input type="email" placeholder={t.email} required/><button>{t.subscribe}<ArrowRight size={15}/></button></form></section>
    </main>
    <footer><div className="footer-top"><div className="footer-brand"><a className="logo" href="#">GLAMY<small>BEAUTY, CURATED</small></a><p>{t.footer}</p></div><div><b>EXPLORE</b><a href="#categories">Makeup</a><a href="#categories">Skincare</a><a href="#categories">Hair care</a></div><div><b>CLIENT CARE</b><a href="#">Contact us</a><a href="#">Shipping & returns</a><a href="#">FAQs</a></div><div><b>FOLLOW THE EDIT</b><div className="socials"><Instagram/><Facebook/></div><span>Egypt · EGP</span></div></div><div className="footer-bottom"><span>© 2026 GLAMY. ALL RIGHTS RESERVED.</span><span>PRIVACY · TERMS · COOKIES</span></div></footer>
    <div className="bag-toast" aria-live="polite">{bag.length ? `${bag.length} item(s) in your bag` : ""}</div>
  </div>;
}