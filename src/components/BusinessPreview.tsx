import type { ReactNode } from "react";

type Props = { language: "ar" | "en" };
type Tile = { number: string; title: string; body: string; icon: string };
const content = {
  en: {
    kicker: "THE GLAMY BUSINESS PREVIEW",
    headline: "More than a beauty shop.\nA complete beauty destination.",
    intro: "A curated marketplace connecting trusted beauty labels, independent retailers and exceptional salons — with one considered experience from discovery to delivery.",
    badge: "DEMO ENVIRONMENT · SCENARIO DATA",
    stats: [["03", "shopping worlds"], ["05", "salon concepts"], ["13", "catalogue products"], ["02", "customer journeys"]],
    vendorsTitle: "A marketplace with room for every beauty business.",
    vendorsIntro: "Illustrative partner storefronts show how independent retailers can present their range, identity and customer promise inside GLAMY.",
    vendorNames: [["ATELIER BEAUTÉ", "Prestige fragrance & beauty", "Curated luxury"], ["THE SKIN ROOM", "Dermocosmetics & daily care", "Expert-led skincare"], ["BLUSH DISTRICT", "Makeup & beauty essentials", "Everyday colour"], ["THE BEAUTY EDIT", "Independent beauty finds", "Emerging labels"]],
    flowTitle: "One journey. Every beauty need.",
    flowIntro: "A connected experience designed around how customers actually discover, compare, book and buy.",
    flow: [
      ["01", "Discover", "Explore brands, products, collections and local salon experiences in one editorial storefront."],
      ["02", "Choose with confidence", "Compare clear product details, seller information, reference pricing and care standards."],
      ["03", "Book or add to bag", "Move from product discovery to a shopping bag, or request a salon appointment."],
      ["04", "Track the experience", "Customer accounts bring together orders, appointment requests and loyalty previews."]
    ] as Tile[],
    platformTitle: "Built for customers. Structured for partners.",
    platform: [
      ["01", "Customer storefront", "Bilingual discovery, search, filters, product detail, bag and customer account."],
      ["02", "Partner storefronts", "A clear home for each retailer, its catalogue, brand story and service information."],
      ["03", "Salon appointments", "Service menus, preferred time requests, deposits and salon-side confirmation flow."],
      ["04", "Commerce operations", "Order records, payment-method selection, customer history and fulfilment-ready structure."]
    ] as Tile[],
    scenarioTitle: "A sample trading day",
    scenarioIntro: "A fictional operating scenario used to demonstrate the commercial dashboard and customer mix — not GLAMY trading history.",
    scenario: [["EGP 86,450", "Illustrative gross sales"], ["142", "Sample orders"], ["31", "Partner listings"], ["68%", "Returning-customer scenario"]],
    scenarioFoot: "All figures above are invented demonstration data. They are not actual sales, customers, conversion rates or partner results.",
    ctaTitle: "Your beauty business belongs here.",
    ctaBody: "A premium digital destination for discovery, retail and salon experiences — designed to grow with its partners.",
    cta: "Explore the GLAMY catalogue",
    demo: "Illustrative partner",
  },
  ar: {
    kicker: "معاينة GLAMY للأعمال",
    headline: "أكثر من متجر للجمال.\nوجهة متكاملة لكل احتياجاته.",
    intro: "سوق جمالي يجمع العلامات المميزة والمتاجر المستقلة والصالونات المختارة في تجربة واحدة متكاملة، من الاكتشاف وحتى إتمام الرحلة.",
    badge: "بيئة تجريبية · بيانات افتراضية للعرض",
    stats: [["03", "عالم للتسوق"], ["05", "نماذج صالونات"], ["13", "منتجاً بالكتالوج"], ["02", "رحلتان للعميل"]],
    vendorsTitle: "سوق يفتح المجال لكل علامة ومتجر جمال.",
    vendorsIntro: "نماذج توضيحية لواجهات الشركاء المستقلين، وكيف يمكن لكل متجر عرض تشكيلته وهويته ووعده للعملاء داخل GLAMY.",
    vendorNames: [["ATELIER BEAUTÉ", "العطور والجمال الفاخر", "اختيارات راقية"], ["THE SKIN ROOM", "العناية الجلدية اليومية", "عناية بخبرة"], ["BLUSH DISTRICT", "المكياج والأساسيات", "ألوان كل يوم"], ["THE BEAUTY EDIT", "اكتشافات الجمال المستقلة", "علامات واعدة"]],
    flowTitle: "رحلة واحدة. لكل تفاصيل الجمال.",
    flowIntro: "تجربة مترابطة صُممت وفق الطريقة التي تكتشف بها العميلة المنتجات وتقارن وتحجز وتشتري.",
    flow: [
      ["01", "اكتشفي", "تصفحي العلامات والمنتجات والمجموعات وتجارب الصالونات المحلية من واجهة واحدة."],
      ["02", "اختاري بثقة", "قارني تفاصيل المنتجات وبيانات البائع والأسعار المرجعية ومعايير العناية."],
      ["03", "أضيفي أو احجزي", "انتقلي من اكتشاف المنتج إلى حقيبة التسوق أو أرسلي طلب موعد للصالون."],
      ["04", "تابعي تجربتكِ", "يجمع حساب العميلة الطلبات وطلبات المواعيد ومعاينة برنامج الولاء."]
    ] as Tile[],
    platformTitle: "مصممة للعميلات. ومنظمة للشركاء.",
    platform: [
      ["01", "واجهة العميلة", "اكتشاف ثنائي اللغة، بحث وفلاتر، تفاصيل المنتجات، الحقيبة والحساب الشخصي."],
      ["02", "واجهات الشركاء", "مساحة واضحة لكل متجر لعرض الكتالوج وقصة العلامة ومعلومات الخدمة."],
      ["03", "حجوزات الصالونات", "قوائم الخدمات وطلبات المواعيد والعربون ومسار تأكيد الصالون."],
      ["04", "عمليات التجارة", "سجلات الطلبات واختيار وسائل الدفع وسجل العميلة وتجهيز مسار تنفيذ الطلب."]
    ] as Tile[],
    scenarioTitle: "يوم تجاري افتراضي",
    scenarioIntro: "سيناريو تشغيلي خيالي لعرض شكل لوحة الأعمال وتنوع العملاء، وليس سجلاً لمبيعات GLAMY.",
    scenario: [["86,450 ج.م", "إجمالي مبيعات توضيحي"], ["142", "طلباً افتراضياً"], ["31", "عرض شريك تجريبي"], ["68%", "سيناريو عميلات عائدات"]],
    scenarioFoot: "كل الأرقام المذكورة افتراضية ومخصصة للعرض فقط، ولا تمثل مبيعات أو عميلات أو معدلات تحويل أو نتائج شركاء فعلية.",
    ctaTitle: "مكان علامتكِ في عالم GLAMY.",
    ctaBody: "وجهة رقمية راقية للاكتشاف والتسوق وتجارب الصالونات، مصممة لتنمو مع شركائها.",
    cta: "اكتشفي كتالوج GLAMY",
    demo: "شريك توضيحي",
  }
};
const icons = ["✳", "◈", "✦", "⌁"];
function Metric({ value, label }: { value: string; label: string }) {
  return <div className="glamy-metric"><strong>{value}</strong><span>{label}</span></div>;
}
function FeatureTile({ tile, icon }: { tile: Tile; icon: string }) {
  return <article className="glamy-feature-tile"><span className="glamy-feature-icon">{icon}</span><span className="glamy-feature-number">{tile.number}</span><h3>{tile.title}</h3><p>{tile.body}</p></article>;
}
export default function BusinessPreview({ language }: Props) {
  const c = content[language];
  return <div className={language === "ar" ? "glamy-business-preview is-ar" : "glamy-business-preview"}>
    <section className="glamy-proof-strip" aria-label={c.badge}>
      <div className="glamy-proof-label"><span className="glamy-live-dot" />{c.badge}</div>
      <div className="glamy-proof-metrics">{c.stats.map(([value, label]) => <Metric key={label} value={value} label={label} />)}</div>
    </section>
    <section className="glamy-vendor-section">
      <div className="glamy-section-heading"><div><span className="glamy-kicker">{c.kicker}</span><h2>{c.vendorsTitle}</h2><p>{c.vendorsIntro}</p></div><span className="glamy-heading-index">01 / 04</span></div>
      <div className="glamy-vendor-grid">{c.vendorNames.map(([name, descriptor, promise], i) => <article className={`glamy-vendor-card vendor-tone-${i + 1}`} key={name}><div className="glamy-vendor-art"><span className="glamy-vendor-index">GLAMY PARTNER / 0{i + 1}</span><span className="glamy-vendor-symbol">{["A", "S", "B", "E"][i]}</span><span className="glamy-vendor-stamp">{icons[i]}</span></div><div className="glamy-vendor-copy"><span>{c.demo}</span><h3>{name}</h3><p>{descriptor}</p><small>{promise}</small></div></article>)}</div>
    </section>
    <section className="glamy-journey-section"><div className="glamy-section-heading"><div><span className="glamy-kicker">THE CUSTOMER JOURNEY</span><h2>{c.flowTitle}</h2><p>{c.flowIntro}</p></div><span className="glamy-heading-index">02 / 04</span></div><div className="glamy-journey-grid">{c.flow.map((tile, i) => <FeatureTile tile={tile} icon={icons[i]} key={tile.number} />)}</div></section>
    <section className="glamy-platform-section"><div className="glamy-platform-copy"><span className="glamy-kicker">ONE CONNECTED PLATFORM</span><h2>{c.platformTitle}</h2><div className="glamy-platform-list">{c.platform.map((tile) => <article key={tile.number}><b>{tile.number}</b><div><h3>{tile.title}</h3><p>{tile.body}</p></div><span>↗</span></article>)}</div></div><div className="glamy-platform-visual"><div className="glamy-orbit orbit-a" /><div className="glamy-orbit orbit-b" /><div className="glamy-platform-monogram">G<span>✳</span></div><div className="glamy-platform-caption"><span>GLAMY / DIGITAL BEAUTY HOUSE</span><strong>DISCOVER · SHOP · EXPERIENCE</strong></div></div></section>
    <section className="glamy-scenario-section"><div className="glamy-scenario-head"><span className="glamy-kicker">DEMO ANALYTICS / NOT LIVE DATA</span><h2>{c.scenarioTitle}</h2><p>{c.scenarioIntro}</p></div><div className="glamy-scenario-grid">{c.scenario.map(([value, label]) => <Metric value={value} label={label} key={label} />)}</div><p className="glamy-scenario-foot">{c.scenarioFoot}</p></section>
    <section className="glamy-final-cta"><div><span className="glamy-kicker">THE NEXT CHAPTER OF BEAUTY</span><h2>{c.ctaTitle}</h2><p>{c.ctaBody}</p></div><a href="#featured">{c.cta}<span>↗</span></a></section>
  </div>;
}
