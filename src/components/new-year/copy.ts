const fr = {
  announcement:"La nouvelle année selon NAY", title:"Une nouvelle année.", signature:"Une nouvelle signature.",
  intro:"Des sillages enveloppants, des flacons choisis. La parfumerie se réinvente pour les premiers jours de janvier.",
  explore:"Découvrir l’édition", edit:"L’édition du Nouvel An", selected:"Les signatures de janvier", maison:"La sélection NAY",
  see:"Voir la sélection", all:"Tout découvrir", men:"Pour lui", women:"Pour elle", gifts:"L’art d’offrir", offers:"Les offres du Nouvel An",
  noOffers:"Les offres de cette édition seront dévoilées ici.", best:"Les meilleures ventes", winter:"Le vestiaire d’hiver",
  giftBody:"Coffrets à offrir et parfums à associer pour composer un duo personnel.", giftLink:"Explorer les coffrets",
  close:"Quel sera votre sillage ?", shop:"Parcourir la boutique", filters:"Filtres", brand:"Maison", family:"Famille olfactive",
  max:"Prix maximum (MAD)", reset:"Réinitialiser", empty:"Aucun parfum pour cette sélection.", products:"parfums",
  shipping:"Livraison 24–48 h", payment:"Paiement à la livraison", tracking:"Suivre ma commande", detail:"Découvrir le parfum",
  back:"Retour à l’édition", savings:"Économie", landing:"Le carnet des signatures", landingIntro:"Parcourez l’édition par maison, famille olfactive ou destinataire.",
  january:"Janvier", photo:"Dior Homme Intense, lumière sur le flacon", store:"Accueil classique", priceHint:"Les prix seront disponibles avec le catalogue local connecté.",
  winterBody:"L’iris poudré et les accords ambrés dessinent notre sélection de saison.",duo:"Composer un duo", editorial:"Sélection éditoriale"
};
const en: typeof fr = {
  announcement:"The new year according to NAY",title:"A new year.",signature:"A new signature.",intro:"Enveloping scents and considered bottles. Discover our fragrance edit for the first days of January.",
  explore:"Discover the edit",edit:"The New Year Edit",selected:"The January signatures",maison:"The NAY selection",see:"View selection",all:"View all",
  men:"For him",women:"For her",gifts:"The art of gifting",offers:"New Year offers",noOffers:"Offers for this edit will appear here.",best:"Best sellers",
  winter:"The winter wardrobe",giftBody:"Explore gift sets and pair individual fragrances to compose a personal duo.",giftLink:"Explore gift sets",close:"What will your signature be?",
  shop:"Explore the shop",filters:"Filters",brand:"House",family:"Fragrance family",max:"Maximum price (MAD)",reset:"Reset",empty:"No fragrances match this selection.",
  products:"fragrances",shipping:"Delivery in 24–48 h",payment:"Cash on delivery",tracking:"Track my order",detail:"Discover the fragrance",back:"Back to the edit",savings:"Save",
  landing:"The signature notebook",landingIntro:"Browse the edit by fragrance house, olfactory family or recipient.",january:"January",photo:"Dior Homme Intense in sunlight",
  store:"Classic homepage",priceHint:"Prices appear when the local catalog is connected.",winterBody:"Powdery iris and amber accords shape our seasonal selection.",duo:"Compose a duo",editorial:"Editorial selection"
};
const ar: typeof fr = {
  announcement:"العام الجديد بلمسة ناي",title:"عام جديد.",signature:"توقيع عطري جديد.",intro:"روائح دافئة وقوارير مختارة بعناية لاستقبال أيام يناير الأولى.",
  explore:"اكتشف التشكيلة",edit:"تشكيلة العام الجديد",selected:"توقيعات يناير العطرية",maison:"اختيارات ناي",see:"عرض التشكيلة",all:"عرض الكل",
  men:"له",women:"لها",gifts:"فن الإهداء",offers:"عروض العام الجديد",noOffers:"ستظهر عروض هذه التشكيلة هنا عند اعتمادها.",best:"الأكثر مبيعاً",
  winter:"روائح الشتاء",giftBody:"اكتشف مجموعات الهدايا واختر عطرين لتكوين ثنائي يحمل ذوقك الخاص.",giftLink:"اكتشف مجموعات الهدايا",close:"ما توقيعك العطري الجديد؟",
  shop:"تصفح المتجر",filters:"تصفية",brand:"دار العطور",family:"العائلة العطرية",max:"أقصى سعر بالدرهم",reset:"إعادة الضبط",empty:"لا توجد عطور تطابق هذا الاختيار.",
  products:"عطور",shipping:"التوصيل خلال 24–48 ساعة",payment:"الدفع عند الاستلام",tracking:"تتبع طلبي",detail:"اكتشف العطر",back:"العودة إلى التشكيلة",savings:"وفّر",
  landing:"دفتر التوقيعات العطرية",landingIntro:"تصفح العطور حسب الدار أو العائلة العطرية أو الشخص الذي تود إهداءه.",january:"يناير",photo:"قارورة ديور هوم إنتنس في ضوء الشمس",
  store:"الصفحة الرئيسية المعتادة",priceHint:"تظهر الأسعار عند الاتصال بالكتالوج المحلي.",winterBody:"السوسن البودري ونفحات العنبر ترسم ملامح اختياراتنا لهذا الشتاء.",duo:"اختر ثنائياً",editorial:"اختيارات تحريرية"
};
export const copy = (locale:string) => locale === 'ar' ? ar : locale === 'en' ? en : fr;
