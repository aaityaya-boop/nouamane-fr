/**
 * Official Ozon Express — Secteurs & Quartiers de Casablanca
 * Source: Ozon Express Guide de livraison (29 secteurs · 277 quartiers, FR + AR)
 * Every sector ID is verified against the live GET https://api.ozonexpress.ma/cities endpoint.
 */

export interface CasablancaSector {
  sectorNumber: number;
  ozonCityId: string;
  nameFr: string;
  nameAr: string;
  deliveredPrice: number;
  refusedPrice: number;
  /** French & Arabic neighborhood / landmark names (lowercase-matched, accent/punct-stripped) */
  quartiers: Array<{ fr: string; ar: string; overrideCityId?: string }>;
}

export interface CasablancaSectorMatch {
  ozonCityId: string;
  sectorNameFr: string;
  sectorNameAr: string;
  sectorNumber: number;
  matchedQuartier: string;
  deliveredPrice: number;
  refusedPrice: number;
  confidence: 'quartier' | 'sector' | 'default';
}

export const CASABLANCA_SECTORS: CasablancaSector[] = [
  {
    sectorNumber: 1,
    ozonCityId: '2192',
    nameFr: 'Lahraouiyine',
    nameAr: 'لهراويين',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Lahraouiyine', ar: 'لهراويين' },
      { fr: 'Al Omrane', ar: 'العمران' },
      { fr: 'Al Madina Al Jadida', ar: 'المدينة الجديدة' },
      { fr: 'Saâda', ar: 'السعادة' },
      { fr: 'Al Ghofrane', ar: 'الغفران' },
      { fr: 'Al Amal', ar: 'الأمل' },
      { fr: 'Al Fath', ar: 'الفتح' },
      { fr: 'Al Wahda', ar: 'الوحدة' },
    ],
  },
  {
    sectorNumber: 2,
    ozonCityId: '1419',
    nameFr: 'Sidi Hajjaj',
    nameAr: 'سيدي حجاج',
    deliveredPrice: 35,
    refusedPrice: 10,
    quartiers: [
      { fr: 'Sidi Hajjaj', ar: 'سيدي حجاج' },
      { fr: 'Sbit', ar: 'اسبيت' },
      { fr: 'Arriad', ar: 'الرياض' },
      { fr: 'El Alia', ar: 'العالية' },
      { fr: 'Al Badr', ar: 'البدر' },
      { fr: 'Allaymouna', ar: 'الليمونة' },
      { fr: 'Tit Mellil', ar: 'تيط مليل', overrideCityId: '478' },
      { fr: 'Oued Hassar', ar: 'واد حصار' },
      { fr: 'Oued El Maleh', ar: 'واد المالح' },
      { fr: 'Chams Al Madina', ar: 'شمس المدينة' },
    ],
  },
  {
    sectorNumber: 3,
    ozonCityId: '2165',
    nameFr: 'Sidi Maarouf',
    nameAr: 'سيدي معروف',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Sidi Maarouf', ar: 'سيدي معروف' },
      { fr: 'Sidi Maarouf Centre', ar: 'سيدي معروف المركز' },
      { fr: 'Zenith', ar: 'زينيت' },
      { fr: 'Azbane', ar: 'أزبن' },
      { fr: 'Annassim', ar: 'النسيم' },
      { fr: 'Al Mostakbal', ar: 'المستقبل' },
    ],
  },
  {
    sectorNumber: 4,
    ozonCityId: '2166',
    nameFr: 'Lissasfa',
    nameAr: 'ليساسفة',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Lissasfa', ar: 'ليساسفة' },
      { fr: 'Lissasfa Center', ar: 'ليساسفة المركز' },
      { fr: 'Lissasfa Al Oulia', ar: 'ليساسفة العليا' },
      { fr: 'Almaz', ar: 'ألماز' },
      { fr: 'Allaymoun', ar: 'الليمون' },
      { fr: 'Nassim Islane', ar: 'نسيم إسلان' },
      { fr: 'Kasbat Lamine', ar: 'قصبة الأمين' },
    ],
  },
  {
    sectorNumber: 5,
    ozonCityId: '2167',
    nameFr: 'Moulay Rachid',
    nameAr: 'مولاي رشيد',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Moulay Rachid', ar: 'مولاي رشيد' },
      { fr: 'Mouay Rachid', ar: 'مولاي رشيد' },
      { fr: 'Al Baidaa', ar: 'البيضاء' },
      { fr: 'Abdelkader Essahraoui', ar: 'شارع عبد القادر الصحراوي' },
      { fr: 'Al Massira', ar: 'المسيرة' },
      { fr: 'Groupes 1-2-3-4', ar: 'المجموعات 1-2-3-4' },
      { fr: 'Lalla Meriem', ar: 'للا مريم' },
      { fr: 'El Baraka', ar: 'البركة' },
      { fr: 'Faculté Ben M\'sik', ar: 'كلية بن مسيك' },
      { fr: 'Ben Msik', ar: 'بن مسيك' },
    ],
  },
  {
    sectorNumber: 6,
    ozonCityId: '2169',
    nameFr: 'Sbata',
    nameAr: 'سباتة',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Sbata', ar: 'سباتة' },
      { fr: 'Sbata Centre', ar: 'سباتة المركز' },
      { fr: 'Rue Chejjar', ar: 'شارع الشجار' },
      { fr: 'Sakia El Hamra', ar: 'الساقية الحمراء' },
      { fr: 'Salmia', ar: 'سلمية' },
      { fr: 'Salmia 1', ar: 'سلمية 1' },
      { fr: 'Salmia 2', ar: 'سلمية 2' },
      { fr: 'Oued Dahab', ar: 'واد الذهب' },
      { fr: 'Avenue Eddakhla', ar: 'شارع الداخلة' },
      { fr: 'Jamila', ar: 'جميلة' },
      { fr: 'Jamila 1', ar: 'جميلة 1' },
      { fr: 'Jamila 2', ar: 'جميلة 2' },
    ],
  },
  {
    sectorNumber: 7,
    ozonCityId: '2170',
    nameFr: 'Beauséjour',
    nameAr: 'بوسيجور',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Beauséjour', ar: 'بوسيجور' },
      { fr: 'Beausejour', ar: 'بوسيجور' },
      { fr: 'Oasis', ar: 'الواحة', overrideCityId: '2171' },
      { fr: 'Casablanca Finance City', ar: 'القطب المالي' },
      { fr: 'CFC', ar: 'القطب المالي' },
      { fr: 'Faculté Route El Jadida', ar: 'كلية طريق الجديدة' },
      { fr: 'Bayt Al Maarifa', ar: 'بيت المعرفة' },
    ],
  },
  {
    sectorNumber: 8,
    ozonCityId: '2174',
    nameFr: 'Centre-Ville',
    nameAr: 'مركز المدينة',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Centre Ville', ar: 'مركز المدينة' },
      { fr: 'Center Ville', ar: 'مركز المدينة' },
      { fr: 'Place Maréchal', ar: 'ساحة الماريشال' },
      { fr: 'Jamaa Chelouh', ar: 'جامع الشلوح' },
      { fr: '17 Étages', ar: '17 طابق' },
      { fr: 'Bab Marrakech', ar: 'باب مراكش' },
      { fr: 'Medina Al Qadima', ar: 'المدينة القديمة' },
      { fr: 'Ancienne Medina', ar: 'المدينة القديمة' },
      { fr: 'Hyatt Regency', ar: 'فندق حياة ريجنسي' },
      { fr: 'Café France', ar: 'مقهى فرنسا' },
      { fr: 'Marina Casablanca', ar: 'مارينا الدار البيضاء' },
      { fr: 'Casa Port', ar: 'كازا بورت' },
      { fr: 'Sqala', ar: 'السقالة' },
      { fr: 'Quartier Cuba', ar: 'حي كوبا' },
      { fr: 'Boulevard Tafilalt', ar: 'شارع تافيلالت' },
      { fr: 'Bhira', ar: 'البحيرة' },
      { fr: 'Cimetière Israélite', ar: 'المقبرة الاسرائيلية' },
      { fr: 'Derb Khalifa', ar: 'درب خليفة' },
      { fr: 'Tour Crystal', ar: 'برج كريستال' },
      { fr: 'Place Nations Unies', ar: 'ساحة الأمم المتحدة' },
      { fr: 'Place Notion Unies', ar: 'ساحة الأمم المتحدة' },
      { fr: 'Koura El Ardia', ar: 'الكرة الارضية' },
      { fr: 'Derb Talian', ar: 'درب الطاليان' },
      { fr: 'Derb Lengliz', ar: 'درب الانجليز' },
      { fr: 'Derb Jerad', ar: 'درب الجراد' },
    ],
  },
  {
    sectorNumber: 9,
    ozonCityId: '2175',
    nameFr: 'Derb Omar',
    nameAr: 'درب عمر',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Derb Omar', ar: 'درب عمر' },
      { fr: 'Kissariat Al Baidaa', ar: 'قيسارية البيضاء' },
      { fr: 'Rue Khouribga', ar: 'شارع خريبكة' },
      { fr: 'Sahat Al Horria', ar: 'ساحة الحرية' },
      { fr: 'Lalla El Yacout', ar: 'للا الياقوت' },
    ],
  },
  {
    sectorNumber: 10,
    ozonCityId: '2176',
    nameFr: 'Derb Sultan',
    nameAr: 'درب السلطان',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Derb Sultan', ar: 'درب السلطان' },
      { fr: 'Derb Sultane', ar: 'درب السلطان' },
      { fr: 'Derb Milan', ar: 'درب ميلان' },
      { fr: 'Garage Allal', ar: 'كراج علال' },
      { fr: 'Hay El Farah', ar: 'حي الفرح' },
      { fr: 'Laqriaa', ar: 'القريعة' },
      { fr: 'Qriaa', ar: 'القريعة' },
      { fr: 'Avenue Mohammed 6', ar: 'شارع محمد السادس' },
      { fr: 'Mohammed VI', ar: 'محمد السادس' },
      { fr: 'Laqssar', ar: 'القصر' },
      { fr: 'Derb Kabir', ar: 'الدرب الكبير' },
      { fr: 'Fida', ar: 'الفداء' },
      { fr: 'Station Ouled Ziane', ar: 'محطة أولاد زيان' },
      { fr: 'Ouled Ziane', ar: 'أولاد زيان' },
      { fr: 'Sahat Seraghna', ar: 'ساحة السراغنة' },
      { fr: 'Bouchentouf', ar: 'بوشنتوف' },
      { fr: 'Derb Lihoudi', ar: 'درب اليهودي' },
      { fr: 'Al Houbous', ar: 'الأحباس' },
      { fr: 'Habous', ar: 'الأحباس' },
      { fr: 'Kissariat Saadi', ar: 'قيسارية السعدي' },
    ],
  },
  {
    sectorNumber: 11,
    ozonCityId: '2177',
    nameFr: 'Oulfa',
    nameAr: 'أولفة',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Oulfa', ar: 'أولفا' },
      { fr: 'Oulfa Centre', ar: 'أولفا المركز' },
      { fr: 'Al Azhar Oulfa', ar: 'الأزهر أولفا' },
      { fr: 'Jorch', ar: 'جورج' },
      { fr: 'Haj Fateh', ar: 'الحاج الفاتح' },
      { fr: 'Achaykh Khalifa', ar: 'الشيخ خليفة' },
      { fr: 'Hay Salam', ar: 'حي السلام' },
      { fr: 'Echahdia', ar: 'الشهدية' },
      { fr: 'Zoubir', ar: 'الزوبير' },
      { fr: 'Oum Errabii', ar: 'أم الربيع' },
      { fr: 'Oued Sebou', ar: 'واد سبو' },
      { fr: 'Avenue Oued Law', ar: 'شارع واد لاو' },
      { fr: 'Oued Tensift', ar: 'واد تانسيفت' },
      { fr: 'Avenue Malouia', ar: 'شارع ملوية' },
    ],
  },
  {
    sectorNumber: 12,
    ozonCityId: '2168',
    nameFr: 'Sidi Othmane',
    nameAr: 'سيدي عثمان',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Sidi Othmane', ar: 'سيدي عثمان' },
      { fr: 'Sidi Otmane', ar: 'سيدي عثمان' },
      { fr: 'Marché Criou', ar: 'سوق كريو' },
      { fr: 'Hay Annour', ar: 'حي النور' },
      { fr: 'Joulane', ar: 'جولان' },
      { fr: 'Jaouadi', ar: 'الجوادي' },
      { fr: 'Calojera', ar: 'كالوجيرا' },
      { fr: 'Rue Annil', ar: 'شارع النيل' },
      { fr: 'Hay Salama', ar: 'حي السلامة' },
    ],
  },
  {
    sectorNumber: 13,
    ozonCityId: '2172',
    nameFr: 'Bourgogne',
    nameAr: 'بوركون',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Bourgogne', ar: 'بوركون' },
      { fr: 'Mosquée Hassan II', ar: 'مسجد الحسن الثاني' },
      { fr: 'Al Anq', ar: 'العنق' },
      { fr: 'El Hank', ar: 'العنق' },
      { fr: 'Boulevard de la Corniche', ar: 'بولفار الكورنيش' },
      { fr: 'Hajjajma', ar: 'الهجاجمة' },
      { fr: 'Ragouba', ar: 'الركوبة' },
      { fr: 'Rue Tantan', ar: 'شارع طانطان' },
      { fr: 'Al Ouinia Al Harra', ar: 'العوينة الحارة' },
      { fr: 'Ain Atiq', ar: 'عين عتيق' },
    ],
  },
  {
    sectorNumber: 14,
    ozonCityId: '2173',
    nameFr: 'Aïn Diab',
    nameAr: 'عين الذياب',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Ain Diab', ar: 'عين الذياب' },
      { fr: 'Morocco Mall', ar: 'موروكو مول' },
      { fr: 'Anfa Place', ar: 'أنفا بلاص' },
      { fr: 'Madame Choual', ar: 'مدام شوال' },
      { fr: 'Madame Lola', ar: 'مدام لولا' },
    ],
  },
  {
    sectorNumber: 15,
    ozonCityId: '2182',
    nameFr: 'Hay Hassani',
    nameAr: 'الحي الحسني',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Hay Hassani', ar: 'الحي الحسني' },
      { fr: 'Derb Lahna', ar: 'درب الهنة' },
      { fr: 'Ciel', ar: 'سيال' },
      { fr: 'CIL', ar: 'سيال' },
      { fr: 'Mazola', ar: 'مازولا' },
      { fr: 'Sidi El Khadir', ar: 'سيدي الخدير' },
      { fr: 'Massimi', ar: 'ماسيمي' },
      { fr: 'Derb Najma', ar: 'درب النجمة' },
      { fr: 'Cité de Police', ar: 'حي الشرطة' },
      { fr: 'Rue Afghanistan', ar: 'شارع أفغانستان' },
      { fr: 'Marjane Hay Hassani', ar: 'مرجان الحي الحسني' },
      { fr: 'Baraka', ar: 'البركة' },
      { fr: 'Ben Sina', ar: 'ابن سينا' },
      { fr: 'Rue Abi Ragrag', ar: 'شارع أبي رقراق' },
      { fr: 'Derb Al Hourria', ar: 'درب الحرية' },
      { fr: 'Derb Jamila', ar: 'درب جميلة' },
    ],
  },
  {
    sectorNumber: 16,
    ozonCityId: '2183',
    nameFr: 'Sidi Bernoussi',
    nameAr: 'سيدي البرنوصي',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Sidi Bernoussi', ar: 'سيدي البرنوصي' },
      { fr: 'Bernoussi', ar: 'البرنوصي' },
      { fr: 'Saddfil', ar: 'سدفل' },
      { fr: 'Safir', ar: 'سفير' },
      { fr: 'Tarek', ar: 'طارق' },
      { fr: 'Cinéma Bernoussi', ar: 'سينما البرنوصي' },
      { fr: 'Derb El Maaguiz', ar: 'درب المعكيز' },
      { fr: 'Hay Al Qods', ar: 'حي القدس' },
      { fr: 'Boulevard Maghreb Arabi', ar: 'بولفار المغرب العربي' },
      { fr: 'Al Azhar', ar: 'الزهر' },
      { fr: 'Azhar', ar: 'أزهر' },
    ],
  },
  {
    sectorNumber: 17,
    ozonCityId: '2184',
    nameFr: 'Aïn Sebaâ',
    nameAr: 'عين السبع',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Ain Sebaa', ar: 'عين السبع' },
      { fr: 'Ain Sbaa', ar: 'عين السبع' },
      { fr: 'Rue Chefchaouni', ar: 'شارع الشفشاوني' },
      { fr: 'Chefchaouni', ar: 'الشفشاوني' },
      { fr: 'Mosquée Charquaoui', ar: 'مسجد الشرقاوي' },
      { fr: 'Marjane Ain Sebaa', ar: 'مرجان عين السبع' },
      { fr: 'Okacha', ar: 'عكاشة' },
      { fr: 'Al Ouarda', ar: 'الوردة' },
      { fr: 'Zone Industrielle', ar: 'الحي الصناعي' },
      { fr: 'Al Wifaq', ar: 'الوفاق' },
      { fr: 'Rue Ahmed Makouar', ar: 'شارع أحمد المكوار' },
      { fr: 'Gare Ain Sebaa', ar: 'محطة عين السبع' },
      { fr: 'Hay Ennakhil', ar: 'حي النخيل' },
    ],
  },
  {
    sectorNumber: 18,
    ozonCityId: '2185',
    nameFr: 'Anassi',
    nameAr: 'اناسي',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Anassi', ar: 'اناسي' },
      { fr: 'Projet Anassi', ar: 'مشروع أناسي' },
      { fr: 'Annahda', ar: 'النهضة' },
      { fr: 'Salam 1', ar: 'السلام 1' },
      { fr: 'Salam 2', ar: 'السلام 2' },
      { fr: 'Ahlam Sakan', ar: 'أحلام سكن' },
      { fr: 'El Kouchi', ar: 'الكوشي' },
      { fr: 'Dior Marrakech', ar: 'ديور مراكش' },
      { fr: 'Redouane', ar: 'رضوان' },
      { fr: 'Tindouf', ar: 'تندوف' },
      { fr: 'Alliance', ar: 'أليانس' },
      { fr: 'Najmat Sidi Moumen', ar: 'نجمة سيدي مومن' },
      { fr: 'Rue Zefzaf', ar: 'شارع زفزاف' },
      { fr: 'Al Baida', ar: 'البيضاء' },
    ],
  },
  {
    sectorNumber: 19,
    ozonCityId: '2186',
    nameFr: 'Sidi Moumen',
    nameAr: 'سيدي مومن',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Sidi Moumen', ar: 'سيدي مومن' },
      { fr: 'Sidi Moumen Lakdim', ar: 'سيدي مومن القديم' },
      { fr: 'Jawhara', ar: 'الجوهرة' },
      { fr: 'Annakhil', ar: 'النخيل' },
      { fr: 'El Yakine', ar: 'اليقين' },
      { fr: 'Al Houda', ar: 'الهدى' },
      { fr: 'Chaimaa', ar: 'شيماء' },
      { fr: 'Hay Eddouma', ar: 'حي الدومة' },
      { fr: 'Al Boustane', ar: 'البستان' },
      { fr: 'Al Outour', ar: 'العطور' },
      { fr: 'Eddalia', ar: 'الدالية' },
      { fr: 'Al Karam', ar: 'الكرم' },
      { fr: 'Hay Al Qarya', ar: 'حي القرية' },
      { fr: 'Mbrouka', ar: 'مبروكة' },
      { fr: 'Boulevard Houssine Soussi', ar: 'بولفار الحسين السوسي' },
    ],
  },
  {
    sectorNumber: 20,
    ozonCityId: '2187',
    nameFr: 'Hay Mohammadi',
    nameAr: 'الحي المحمدي',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Hay Mohammadi', ar: 'الحي المحمدي' },
      { fr: 'Al Hizam', ar: 'الحزام' },
      { fr: 'Dar Salam', ar: 'دار السلامة' },
      { fr: 'Hay Adil', ar: 'حي عادل' },
      { fr: 'Fouarate', ar: 'فوارات' },
      { fr: 'Kissariat Hay Mohammadi', ar: 'قيسارية الحي المحمدي' },
      { fr: 'Dar Lamane', ar: 'دار الأمان' },
      { fr: 'Hay Essemara', ar: 'حي السمارة' },
      { fr: 'Daourat Mdakra', ar: 'دورة مذاكرة' },
      { fr: 'Mohammed V Hospital', ar: 'مستشفى محمد الخامس' },
      { fr: 'Al Antaria', ar: 'العنترية' },
      { fr: 'La Villette', ar: 'لافيلت' },
    ],
  },
  {
    sectorNumber: 21,
    ozonCityId: '2188',
    nameFr: 'Aïn Borja',
    nameAr: 'عين البرجة',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Ain Borja', ar: 'عين البرجة' },
      { fr: 'Ben Tachfine', ar: 'بن تاشفين' },
      { fr: 'La Gironde', ar: 'لا جيروند' },
      { fr: 'Aswak Salam', ar: 'أسواق السلام' },
      { fr: 'Chimie Couleur', ar: 'شيمي كولور' },
    ],
  },
  {
    sectorNumber: 22,
    ozonCityId: '2178',
    nameFr: '2 Mars',
    nameAr: '2 مارس',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: '2 Mars', ar: '2 مارس' },
      { fr: '2Mars', ar: '2 مارس' },
      { fr: 'Les Hôpitaux', ar: 'المستشفيات' },
      { fr: 'Quartier des Hôpitaux', ar: 'حي المستشفيات' },
      { fr: 'Hopitaux', ar: 'المستشفيات' },
      { fr: 'Mers Sultan', ar: 'مرس السلطان' },
      { fr: 'Benjdia', ar: 'بنجدية' },
      { fr: '20 Août', ar: '20 غشت' },
      { fr: 'Hermitage', ar: 'هيرميتاج' },
      { fr: 'Derb Ghallef', ar: 'درب غلف' },
      { fr: 'Abdelmoumen', ar: 'عبد المومن' },
      { fr: '11 Janvier', ar: '11 يناير' },
      { fr: 'Riviera', ar: 'ريفيرا' },
      { fr: 'Anoual', ar: 'أنوال' },
      { fr: 'Avenue Hassan II', ar: 'شارع الحسن الثاني' },
      { fr: 'Val Fleuri', ar: 'فال فلوري' },
      { fr: 'Wilaya de Sécurité', ar: 'ولاية الأمن' },
      { fr: 'Moulay Driss I', ar: 'مولاي إدريس الأول' },
    ],
  },
  {
    sectorNumber: 23,
    ozonCityId: '2179',
    nameFr: 'Maârif',
    nameAr: 'المعاريف',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Maarif', ar: 'المعاريف' },
      { fr: 'Boulevard Zerktouni', ar: 'بولفار الزرقطوني' },
      { fr: 'Zerktouni', ar: 'الزرقطوني' },
      { fr: 'Boulevard Massira', ar: 'بولفار المسيرة' },
      { fr: 'Stade d\'Honneur', ar: 'ملعب الشرف' },
      { fr: 'Normandie', ar: 'نورماندي' },
      { fr: 'Bir Anzarane', ar: 'بير أنزران' },
      { fr: 'Socrate', ar: 'سقراط' },
      { fr: 'Brahim Roudani', ar: 'إبراهيم الروداني' },
      { fr: 'Roudani', ar: 'الروداني' },
      { fr: 'Rue Fourate', ar: 'شارع الفرات' },
    ],
  },
  {
    sectorNumber: 24,
    ozonCityId: '2180',
    nameFr: 'Aïn Chock',
    nameAr: 'عين الشق',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Ain Chock', ar: 'عين الشق' },
      { fr: 'Rue Al Inara', ar: 'شارع الإنارة' },
      { fr: 'Inara', ar: 'الإنارة' },
      { fr: 'Hay Moulay Chrif', ar: 'حي مولاي الشريف' },
      { fr: 'Hay Chrifa', ar: 'حي الشريفة' },
      { fr: 'Mandarona', ar: 'مندرونة' },
      { fr: 'Derb Al Khir', ar: 'درب الخير' },
      { fr: 'Al Mandar Al Aamma', ar: 'المنظر العام' },
      { fr: 'Hay Rmila', ar: 'حي الرميلة' },
      { fr: 'Hay Moulay Abdellah', ar: 'حي مولاي عبد الله' },
      { fr: 'Rue Baghdad', ar: 'شارع بغداد' },
    ],
  },
  {
    sectorNumber: 25,
    ozonCityId: '2181',
    nameFr: 'Californie',
    nameAr: 'كاليفورنيا',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Californie', ar: 'كاليفورنيا' },
      { fr: 'Jnane Californie', ar: 'جنان كاليفورنيا' },
      { fr: 'Taddart', ar: 'تادارت' },
      { fr: 'Rue Annador', ar: 'شارع الناظور' },
      { fr: 'Bachkou', ar: 'باشكو' },
      { fr: 'Gare Oasis', ar: 'محطة الواحة' },
      { fr: 'Sidi Masâoud', ar: 'سيدي مسعود' },
      { fr: 'Sidi Messaoud', ar: 'سيدي مسعود' },
    ],
  },
  {
    sectorNumber: 26,
    ozonCityId: '2189',
    nameFr: 'Roches Noires',
    nameAr: 'الصخور السوداء',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Roches Noires', ar: 'الصخور السوداء' },
      { fr: 'Boulevard My Ismail', ar: 'بولفار مولاي إسماعيل' },
      { fr: 'Moulay Ismail', ar: 'مولاي إسماعيل' },
      { fr: 'Royal Mansour', ar: 'رويال منصور' },
      { fr: 'Boulevard Mohammed V', ar: 'بولفار محمد الخامس' },
      { fr: 'Belvédère', ar: 'بلفيدير' },
      { fr: 'Boulevard Ba Hmad', ar: 'بولفار باحماد' },
      { fr: 'Emile Zola', ar: 'إميل زولا' },
      { fr: 'Casa Voyageurs', ar: 'كازا فوياجور' },
      { fr: 'Mohammed Dghoughi', ar: 'محمد الدغوغي' },
    ],
  },
  {
    sectorNumber: 27,
    ozonCityId: '2190',
    nameFr: 'Anfa',
    nameAr: 'انفا',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Anfa', ar: 'انفا' },
      { fr: 'Sidi Belyout', ar: 'سيدي بليوط' },
      { fr: 'Ziraoui', ar: 'زيراوي' },
      { fr: 'Boulevard Moulay Youssef', ar: 'بولفار مولاي يوسف' },
      { fr: 'Boulevard de Bordeaux', ar: 'بولفار بوردو' },
      { fr: 'Lyautey', ar: 'ليوطي' },
      { fr: 'Racine', ar: 'راسين' },
      { fr: 'Gauthier', ar: 'غوتييه' },
      { fr: 'Moussa Ibn Noussair', ar: 'موسى بن نصير' },
    ],
  },
  {
    sectorNumber: 28,
    ozonCityId: '2191',
    nameFr: 'Tacharouk',
    nameAr: 'التشارك',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Tacharouk', ar: 'التشارك' },
      { fr: 'Annaim', ar: 'النعيم' },
      { fr: 'Hay Alfadl', ar: 'حي الفضل' },
      { fr: 'Agdal', ar: 'أكدال' },
      { fr: 'Al Hadiqa', ar: 'الحديقة' },
      { fr: 'Hay Al Oualaa', ar: 'حي الولاء' },
    ],
  },
  {
    sectorNumber: 29,
    ozonCityId: '2193',
    nameFr: 'Bournazel',
    nameAr: 'بورنازيل',
    deliveredPrice: 20,
    refusedPrice: 0,
    quartiers: [
      { fr: 'Bournazel', ar: 'بورنازيل' },
      { fr: 'Hay Raja', ar: 'حي الرجاء' },
      { fr: 'Hay Sedri', ar: 'حي السدري' },
      { fr: 'Hay Sadri', ar: 'حي السدري' },
      { fr: 'Sadri', ar: 'السدري' },
      { fr: 'Hmara', ar: 'الحمارة' },
      { fr: 'Dyar Al Oufa', ar: 'ديار الوفاء' },
      { fr: 'Iqamat Zaytouna', ar: 'إقامات الزيتونة' },
      { fr: 'Rue Mohammed Bouziane', ar: 'شارع محمد بوزيان' },
    ],
  },
];

function normalizeMatchText(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/['’\-–—.,/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Common residence / project names that appear across MANY Casablanca sectors.
 * They MUST NOT override an explicit sector name (e.g. "Residence Al Fath, Oulfa"
 * must match Oulfa [2177], NEVER Lahraouiyine [2192]!).
 */
const GENERIC_RESIDENCE_WORDS = new Set([
  'al fath',
  'fath',
  'al amal',
  'amal',
  'saada',
  'al badr',
  'badr',
  'al wifaq',
  'wifaq',
  'al houda',
  'houda',
  'al karam',
  'karam',
  'baraka',
  'el baraka',
  'salam',
  'salam 1',
  'salam 2',
  'al qods',
  'qods',
  'al azhar',
  'azhar',
  'arriad',
  'annahda',
  'redouane',
  'chaimaa',
  'tarek',
  'jawhara',
  'al massira',
  'al baida',
  'al baidaa',
  'al omrane',
  'al wahda',
  'al ghofrane',
  'al hadiqa',
  'annour',
  'hay salam',
  'hay al qods',
  'al alia',
  'al boustane',
  'annakhil',
  'mbrouka',
  'dar salam',
]);

/** Common Moroccan Latin-script spelling variations seen in real customer addresses */
const PHONETIC_ALIASES: Array<{ variant: string; canonical: string }> = [
  { variant: 'zoubair', canonical: 'zoubir' },
  { variant: 'zoubire', canonical: 'zoubir' },
  { variant: 'zobir', canonical: 'zoubir' },
  { variant: 'zubair', canonical: 'zoubir' },
  { variant: 'olfa', canonical: 'oulfa' },
  { variant: 'oualfa', canonical: 'oulfa' },
  { variant: 'bernousi', canonical: 'bernoussi' },
  { variant: 'brnoussi', canonical: 'bernoussi' },
  { variant: 'marif', canonical: 'maarif' },
  { variant: 'ain chok', canonical: 'ain chock' },
  { variant: 'ain sbaa', canonical: 'ain sebaa' },
  { variant: 'lisasfa', canonical: 'lissasfa' },
  { variant: 'sidi marouf', canonical: 'sidi maarouf' },
  { variant: 'sidi ma3rouf', canonical: 'sidi maarouf' },
  { variant: 'hay hasani', canonical: 'hay hassani' },
  { variant: 'hay mohamadi', canonical: 'hay mohammadi' },
  { variant: 'moulay rchid', canonical: 'moulay rachid' },
  { variant: 'derb soltan', canonical: 'derb sultan' },
  { variant: 'derb soltane', canonical: 'derb sultan' },
  { variant: 'bousijour', canonical: 'beausejour' },
  { variant: 'bousejour', canonical: 'beausejour' },
  { variant: 'anasi', canonical: 'anassi' },
  { variant: 'roche noire', canonical: 'roches noires' },
  { variant: 'sidi momen', canonical: 'sidi moumen' },
  { variant: 'sidi otman', canonical: 'sidi othmane' },
  { variant: 'sidi hajaj', canonical: 'sidi hajjaj' },
  { variant: 'lahraouine', canonical: 'lahraouiyine' },
  { variant: 'tit melil', canonical: 'tit mellil' },
  { variant: 'tacharok', canonical: 'tacharouk' },
  { variant: 'bornazel', canonical: 'bournazel' },
  { variant: 'derb ghalef', canonical: 'derb ghallef' },
  { variant: 'abdelmomen', canonical: 'abdelmoumen' },
  { variant: 'boulevard zerktoni', canonical: 'zerktouni' },
  { variant: 'zerktoni', canonical: 'zerktouni' },
  { variant: 'californe', canonical: 'californie' },
  { variant: 'borgogne', canonical: 'bourgogne' },
  { variant: 'ain diab', canonical: 'ain diab' },
  { variant: 'moroco mall', canonical: 'morocco mall' },
  { variant: 'gotier', canonical: 'gauthier' },
];

function applyPhoneticAliases(normalized: string): string {
  let out = ` ${normalized} `;
  for (const { variant, canonical } of PHONETIC_ALIASES) {
    if (out.includes(` ${variant} `)) {
      out = out.split(` ${variant} `).join(` ${canonical} `);
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

function isInsideResidenceName(haystack: string, needle: string): boolean {
  const idx = haystack.indexOf(needle);
  if (idx <= 0) return false;
  const before = haystack.slice(0, idx).trim();
  return /(?:residence|residance|res|immeuble|imm|projet|groupe|lotissement|lot)$/.test(before);
}

/**
 * Clean dropdown options for the Checkout Casablanca Sector Selector (FR + AR).
 */
export const CASABLANCA_SECTOR_OPTIONS = CASABLANCA_SECTORS.map((s) => ({
  ozonCityId: s.ozonCityId,
  value: `Casablanca – ${s.nameFr}`,
  labelFr: s.nameFr,
  labelAr: s.nameAr,
  hint: s.quartiers
    .slice(1, 4)
    .map((q) => q.fr)
    .join(', '),
}));

/**
 * Resolves any Casablanca address (in French OR Arabic) to its exact
 * Ozon Express sector ID using the official 29-sector / 277-quartier directory.
 *
 * Priority Tiers:
 *  - Tier 1 (+1000): Explicit sector name (e.g. "Oulfa", "Maarif", "Sidi Bernoussi")
 *                    or explicit city override ("Tit Mellil").
 *  - Tier 2 (+500):  Unambiguous neighborhood / landmark (e.g. "Zoubir", "Gauthier", "Morocco Mall").
 *  - Tier 3 (+50):   Generic residence/street names ("Al Fath", "Al Amal", "Saada", "Salam", ...).
 *                    Never overrides an explicit sector or unambiguous neighborhood.
 *  - Penalty (-300): Mentioned immediately after "residence / imm / projet / lot".
 */
export function resolveCasablancaSector(address?: string | null): CasablancaSectorMatch {
  const rawNorm = normalizeMatchText(address || '');
  const haystack = applyPhoneticAliases(rawNorm);

  if (haystack) {
    let bestMatch: {
      sector: CasablancaSector;
      cityId: string;
      quartierLabel: string;
      score: number;
      confidence: 'quartier' | 'sector';
    } | null = null;

    for (const sector of CASABLANCA_SECTORS) {
      const sectorFrNorm = normalizeMatchText(sector.nameFr);
      const sectorArNorm = normalizeMatchText(sector.nameAr);

      for (const q of sector.quartiers) {
        const frNorm = normalizeMatchText(q.fr);
        const arNorm = normalizeMatchText(q.ar);
        const isSectorExact =
          frNorm === sectorFrNorm ||
          (sector.sectorNumber === 16 && frNorm === 'bernoussi') ||
          (sector.sectorNumber === 8 && frNorm === 'center ville');
        const isGeneric = GENERIC_RESIDENCE_WORDS.has(frNorm);

        if (frNorm.length >= 3 && hasWholeOrPrefixMatch(haystack, frNorm)) {
          const baseTier = isSectorExact ? 1000 : isGeneric ? 50 : 500;
          const residencePenalty =
            !isSectorExact && isInsideResidenceName(haystack, frNorm) ? 300 : 0;
          const overrideTieBreak = q.overrideCityId ? 0.5 : 0;
          const score = baseTier - residencePenalty + frNorm.length + overrideTieBreak;

          if (!bestMatch || score > bestMatch.score) {
            bestMatch = {
              sector,
              cityId: q.overrideCityId || sector.ozonCityId,
              quartierLabel: q.fr,
              score,
              confidence: isSectorExact ? 'sector' : 'quartier',
            };
          }
        }

        if (arNorm.length >= 3 && haystack.includes(arNorm)) {
          const isArSectorExact = arNorm === sectorArNorm;
          const baseTier = isArSectorExact ? 1000 : isGeneric ? 50 : 500;
          const overrideTieBreak = q.overrideCityId ? 0.5 : 0;
          const score = baseTier + arNorm.length + overrideTieBreak;

          if (!bestMatch || score > bestMatch.score) {
            bestMatch = {
              sector,
              cityId: q.overrideCityId || sector.ozonCityId,
              quartierLabel: `${q.fr} (${q.ar})`,
              score,
              confidence: isArSectorExact ? 'sector' : 'quartier',
            };
          }
        }
      }
    }

    if (bestMatch) {
      return {
        ozonCityId: bestMatch.cityId,
        sectorNameFr: bestMatch.sector.nameFr,
        sectorNameAr: bestMatch.sector.nameAr,
        sectorNumber: bestMatch.sector.sectorNumber,
        matchedQuartier: bestMatch.quartierLabel,
        deliveredPrice:
          bestMatch.cityId === '478' ? 30 : bestMatch.sector.deliveredPrice,
        refusedPrice:
          bestMatch.cityId === '478' ? 10 : bestMatch.sector.refusedPrice,
        confidence: bestMatch.confidence,
      };
    }
  }

  // Safe default: Casablanca – Centre Ville (2174, 20 DH / 0 DH refusal)
  return {
    ozonCityId: '2174',
    sectorNameFr: 'Centre-Ville',
    sectorNameAr: 'مركز المدينة',
    sectorNumber: 8,
    matchedQuartier: 'Centre-Ville (défaut)',
    deliveredPrice: 20,
    refusedPrice: 0,
    confidence: 'default',
  };
}

function collapseRepeatedChars(s: string): string {
  // Collapses doubled letters/vowels so "merssultan" == "mersultan", "lissasfa" == "lisasfa", "hassani" == "hasani"
  return s.replace(/(.)\1+/g, '$1');
}

function hasWholeOrPrefixMatch(haystack: string, needle: string): boolean {
  const paddedHay = ` ${haystack} `;
  const paddedNeedle = ` ${needle} `;
  if (paddedHay.includes(paddedNeedle)) return true;

  // Compact no-space match (handles "2mars" vs "2 mars", "aindiab" vs "ain diab")
  const compactHay = haystack.replace(/\s+/g, '');
  const compactNeedle = needle.replace(/\s+/g, '');
  if (compactNeedle.length >= 6 && compactHay.includes(compactNeedle)) return true;

  // Collapsed-repeat compact match (handles "mersultan" vs "Mers Sultan", "sidimarouf" vs "Sidi Maarouf")
  const collapsedNeedle = collapseRepeatedChars(compactNeedle);
  if (collapsedNeedle.length >= 6) {
    const collapsedHay = collapseRepeatedChars(compactHay);
    if (collapsedHay.includes(collapsedNeedle)) return true;
  }

  return false;
}
