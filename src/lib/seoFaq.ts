import { Product } from '@/lib/products';

export interface FaqItem {
  question: string;
  answer: string;
}

function getPrimarySizeLabel(product: Product): string {
  const first = Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes[0]?.label : '';
  return first || '100ml';
}

/**
 * Generates dynamic, keyword-rich and factually accurate FAQ items for Moroccan product search intent (AEO / GEO).
 */
export function getProductFaq(product: Product, locale: string = 'fr'): FaqItem[] {
  const isMasterQuality = product.subcategory === 'master-copier';
  const isTester = !isMasterQuality && (product.isTester ?? true);
  const brand = product.brandLabel || 'la marque';
  const family = product.subcategoryLabel || 'Fragrance de prestige';
  const sizeLabel = getPrimarySizeLabel(product);
  const priceLabel = `${product.price} MAD`;

  if (locale === 'ar') {
    if (isMasterQuality) {
      return [
        {
          question: `ما الذي يميز عطر ${product.name} بنسخة ماستر كواليتي (Master Qualité) في المغرب؟`,
          answer: `يأتي عطر ${product.name} (${sizeLabel}) من دار ${brand} في فئة ماستر كواليتي بعلبة وزجاجة فاخرة متقنة التشطيب، مع تركيز عطري متوازن يحافظ على النوتات العطرية وثبات يدوم من 8 إلى 12 ساعة، بسعر ${priceLabel} فقط مع إمكانية فتح ومعاينة الطرد قبل الدفع عند الاستلام.`
        },
        {
          question: `ما هو سعر ومدة توصيل ${product.name} ماستر كواليتي بالمغرب؟`,
          answer: `سعر ${product.name} (${sizeLabel}) هو ${priceLabel}. التوصيل سريع خلال 24 إلى 48 ساعة إلى الدار البيضاء، الرباط، مراكش، طنجة، فاس، أكادير وجميع مدن المغرب (35 درهم، ومجاني 100% ابتداءً من 800 درهم).`
        },
        {
          question: `هل يمكن فتح ومعاينة عطر ${product.name} قبل أداء الثمن للموزع؟`,
          answer: `نعم، تضمن دار NAY Parfums لجميع الزبائن بالمغرب حق فتح الطرد والتحقق من الزجاجة والعلبة (${sizeLabel}) أمام الموزع قبل الدفع نقداً عند الاستلام (Cash on Delivery).`
        },
        {
          question: `ما هي عائلة وثبات عطر ${product.name} في المناخ المغربي؟`,
          answer: `ينتمي ${product.name} إلى العائلة العطرية ${family} ويمنح ثباتاً ممتازاً وفوحاناً أنيقاً يتكيف مع المناخ المغربي في مختلف الفصول (${product.perfectSeason || 'جميع الفصول'}).`
        }
      ];
    }

    return [
      {
        question: isTester
          ? `هل تستر عطر ${product.name} يقدم نفس رائحة ونوتات العطر الأصلي؟`
          : `هل عطر ${product.name} أصلي ومضمون 100%؟`,
        answer: isTester
          ? `نعم، تستر عطر ${product.name} من دار ${brand} يقدم تماماً نفس النوتات العطرية، نفس الرائحة ونفس الثبات والفوحان الممتاز (8 إلى 12 ساعة). التستر يقدم لك نفس التجربة العطرية بسعر ${priceLabel} مع ميزة فتح ومعاينة الطرد عند الاستلام قبل أداء الثمن في جميع مدن المغرب.`
          : `نعم، عطر ${product.name} من دار ${brand} أصلي 100% في علبته الرسمية مع ضمان الجودة الكامل وبسعر ${priceLabel}.`
      },
      {
        question: `ما هي مدة وتكلفة التوصيل لعطر ${product.name} في المغرب؟`,
        answer: `يتم التوصيل في المغرب خلال 24 إلى 48 ساعة عمل إلى الدار البيضاء، الرباط، مراكش، فاس، طنجة، أكادير وكافة المدن المغربية. تكلفة الشحن 35 درهم، والتوصيل مجاني 100% للطلبات ابتداءً من 800 درهم.`
      },
      {
        question: `كيف تتم عملية الدفع عند استلام الطلب؟`,
        answer: `تستفيد من ميزة الدفع الآمن نقداً عند الاستلام (Cash on Delivery). لا تدفع أي مبلغ مسبقاً بل تدفع بعد استلام وفحص طردك مباشرة من موزعنا المعتمد بالمغرب.`
      },
      {
        question: `ما هي درجة ثبات ${product.name} في المناخ المغربي؟`,
        answer: `يتميز ${product.name} بثبات استثنائي يدوم من 8 إلى 12 ساعة وأكثر على البشرة والملابس مع فوحان جذاب. صُممت تركيبته لتلائم درجات الحرارة والرطوبة في المناخ المغربي بأناقة تدوم طوال اليوم.`
      }
    ];
  }

  if (locale === 'en') {
    if (isMasterQuality) {
      return [
        {
          question: `What makes ${product.name} Master Quality (${sizeLabel}) special at NAY Parfums Morocco?`,
          answer: `${product.name} (${sizeLabel}) by ${brand} in our Master Quality edition comes in a high-precision luxury bottle and prestige box with rich ${family} accords, delivering 8–12h+ wear for ${priceLabel} across Morocco with full parcel inspection before payment.`
        },
        {
          question: `What is the price and delivery time for ${product.name} Master Quality in Morocco?`,
          answer: `${product.name} (${sizeLabel}) is priced at ${priceLabel}. Express 24h–48h delivery is available to Casablanca, Rabat, Marrakech, Tangier, Fes, Agadir, and all Moroccan cities (35 MAD shipping, free on orders from 800 MAD).`
        },
        {
          question: `Can I inspect ${product.name} before paying Cash on Delivery?`,
          answer: `Yes. Every NAY Parfums order in Morocco includes the right to open the parcel and inspect the bottle and packaging in front of the courier before paying cash on delivery (COD).`
        },
        {
          question: `What is the olfactory family and longevity of ${product.name}?`,
          answer: `${product.name} belongs to the ${family} olfactory family (ideal season: ${product.perfectSeason || 'All seasons'}) and delivers a refined trail with 8h to 12h+ longevity suited to Morocco's climate.`
        }
      ];
    }

    return [
      {
        question: isTester
          ? `Does the ${product.name} tester deliver the exact same scent and notes as the original?`
          : `Is ${product.name} 100% original?`,
        answer: isTester
          ? `Yes, the ${product.name} tester by ${brand} features the exact same olfactory notes, scent, and projection as the original fragrance, with remarkable 8-12h+ longevity at an accessible price of ${priceLabel}. You can inspect your parcel before paying upon delivery.`
          : `Yes, ${product.name} by ${brand} is 100% original in its sealed packaging with full quality guarantee at ${priceLabel}.`
      },
      {
        question: `What are the delivery times and shipping fees for ${product.name} in Morocco?`,
        answer: `Delivery across Morocco takes 24h to 48h to Casablanca, Rabat, Marrakech, Fes, Tangier, Agadir and all cities. Shipping is 35 MAD, and completely free on orders above 800 MAD.`
      },
      {
        question: `How does payment work for my order?`,
        answer: `You enjoy secure Cash on Delivery (COD). You only pay in cash upon receiving and inspecting your package directly from our courier partner in Morocco.`
      },
      {
        question: `What is the longevity and performance of ${product.name} in Moroccan climate?`,
        answer: `${product.name} offers remarkable longevity of 8h to 12h+ on skin and clothes with a refined trail. Its balanced formula perfectly withstands Morocco's climate conditions.`
      }
    ];
  }

  const notesList: string[] = [];
  if (product.notes?.top?.length) {
    notesList.push(`Notes de tête : ${product.notes.top.slice(0, 4).join(', ')}`);
  }
  if (product.notes?.heart?.length) {
    notesList.push(`Notes de cœur : ${product.notes.heart.slice(0, 4).join(', ')}`);
  }
  if (product.notes?.base?.length) {
    notesList.push(`Notes de fond : ${product.notes.base.slice(0, 4).join(', ')}`);
  }
  const notesText = notesList.length > 0 ? notesList.join(' · ') + '.' : 'Composition riche en essences sélectionnées.';

  if (isMasterQuality) {
    return [
      {
        question: `Qu'est-ce qui distingue ${product.name} (${sizeLabel}) en édition Master Qualité chez NAY Parfums ?`,
        answer: `${product.name} (${sizeLabel}) de ${brand} en gamme Master Qualité associe un flacon et un écrin de présentation soignés à une concentration parfumée haute fidélité (${family}), offrant une tenue de 8h à 12h+ pour ${priceLabel} au Maroc, avec droit d'inspection du colis avant règlement.`
      },
      {
        question: `Quel est le prix et le délai de livraison de ${product.name} Master Qualité au Maroc ?`,
        answer: `${product.name} (${sizeLabel}) est proposé à ${priceLabel}. La livraison express au Maroc s'effectue en 24h à 48h à Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir et partout dans le royaume (35 MAD, offerte dès 800 MAD d'achat).`
      },
      {
        question: `Peut-on ouvrir et vérifier le flacon ${product.name} avant de payer à la livraison ?`,
        answer: `Oui. Maison NAY Parfums garantit à chaque client au Maroc le droit d'ouvrir le colis devant le livreur pour vérifier le flacon (${sizeLabel}) et son coffret avant de régler en espèces (Cash on Delivery).`
      },
      {
        question: `Quelle est la pyramide olfactive et la saison idéale pour ${product.name} ?`,
        answer: `${product.name} appartient à la famille ${family} (saison idéale : ${product.perfectSeason || 'Toutes saisons'}). ${notesText} Sa tenue de 8h à 12h+ s'exprime idéalement sous le climat marocain.`
      }
    ];
  }

  return [
    {
      question: isTester
        ? `Le testeur de ${product.name} a-t-il la même odeur et les mêmes notes que l'original ?`
        : `Le parfum ${product.name} est-il 100% original ?`,
      answer: isTester
        ? `Oui, le testeur de ${product.name} par ${brand} propose rigoureusement les mêmes notes olfactives (tête, cœur, fond), la même odeur et le même sillage que le parfum de référence, avec une excellente tenue de 8h à 12h+ pour seulement ${priceLabel}. Vous pouvez ouvrir et inspecter votre colis avant de régler en espèces à la livraison.`
        : `Oui, le parfum ${product.name} par ${brand} est 100% original sous son emballage officiel scellé avec garantie complète au prix de ${priceLabel}.`
    },
    {
      question: `Quels sont les délais et tarifs de livraison pour ${product.name} au Maroc ?`,
      answer: `La livraison au Maroc est assurée en 24h à 48h ouvrables à Casablanca, Rabat, Marrakech, Fès, Tanger, Agadir et dans toutes les villes du royaume. Les frais de livraison sont de 35 MAD, et la livraison est 100% offerte dès 800 MAD d'achat.`
    },
    {
      question: `Comment se déroule le paiement de ma commande ?`,
      answer: `Vous bénéficiez du paiement sécurisé à la livraison (Cash on Delivery). Vous ne payez qu'après réception de votre colis en espèces auprès de notre livreur partenaire au Maroc.`
    },
    {
      question: `Quelle est la pyramide olfactive et la tenue de ${product.name} sous le climat marocain ?`,
      answer: `${product.name} (${family}) offre une tenue remarquable de 8h à 12h+ et un sillage affirmé. ${notesText} Sa formule résiste idéalement aux températures et à l'hygrométrie du climat marocain.`
    }
  ];
}

/**
 * Generates AEO/GEO FAQ items for the Master Qualité Collection page in FR, EN, and AR.
 */
export function getMasterQualityCollectionFaq(locale: string = 'fr'): FaqItem[] {
  if (locale === 'ar') {
    return [
      {
        question: 'ما هي عطور ماستر كواليتي (Master Qualité) لدى NAY Parfums بالمغرب؟',
        answer: 'مجموعة ماستر كواليتي لدى NAY Parfums تضم أكثر من 210 عطراً فاخراً للرجال والنساء وللجنسين من أشهر الدور العالمية، بعلب وزجاجات أنيقة متقنة التشطيب وثبات يدوم 8 إلى 12 ساعة بسعر موحد 350 درهم.'
      },
      {
        question: 'ما الفرق بين عطور ماستر كواليتي والتسترات لدى NAY Parfums؟',
        answer: 'التسترات (299 درهم) تأتي في علبة بيضاء أو كرافت مخصصة للاستعمال الشخصي، بينما تأتي عطور ماستر كواليتي (350 درهم) في علبة فاخرة متكاملة مناسبة للاستعمال اليومي أو الإهداء مع نفس ميزة الفحص قبل الدفع.'
      },
      {
        question: 'هل يمكنني فحص العطر قبل الدفع عند الاستلام بالمغرب؟',
        answer: 'نعم، تضمن NAY Parfums لجميع الزبائن في الدار البيضاء، الرباط، مراكش، طنجة، فاس، أكادير وباقي المدن حق فتح الطرد ومعاينة العطر أمام الموزع قبل الأداء نقداً.'
      },
      {
        question: 'كم تستغرق مدة التوصيل وكم تكلفته؟',
        answer: 'التوصيل خلال 24 إلى 48 ساعة في المدن الكبرى و48 إلى 72 ساعة لباقي الأقاليم. رسوم التوصيل 35 درهم، والتوصيل مجاني تماماً للطلبات ابتداءً من 800 درهم.'
      }
    ];
  }

  if (locale === 'en') {
    return [
      {
        question: 'What are Master Quality perfumes at NAY Parfums Morocco?',
        answer: 'Our Master Quality collection brings together 210+ iconic men’s, women’s, and unisex luxury inspirations in prestige bottles and presentation boxes with long-lasting 8–12h+ performance at 350 MAD.'
      },
      {
        question: 'What is the difference between Master Quality (350 MAD) and Testers (299 MAD)?',
        answer: 'Testers (299 MAD) come in neutral factory boxes tailored for personal everyday wear, while Master Quality editions (350 MAD) include full prestige retail-style packaging ideal for gifting and collection display.'
      },
      {
        question: 'Can I open and inspect my Master Quality perfume before paying?',
        answer: 'Yes. Every order shipped across Morocco (Casablanca, Rabat, Marrakech, Tangier, Fes, Agadir, and nationwide) includes the right to open the parcel and inspect your bottle in front of the courier before paying Cash on Delivery.'
      },
      {
        question: 'How fast is delivery in Morocco and how much does shipping cost?',
        answer: 'Delivery takes 24h–48h in major Moroccan cities and 48h–72h in other provinces. Shipping is 35 MAD and completely free on orders from 800 MAD.'
      }
    ];
  }

  return [
    {
      question: "Qu'est-ce que la collection Parfums Master Qualité chez NAY Parfums Maroc ?",
      answer: "La collection Master Qualité réunit plus de 210 références iconiques (homme, femme et unisexe) issues des plus grandes signatures olfactives mondiales, présentées dans leur flacon et coffret soigné avec une tenue de 8h à 12h+, au tarif unique de 350 MAD au Maroc."
    },
    {
      question: 'Quelle est la différence entre un parfum Master Qualité (350 MAD) et un Testeur (299 MAD) ?',
      answer: "Le Testeur (299 MAD) est livré en boîte neutre d'atelier pour un usage personnel au meilleur prix, tandis que la gamme Master Qualité (350 MAD) inclut un écrin et une finition de présentation complets, parfaits pour offrir en cadeau comme pour votre collection."
    },
    {
      question: 'Peut-on ouvrir et vérifier le colis Master Qualité avant de payer au Maroc ?',
      answer: "Oui. NAY Parfums garantit à chaque acheteur au Maroc (Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir et toutes les villes) le droit d'ouvrir le colis devant le livreur et de vérifier le flacon avant de régler en espèces à la livraison (COD)."
    },
    {
      question: 'Quels sont les délais et frais de livraison pour les parfums Master Qualité ?',
      answer: "L'expédition est assurée en 24h à 48h dans les grandes villes du Maroc (48h à 72h dans les autres provinces). Les frais de livraison sont de 35 MAD, et la livraison est 100% offerte dès 800 MAD d'achat."
    }
  ];
}

/**
 * Generates dynamic FAQ items for Brand landing pages.
 */
export function getBrandFaq(brandLabel: string): FaqItem[] {
  return [
    {
      question: `Où acheter des parfums et testeurs ${brandLabel} au Maroc ?`,
      answer: `NAY Parfums propose une sélection complète de parfums Master Qualité (350 MAD), testeurs (299 MAD) et parfums originaux ${brandLabel} au Maroc, avec livraison express 24-48h et inspection du colis avant paiement à la livraison.`
    },
    {
      question: `Quelle est la différence entre un testeur ${brandLabel}, une édition Master Qualité et un flacon sous blister ?`,
      answer: `Le testeur (boîte neutre) privilégie le meilleur tarif pour un usage personnel, l'édition Master Qualité offre flacon et coffret de présentation soignés à 350 MAD, et le parfum original scellé propose le coffret commercial officiel.`
    },
    {
      question: `Quels sont les modes de paiement et garanties pour les parfums ${brandLabel} ?`,
      answer: `Vous bénéficiez de la vérification du colis devant le livreur avant paiement en espèces à la livraison (Cash on Delivery) et d'un délai d'échange de 7 jours partout au Maroc.`
    }
  ];
}

/**
 * Generates dynamic FAQ items for Category & Testeurs collection pages.
 */
export function getCategoryFaq(categoryLabel: string, isTester: boolean = true): FaqItem[] {
  const typeText = isTester ? 'testeurs de parfums' : 'parfums originaux';
  return [
    {
      question: `Pourquoi acheter des ${typeText} ${categoryLabel.toLowerCase()} chez NAY Parfums Maroc ?`,
      answer: `NAY Parfums sélectionne rigoureusement les meilleurs ${typeText} ${categoryLabel.toLowerCase()} des plus grandes maisons de luxe mondiales, proposés au meilleur prix en MAD avec livraison express et paiement à la livraison au Maroc.`
    },
    {
      question: `Les ${typeText} ont-ils la même tenue et projection ?`,
      answer: `Absolument. Les testeurs sont fabriqués dans les mêmes usines et sur les mêmes lignes de production que les flacons grand public. La concentration en huiles parfumées et la pyramide olfactive sont 100% identiques.`
    },
    {
      question: `Quelles sont les conditions de livraison et de paiement au Maroc ?`,
      answer: `Livraison rapide en 24h à 48h sur Casablanca, Rabat, Marrakech, Tanger, Fès, Meknès, Oujda, Agadir et tout le Maroc. Paiement en espèces à la livraison (COD) et livraison offerte dès 800 MAD d'achat.`
    }
  ];
}

/**
 * Generates dynamic FAQ items for Parfums Originaux (scellés) collection page.
 */
export function getOriginauxCategoryFaq(): FaqItem[] {
  return [
    {
      question: "Vos parfums scellés sont-ils 100% originaux et garantis ?",
      answer: "Absolument. Tous les parfums proposés sur NAY Parfums proviennent de circuits de distribution agréés en Europe. Chaque flacon est livré dans son emballage d'origine scellé sous cellophane avec code de lot (batch code) officiel vérifiable."
    },
    {
      question: "Quelle est la différence entre un parfum original scellé et un testeur ?",
      answer: "Le jus, la concentration d'essence et le flacon en verre sont strictement identiques. Le parfum original scellé comprend le coffret commercial complet de luxe, idéal pour offrir en cadeau. Le testeur est livré dans un carton neutre, offrant une économie de 30% à 50% pour un usage personnel."
    },
    {
      question: "Quels sont les délais et tarifs de livraison au Maroc ?",
      answer: "La livraison est effectuée en 24h à 48h ouvrables à Casablanca, Rabat, Marrakech, Tanger, Fès, Agadir et partout au Maroc. Les frais de port s'élèvent à 35 MAD et la livraison est 100% gratuite dès 800 MAD d'achat."
    },
    {
      question: "Comment régler ma commande en toute sécurité ?",
      answer: "Vous bénéficiez du paiement en espèces à la livraison (Cash on Delivery). Vous réglez directement auprès du transporteur après avoir reçu et inspecté votre colis."
    }
  ];
}

/**
 * Generates dynamic FAQ items for Parfums Orientaux collection page.
 */
export function getOrientalCategoryFaq(): FaqItem[] {
  return [
    {
      question: "Pourquoi les parfums orientaux sont-ils si populaires au Maroc ?",
      answer: "La parfumerie orientale est intimement liée à l'art de vivre marocain. Riches en bois de oud noble, ambre chaud, fève tonka et épices précieuses, les parfums orientaux offrent une signature olfactive envoûtante, un sillage affirmé et une tenue remarquable de plus de 12 heures."
    },
    {
      question: "Quelle est la différence entre un parfum occidental et un parfum oriental ?",
      answer: "Les créations occidentales privilégient généralement les notes de tête hespéridées ou florales légères, tandis que les parfums orientaux s'appuient sur des matières premières denses et chaleureuses (résines, encens, cuir, vanille, ambre gris) qui projettent avec puissance et évoluent harmonieusement sur la peau."
    },
    {
      question: "Comment porter un parfum oriental sous le climat marocain ?",
      answer: "Durant les saisons fraîches (automne et hiver) ou en soirée, les parfums orientaux s'expriment à merveille. Lors des fortes chaleurs estivales, privilégiez une application modérée sur les vêtements ou choisissez des compositions équilibrées avec des notes fraîches (rose, bergamote, fruits méditerranéens)."
    },
    {
      question: "Quelles sont les conditions de commande et de paiement au Maroc ?",
      answer: "NAY Parfums expédie votre commande en 24h à 48h partout au Maroc avec suivi de livraison et paiement en espèces à la réception (Cash on Delivery) pour une tranquillité d'esprit absolue."
    }
  ];
}

/**
 * Builds Schema.org FAQPage JSON-LD.
 */
export function createFaqJsonLd(faqItems: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}
