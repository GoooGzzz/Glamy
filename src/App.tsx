import { useState } from "react";

type Language = "ar" | "en";

const copy = {
  ar: {
    announcement: "توصيل لكل أنحاء مصر · اكتشفي علامات الجمال التي تستحقك",
    nav: ["اكتشفي", "المكياج", "العناية بالبشرة", "العطور", "العلامات التجارية"],
    account: "حسابي",
    bag: "حقيبتي",
    eyebrow: "جمالكِ، بطريقتكِ",
    title: "كل ما تحبينه في عالم الجمال،",
    accent: "في مكان واحد.",
    intro: "اكتشفي منتجات مختارة من علامات تجارية موثوقة، وقارني بسهولة، واطلبي بثقة حتى باب بيتك.",
    shop: "ابدئي التسوق",
    explore: "اكتشفي مجموعتنا",
    note: "تجربة جمال جديدة صُممت لكِ",
    categoriesTitle: "اكتشفي ما يناسبكِ",
    categoriesSub: "اختيارات لكل لحظة، ولكل نسخة منكِ.",
    categories: ["العناية بالبشرة", "المكياج", "العناية بالشعر", "العطور"],
    featured: "اختيارات GLAMY",
    featuredSub: "منتجات تستحق مكاناً في روتينكِ.",
    viewAll: "عرض الكل",
    add: "أضيفي للحقيبة",
    from: "ابتداءً من",
    vendors: "علامات موثوقة",
    delivery: "توصيل مرن",
    support: "مساعدة حقيقية",
    footer: "الجمال يبدأ باختياركِ.",
  },
  en: {
    announcement: "Delivery across Egypt · Discover beauty brands worth knowing",
    nav: ["Discover", "Makeup", "Skincare", "Fragrance", "Brands"],
    account: "Account",
    bag: "My bag",
    eyebrow: "BEAUTY, YOUR WAY",
    title: "Everything you love about beauty,",
    accent: "all in one place.",
    intro: "Explore considered products from trusted brands, compare with ease, and shop with confidence — delivered to your door.",
    shop: "Start shopping",
    explore: "Explore the edit",
    note: "A new beauty experience, made for you",
    categoriesTitle: "Find your kind of beauty",
    categoriesSub: "Thoughtful picks for every moment and every version of you.",
    categories: ["Skincare", "Makeup", "Haircare", "Fragrance"],
    featured: "The GLAMY edit",
    featuredSub: "Good finds for your everyday ritual.",
    viewAll: "View all",
    add: "Add to bag",
    from: "From",
    vendors: "Trusted brands",
    delivery: "Flexible delivery",
    support: "Real support",
    footer: "Beauty begins with your choice.",
  },
};

const products = [
  { id: 1, name: "Radiance Serum", ar: "سيروم الإشراقة", brand: "THE ORDINARY", price: "EGP 690", category: "SKINCARE", tone: "rose", symbol: "01" },
  { id: 2, name: "Soft Matte Lip", ar: "أحمر شفاه مات", brand: "HUDA BEAUTY", price: "EGP 850", category: "MAKEUP", tone: "sand", symbol: "02" },
  { id: 3, name: "Daily Cloud Cream", ar: "كريم الترطيب اليومي", brand: "CERAVE", price: "EGP 520", category: "SKINCARE", tone: "cream", symbol: "03" },
  { id: 4, name: "Velvet Bloom", ar: "عطر فيلفيت بلوم", brand: "GLAMY SELECT", price: "EGP 1,250", category: "FRAGRANCE", tone: "plum", symbol: "04" },
];

export default function App() {
  const [language, setLanguage] = useState<Language>("ar");
  const [bagCount, setBagCount] = useState(0);
  const t = copy[language];
  const isArabic = language === "ar";

  return (
    <main className={isArabic ? "app arabic" : "app english"} dir={isArabic ? "rtl" : "ltr"}>
      <div className="announcement">{t.announcement}</div>
      <header className="header">
        <a className="wordmark" href="#" aria-label="GLAMY home">glamy<span>.</span></a>
        <nav className="nav-links" aria-label="Main navigation">
          {t.nav.map((item) => <a href="#discover" key={item}>{item}</a>)}
        </nav>
        <div className="header-actions">
          <button className="language" onClick={() => setLanguage(isArabic ? "en" : "ar")}>{isArabic ? "EN" : "عربي"}</button>
          <button className="account">{t.account}</button>
          <button className="bag" onClick={() => document.getElementById("featured")?.scrollIntoView({ behavior: "smooth" })}>
            {t.bag}<span className="bag-count">{bagCount}</span>
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><i />{t.eyebrow}</span>
          <h1>{t.title}<br /><em>{t.accent}</em></h1>
          <p>{t.intro}</p>
          <div className="hero-actions">
            <a className="primary-button" href="#discover">{t.shop}<span>↗</span></a>
            <a className="text-link" href="#featured">{t.explore}<span>←</span></a>
          </div>
          <div className="hero-note"><span className="note-line" />{t.note}</div>
        </div>
        <div className="hero-art" aria-label="Abstract beauty editorial composition">
          <div className="art-orbit orbit-one" />
          <div className="art-orbit orbit-two" />
          <div className="art-disc" />
          <div className="art-bottle"><div className="bottle-cap" /><div className="bottle-label">GLAMY<br /><small>SKIN RITUAL</small></div></div>
          <div className="art-petal petal-one" />
          <div className="art-petal petal-two" />
          <div className="art-stamp">THE<br />BEAUTY<br />EDIT <b>✳</b></div>
          <span className="art-index">01 — 04</span>
        </div>
      </section>

      <section className="trust-strip">
        <div><strong>01</strong><span>{t.vendors}</span></div>
        <div><strong>02</strong><span>{t.delivery}</span></div>
        <div><strong>03</strong><span>{t.support}</span></div>
      </section>

      <section className="section categories" id="discover">
        <div className="section-heading">
          <div><span className="eyebrow">THE GLAMY WORLD</span><h2>{t.categoriesTitle}</h2><p>{t.categoriesSub}</p></div>
          <span className="section-mark">G / 01</span>
        </div>
        <div className="category-grid">
          {t.categories.map((category, index) => (
            <a className={`category-card category-${index + 1}`} href="#featured" key={category}>
              <span className="category-number">0{index + 1}</span><span className="category-name">{category}</span><span className="category-arrow">↗</span>
            </a>
          ))}
        </div>
      </section>

      <section className="section featured" id="featured">
        <div className="section-heading">
          <div><span className="eyebrow">CURATED FOR YOU</span><h2>{t.featured}</h2><p>{t.featuredSub}</p></div>
          <a className="text-link" href="#discover">{t.viewAll}<span>←</span></a>
        </div>
        <div className="product-grid">
          {products.map((product) => (
            <article className="product-card" key={product.id}>
              <div className={`product-art product-${product.tone}`}><span>{product.symbol}</span><div className="product-object"><i /></div><small>{product.category}</small></div>
              <div className="product-meta"><span>{product.brand}</span><span>{product.price}</span></div>
              <h3>{isArabic ? product.ar : product.name}</h3>
              <button className="add-button" onClick={() => setBagCount((count) => count + 1)}>{t.add}<span>＋</span></button>
            </article>
          ))}
        </div>
        <p className="demo-note">Demo catalogue · Sample products and prices only</p>
      </section>

      <footer className="footer"><a className="wordmark" href="#">glamy<span>.</span></a><p>{t.footer}</p><span>© GLAMY 2026</span></footer>
    </main>
  );
}