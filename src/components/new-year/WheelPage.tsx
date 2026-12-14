'use client';

import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Banknote, BellRing, Check, ChevronDown, Copy, History, LockKeyhole, MessageCircle, Percent, Plus, RotateCw, ShoppingBag, Timer, Truck, UserRound } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PromoAuthModal from '@/components/PromoAuthModal';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { WHEEL_PRIZES, prizeLines, prizeSentence, type WheelPrize } from '@/lib/luckyWheelPrizes';
import { formatMAD } from '@/lib/products';
import { WheelDial, restAngle, useCountdown, useWheelSpinner } from './wheelCore';
import { eventDateTokens, withEventDates } from '@/lib/eventDates';
import type { EventTexts } from '@/lib/noelEventTypes';
import './newyear.css';

const CartDrawer = dynamic(() => import('@/components/CartDrawer'), { ssr: false });
const WinterAmbience = dynamic(() => import('./WinterAmbience'), { ssr: false });

const DAY = 86_400_000;
/** Wheel days roll over at midnight, Morocco time (GMT+1). */
const wheelDayOf = (ms: number) => Math.floor((ms + 3_600_000) / DAY);

const COPY = {
  fr: {
    eyebrow: 'Les Fêtes NAY · {Range}',
    title: 'La roue des Fêtes',
    intro: 'Chaque jour, un tour offert à nos clients inscrits. Votre gain devient un code personnel, à utiliser sur votre panier.',
    seeCart: 'Voir mon panier',
    blocked: 'Non cumulable avec votre panier',
    eventRule: 'Non cumulable avec les prix des Fêtes : si votre panier contient un produit en promotion des Fêtes, aucun code promo ni code de la roue ne s’applique.',
    eventRuleShort: 'Votre panier contient un produit au prix des Fêtes : les codes ne s’y cumulent pas. Retirez-le pour utiliser votre code.',
    signInTitle: 'Connectez-vous pour tourner',
    signInText: 'Votre tour du jour et tout votre historique sont liés à votre compte.',
    signIn: 'Se connecter ou créer un compte',
    ready: 'Votre tour du jour est prêt',
    readyText: 'Un tour par jour et par compte. Le résultat s’affiche ici et dans votre historique.',
    spin: 'Tourner la roue',
    spinning: 'Bonne chance…',
    won: 'Félicitations, vous gagnez',
    yours: 'Votre gain du jour',
    code: 'Votre code',
    copy: 'Copier',
    copied: 'Copié',
    apply: 'Appliquer à mon panier',
    applied: 'Appliqué à votre panier',
    used: 'Ce code a déjà servi pour une commande.',
    next: 'Prochain tour dans',
    closed: 'La roue ouvre le {start}.',
    paused: 'La roue des Fêtes est en pause pour le moment. Revenez bientôt.',
    error: 'Un problème est survenu, réessayez.',
    emptyCart: 'Ajoutez un parfum à votre panier, puis appliquez votre code.',
    hello: 'Bonjour',
    historyTitle: 'Mon historique',
    historyText: 'Tous vos tours, vos gains et vos codes, jour après jour.',
    historyLocked: 'Connectez-vous pour retrouver tous vos tours, vos gains et vos codes.',
    statSpins: 'Tours joués',
    statUsed: 'Codes utilisés',
    statActive: 'Codes actifs',
    statSaved: 'Économisé',
    calendar: 'Calendrier des Fêtes',
    today: 'Aujourd’hui',
    missed: 'Manqué',
    soon: 'À venir',
    list: 'Détail des tours',
    empty: 'Aucun tour pour l’instant. Votre premier gain s’affichera ici.',
    active: 'Actif',
    expires: 'expire dans',
    usedOn: 'Utilisé',
    order: 'Commande',
    expired: 'Expiré',
    how: 'Comment ça marche',
    steps: [
      ['Connectez-vous', 'Un compte NAY suffit, sa création prend 30 secondes.'],
      ['Tournez une fois par jour', 'Un nouveau tour chaque jour à minuit, {range}.'],
      ['Utilisez votre code', 'Valable {hours} h, appliqué en un clic à votre panier.'],
    ],
    fine: '1 tour par jour et par compte. Conditions d’utilisation indiquées à l’application du code dans votre panier. Code personnel, valable {hours} h, une seule fois, jusqu’au {endUse}. Non cumulable avec les autres offres.',
    condTitle: 'Les conditions de chaque gain',
    condText: 'Chaque gain s’utilise à partir d’un montant d’achat, hors livraison. Plus votre panier grandit, plus vous débloquez de gains.',
    seeConditions: 'Voir les conditions de chaque gain',
    ladderTitle: 'Les paliers de gains',
    usable: (n: number, total: number) => `${n} gains sur ${total} utilisables avec votre panier`,
    ladderEmpty: 'Votre panier est vide : ajoutez vos parfums pour débloquer les premiers gains.',
    ladderNext: (n: number, gains: string) => `Prochain palier : encore ${n} MAD pour débloquer ${gains}.`,
    ladderAll: 'Tous les gains sont utilisables avec votre panier.',
    stepOk: 'Débloqué',
    filters: { all: 'Tous', percentage: 'En %', fixed: 'En MAD', free_shipping: 'Livraison' },
    kinds: { percentage: 'Remise en pourcentage', fixed: 'Remise en dirhams', free_shipping: 'Livraison gratuite' },
    unlocked: 'Utilisable',
    missing: (n: number) => `Encore ${n} MAD`,
    youSave: (n: number) => `Vous économisez ${n} MAD`,
    shipFree: 'Frais de livraison offerts',
    shipAlready: (n: number) => `Déjà offerte dès ${n} MAD`,
    cartNow: 'Votre panier',
    addMore: (n: number) => `Ajoutez encore ${n} MAD d’articles pour utiliser ce code.`,
    complete: 'Compléter mon panier',
    cartOk: 'Votre panier remplit la condition.',
    mad: 'MAD',
    toWin: 'À gagner',
    closedTitle: 'La roue ouvre le {start}',
    closedText: 'Votre premier tour vous attend dès le premier jour des Fêtes. En attendant, préparez votre panier.',
    shopNow: 'Faire mes achats',
    of: 'sur',
    ticketKinds: { percentage: 'Remise en %', fixed: 'Remise en MAD', free_shipping: 'Livraison' },
    played: 'Joué',
    yourSpins: 'Vos tours des Fêtes',
    trackBefore: (n: number) => `${n} tours à jouer, {range}`,
    trackDay: (d: number, n: number) => `Jour ${d} sur ${n}`,
    trackLeft: (n: number) => (n > 1 ? `${n} tours restants` : n === 1 ? 'Dernier tour' : 'Tour du jour joué'),
    trackOver: 'La roue des Fêtes est terminée. Merci d’avoir joué !',
    remind: 'Me le rappeler chaque jour',
    remindDone: 'Rappel ajouté à votre agenda',
    remindTitle: 'Mon tour de roue des Fêtes NAY',
    remindText: 'Votre tour du jour vous attend :',
    share: 'Partager sur WhatsApp',
    shareText: (top: string) => `Les Fêtes NAY : un tour de roue offert chaque jour, jusqu’à ${top} sur les parfums. Tentez votre chance :`,
    prizesTitle: 'Ce que la roue peut vous offrir',
    prizesText: 'Onze gains sur la roue et un tour offert chaque jour, {range}. Autant de chances de gagner.',
    whyTitle: 'Votre compte, votre carnet de gains',
    why: [
      ['{days} tours offerts', 'Un tour chaque jour de l’événement, sans achat.'],
      ['Vos codes gardés', 'Chaque gain s’enregistre dans votre historique, prêt à appliquer.'],
      ['Prêt en 30 secondes', 'Créez votre compte et tournez la roue tout de suite.'],
    ],
    picksTitle: 'Où utiliser votre code',
    picksText: 'Nos parfums les plus demandés, prêts à recevoir votre gain.',
    add: 'Ajouter',
    added: 'Ajouté',
    seeShop: 'Toute la boutique',
    faqTitle: 'Questions fréquentes',
    faq: [
      ['La roue est-elle vraiment gratuite ?', 'Oui. Un tour par jour et par compte, sans achat. Il suffit d’être connecté.'],
      ['Comment utiliser mon gain ?', 'Votre gain devient un code personnel. Appuyez sur « Appliquer à mon panier » ou saisissez le code dans votre panier.'],
      ['Combien de temps mon code est-il valable ?', 'Chaque code est valable {hours} heures et sert une seule fois, jusqu’au {endUse}.'],
      ['Mon code a-t-il des conditions ?', 'Elles s’affichent au moment où vous appliquez le code dans votre panier.'],
      ['Quand est-ce que je paie ?', 'À la livraison, en espèces. Vous ouvrez et vérifiez votre flacon devant le livreur avant de régler.'],
      ['Et si je manque un jour ?', 'Le tour de ce jour est perdu, mais un nouveau vous attend le lendemain. Ajoutez le rappel à votre agenda pour ne rien manquer.'],
    ],
    h: 'h',
  },
  en: {
    eyebrow: 'NAY Holidays · {Range}',
    title: 'The holiday wheel',
    intro: 'One free spin every day for our registered customers. Your prize becomes a personal code for your bag.',
    seeCart: 'See my bag',
    blocked: 'Not combinable with your bag',
    eventRule: 'Not combinable with holiday prices: if your bag contains a product on holiday promotion, no promo code or wheel code applies.',
    eventRuleShort: 'Your bag contains a product at its holiday price: codes do not combine with it. Remove it to use your code.',
    signInTitle: 'Sign in to spin',
    signInText: 'Your daily spin and your whole history are tied to your account.',
    signIn: 'Sign in or create an account',
    ready: 'Your daily spin is ready',
    readyText: 'One spin per day per account. The result shows here and in your history.',
    spin: 'Spin the wheel',
    spinning: 'Good luck…',
    won: 'Congratulations, you win',
    yours: 'Today’s prize',
    code: 'Your code',
    copy: 'Copy',
    copied: 'Copied',
    apply: 'Apply to my bag',
    applied: 'Applied to your bag',
    used: 'This code has already been used for an order.',
    next: 'Next spin in',
    closed: 'The wheel opens on {start}.',
    paused: 'The holiday wheel is paused for now. Come back soon.',
    error: 'Something went wrong, please try again.',
    emptyCart: 'Add a fragrance to your bag, then apply your code.',
    hello: 'Hello',
    historyTitle: 'My history',
    historyText: 'All your spins, prizes and codes, day by day.',
    historyLocked: 'Sign in to see all your spins, prizes and codes.',
    statSpins: 'Spins played',
    statUsed: 'Codes used',
    statActive: 'Active codes',
    statSaved: 'Saved',
    calendar: 'Holiday calendar',
    today: 'Today',
    missed: 'Missed',
    soon: 'Coming',
    list: 'All spins',
    empty: 'No spins yet. Your first prize will show here.',
    active: 'Active',
    expires: 'expires in',
    usedOn: 'Used',
    order: 'Order',
    expired: 'Expired',
    how: 'How it works',
    steps: [
      ['Sign in', 'A NAY account is all you need, it takes 30 seconds.'],
      ['Spin once a day', 'A new spin every day at midnight, {range}.'],
      ['Use your code', 'Valid {hours} h, applied to your bag in one click.'],
    ],
    fine: 'One spin per day per account. Conditions of use are shown when you apply the code in your bag. Personal code, valid {hours} h, once, until {endUse}. Cannot be combined with other offers.',
    condTitle: 'The conditions of every prize',
    condText: 'Each prize can be used from a minimum order amount, shipping excluded. The bigger your bag, the more prizes you unlock.',
    seeConditions: 'See the conditions of every prize',
    ladderTitle: 'The prize levels',
    usable: (n: number, total: number) => `${n} of ${total} prizes usable with your bag`,
    ladderEmpty: 'Your bag is empty: add your fragrances to unlock the first prizes.',
    ladderNext: (n: number, gains: string) => `Next level: ${n} MAD more to unlock ${gains}.`,
    ladderAll: 'Every prize can be used with your bag.',
    stepOk: 'Unlocked',
    filters: { all: 'All', percentage: 'In %', fixed: 'In MAD', free_shipping: 'Shipping' },
    kinds: { percentage: 'Percentage off', fixed: 'Dirhams off', free_shipping: 'Free shipping' },
    unlocked: 'Usable',
    missing: (n: number) => `${n} MAD to go`,
    youSave: (n: number) => `You save ${n} MAD`,
    shipFree: 'Shipping fee waived',
    shipAlready: (n: number) => `Already free from ${n} MAD`,
    cartNow: 'Your bag',
    addMore: (n: number) => `Add ${n} MAD more of items to use this code.`,
    complete: 'Complete my bag',
    cartOk: 'Your bag meets the condition.',
    mad: 'MAD',
    toWin: 'To win',
    closedTitle: 'The wheel opens on {start}',
    closedText: 'Your first spin waits for you on the first day of the holidays. Meanwhile, get your bag ready.',
    shopNow: 'Start shopping',
    of: 'of',
    ticketKinds: { percentage: 'Percent off', fixed: 'MAD off', free_shipping: 'Shipping' },
    played: 'Played',
    yourSpins: 'Your holiday spins',
    trackBefore: (n: number) => `${n} spins to play, {range}`,
    trackDay: (d: number, n: number) => `Day ${d} of ${n}`,
    trackLeft: (n: number) => (n > 1 ? `${n} spins left` : n === 1 ? 'Last spin' : 'Today’s spin played'),
    trackOver: 'The holiday wheel is over. Thank you for playing!',
    remind: 'Remind me every day',
    remindDone: 'Reminder added to your calendar',
    remindTitle: 'My NAY holiday wheel spin',
    remindText: 'Your daily spin is waiting:',
    share: 'Share on WhatsApp',
    shareText: (top: string) => `NAY Holidays: a free spin every day, up to ${top} on fragrances. Try your luck:`,
    prizesTitle: 'What the wheel can give you',
    prizesText: 'Eleven prizes on the wheel and a free spin every day, {range}. Plenty of chances to win.',
    whyTitle: 'Your account, your prize book',
    why: [
      ['{days} free spins', 'One spin every day of the event, no purchase needed.'],
      ['Your codes, kept', 'Every prize is saved in your history, ready to apply.'],
      ['Ready in 30 seconds', 'Create your account and spin the wheel straight away.'],
    ],
    picksTitle: 'Where to use your code',
    picksText: 'Our most wanted fragrances, ready for your prize.',
    add: 'Add',
    added: 'Added',
    seeShop: 'The whole shop',
    faqTitle: 'Questions',
    faq: [
      ['Is the wheel really free?', 'Yes. One spin per day per account, no purchase. You only need to be signed in.'],
      ['How do I use my prize?', 'Your prize becomes a personal code. Tap “Apply to my bag” or type the code in your bag.'],
      ['How long is my code valid?', 'Each code is valid for {hours} hours and works once, until {endUse}.'],
      ['Does my code have conditions?', 'They are shown when you apply the code in your bag.'],
      ['When do I pay?', 'On delivery, in cash. You open and check your bottle in front of the courier before paying.'],
      ['What if I miss a day?', 'That day’s spin is lost, but a new one waits for you the next day. Add the reminder to your calendar so you miss nothing.'],
    ],
    h: 'h',
  },
  ar: {
    eyebrow: 'أعياد ناي · {Range}',
    title: 'عجلة الأعياد',
    intro: 'كل يوم، دورة مجانية لعملائنا المسجلين. يتحول ربحك إلى رمز شخصي تستعمله على سلتك.',
    seeCart: 'عرض سلتي',
    blocked: 'لا يُجمع مع سلتك',
    eventRule: 'لا يُجمع مع أسعار الأعياد: إذا كانت سلتك تحتوي على منتج بتخفيض الأعياد، لا يُطبَّق أي رمز تخفيض ولا رمز العجلة.',
    eventRuleShort: 'سلتك تحتوي على منتج بسعر الأعياد: الرموز لا تُجمع معه. احذفه لاستعمال رمزك.',
    signInTitle: 'سجّل الدخول لتدير العجلة',
    signInText: 'دورتك اليومية وسجلك الكامل مرتبطان بحسابك.',
    signIn: 'تسجيل الدخول أو إنشاء حساب',
    ready: 'دورتك اليومية جاهزة',
    readyText: 'دورة واحدة يومياً لكل حساب. تظهر النتيجة هنا وفي سجلك.',
    spin: 'أدر العجلة',
    spinning: 'حظاً سعيداً…',
    won: 'مبروك، لقد ربحت',
    yours: 'ربحك اليوم',
    code: 'الرمز الخاص بك',
    copy: 'نسخ',
    copied: 'تم النسخ',
    apply: 'طبّق على سلتي',
    applied: 'تم التطبيق على سلتك',
    used: 'تم استعمال هذا الرمز من قبل في طلب.',
    next: 'الدورة القادمة بعد',
    closed: 'تفتح العجلة يوم {start}.',
    paused: 'عجلة الأعياد متوقفة مؤقتاً. عودوا قريباً.',
    error: 'حدث خطأ، حاول مرة أخرى.',
    emptyCart: 'أضف عطراً إلى سلتك ثم طبّق الرمز.',
    hello: 'مرحباً',
    historyTitle: 'سجلي',
    historyText: 'كل دوراتك وأرباحك ورموزك، يوماً بيوم.',
    historyLocked: 'سجّل الدخول لترى كل دوراتك وأرباحك ورموزك.',
    statSpins: 'الدورات',
    statUsed: 'رموز مستعملة',
    statActive: 'رموز صالحة',
    statSaved: 'وفّرت',
    calendar: 'تقويم الأعياد',
    today: 'اليوم',
    missed: 'فاتتك',
    soon: 'قريباً',
    list: 'تفاصيل الدورات',
    empty: 'لا توجد دورات بعد. سيظهر ربحك الأول هنا.',
    active: 'صالح',
    expires: 'ينتهي بعد',
    usedOn: 'مستعمل',
    order: 'الطلب',
    expired: 'منتهي',
    how: 'كيف تعمل',
    steps: [
      ['سجّل الدخول', 'يكفي حساب ناي، وإنشاؤه يستغرق 30 ثانية.'],
      ['أدر العجلة مرة يومياً', 'دورة جديدة كل يوم عند منتصف الليل، {range}.'],
      ['استعمل رمزك', 'صالح {hours} ساعة، يُطبَّق على سلتك بنقرة.'],
    ],
    fine: 'دورة واحدة يومياً لكل حساب. تظهر شروط الاستعمال عند تطبيق الرمز في سلتك. رمز شخصي صالح {hours} ساعة ومرة واحدة حتى {endUse}. لا يُجمع مع العروض الأخرى.',
    condTitle: 'شروط كل ربح',
    condText: 'يُستعمل كل ربح ابتداءً من مبلغ شراء معيّن، بدون احتساب التوصيل. كلما كبرت سلتك، فتحت أرباحاً أكثر.',
    seeConditions: 'شروط كل ربح',
    ladderTitle: 'مستويات الأرباح',
    usable: (n: number, total: number) => `${n} من ${total} أرباح صالحة مع سلتك`,
    ladderEmpty: 'سلتك فارغة: أضف عطورك لفتح الأرباح الأولى.',
    ladderNext: (n: number, gains: string) => `المستوى القادم: ${n} درهم إضافية لفتح ${gains}.`,
    ladderAll: 'كل الأرباح صالحة مع سلتك.',
    stepOk: 'مفتوح',
    filters: { all: 'الكل', percentage: 'بالنسبة', fixed: 'بالدرهم', free_shipping: 'التوصيل' },
    kinds: { percentage: 'تخفيض بالنسبة المئوية', fixed: 'تخفيض بالدرهم', free_shipping: 'توصيل مجاني' },
    unlocked: 'صالح',
    missing: (n: number) => `ينقص ${n} درهم`,
    youSave: (n: number) => `توفّر ${n} درهم`,
    shipFree: 'التوصيل مجاني',
    shipAlready: (n: number) => `مجاني أصلاً ابتداءً من ${n} درهم`,
    cartNow: 'سلتك',
    addMore: (n: number) => `أضف ${n} درهم من المشتريات لاستعمال هذا الرمز.`,
    complete: 'أكمل سلتي',
    cartOk: 'سلتك تستوفي الشرط.',
    mad: 'درهم',
    toWin: 'للربح',
    closedTitle: 'تفتح العجلة يوم {start}',
    closedText: 'دورتك الأولى في انتظارك من أول يوم في الأعياد. في انتظار ذلك، جهّز سلتك.',
    shopNow: 'ابدأ التسوق',
    of: 'من',
    ticketKinds: { percentage: 'تخفيض %', fixed: 'تخفيض بالدرهم', free_shipping: 'التوصيل' },
    played: 'لُعبت',
    yourSpins: 'دوراتك في الأعياد',
    trackBefore: (n: number) => `${n} دورة للعب، {range}`,
    trackDay: (d: number, n: number) => `اليوم ${d} من ${n}`,
    trackLeft: (n: number) => (n > 1 ? `${n} دورات متبقية` : n === 1 ? 'آخر دورة' : 'لعبت دورة اليوم'),
    trackOver: 'انتهت عجلة الأعياد. شكراً على مشاركتك!',
    remind: 'ذكّرني كل يوم',
    remindDone: 'أُضيف التذكير إلى مفكرتك',
    remindTitle: 'دورتي في عجلة أعياد ناي',
    remindText: 'دورتك اليومية في انتظارك:',
    share: 'شارك عبر واتساب',
    shareText: (top: string) => `أعياد ناي: دورة مجانية كل يوم، حتى ${top} على العطور. جرّب حظك:`,
    prizesTitle: 'ما يمكن أن تمنحه لك العجلة',
    prizesText: 'إحدى عشرة جائزة على العجلة ودورة مجانية كل يوم، {range}. فرص كثيرة للربح.',
    whyTitle: 'حسابك، دفتر أرباحك',
    why: [
      ['{days} دورة مجانية', 'دورة كل يوم من أيام الحدث، بدون شراء.'],
      ['رموزك محفوظة', 'كل ربح يُسجَّل في سجلك، جاهز للتطبيق.'],
      ['جاهز في 30 ثانية', 'أنشئ حسابك وأدر العجلة فوراً.'],
    ],
    picksTitle: 'أين تستعمل رمزك',
    picksText: 'عطورنا الأكثر طلباً، جاهزة لاستقبال ربحك.',
    add: 'أضف',
    added: 'أُضيف',
    seeShop: 'كل المتجر',
    faqTitle: 'أسئلة شائعة',
    faq: [
      ['هل العجلة مجانية فعلاً؟', 'نعم. دورة واحدة يومياً لكل حساب، بدون شراء. يكفي أن تكون مسجّلاً.'],
      ['كيف أستعمل ربحي؟', 'يتحول ربحك إلى رمز شخصي. اضغط على «طبّق على سلتي» أو اكتب الرمز في سلتك.'],
      ['كم مدة صلاحية رمزي؟', 'كل رمز صالح {hours} ساعة ويُستعمل مرة واحدة، حتى {endUse}.'],
      ['هل لرمزي شروط؟', 'تظهر عند تطبيق الرمز في سلتك.'],
      ['متى أدفع؟', 'عند التوصيل، نقداً. تفتح قنينتك وتتحقق منها أمام الموزع قبل الدفع.'],
      ['وإذا فاتني يوم؟', 'تضيع دورة ذلك اليوم، لكن دورة جديدة تنتظرك في اليوم التالي. أضف التذكير إلى مفكرتك حتى لا يفوتك شيء.'],
    ],
    h: 'س',
  },
};

type Item = {
  day: number;
  date: string;
  index: number;
  code: string;
  status: 'active' | 'used' | 'expired';
  expiresAt: string;
  order: { number: string; date: string; total: number; discount: number | null } | null;
};

type Data = {
  loggedIn: boolean;
  window: { open: boolean; startDate: string; endDate: string };
  today?: { spun: boolean; index?: number; code?: string; used?: boolean; nextAt: string };
  history?: Item[];
  stats?: { spins: number; used: number; active: number; saved: number };
};

const STEP_ICONS = [UserRound, RotateCw, ShoppingBag];
const WHY_ICONS = [RotateCw, History, Timer];

/** A perfume a wheel code works on (read on the server). */
export type WheelPick = {
  id: number;
  slug: string;
  sku: string | null;
  name: string;
  brand: string;
  price: number;
  image: string;
  size?: string;
  tester?: boolean;
};

/** One line of a prize: an amount like "−200" stays left to right inside Arabic text. */
const Amount = ({ line }: { line: string }) =>
  /^[−-]/.test(line) ? (
    <span dir="ltr" className="inline-block">
      {line}
    </span>
  ) : (
    <>{line}</>
  );

const KIND_ICONS = { percentage: Percent, fixed: Banknote, free_shipping: Truck } as const;

/** A small copy of the wheel with one slice lit: where the prize sits on it. */
const MiniDial = ({ index, total }: { index: number; total: number }) => {
  const seg = 360 / total;
  const a = (index * seg).toFixed(2);
  const b = ((index + 1) * seg).toFixed(2);
  return (
    <span
      className="wheel-ticket-dial"
      aria-hidden="true"
      style={{ background: `conic-gradient(var(--dial-off) 0deg ${a}deg, var(--dial-on) ${a}deg ${b}deg, var(--dial-off) ${b}deg 360deg)` }}
    />
  );
};

/** "20261220" for an event day number. */
const icsDate = (day: number) => new Date(day * DAY).toISOString().slice(0, 10).replace(/-/g, '');

type Props = {
  locale: string;
  startDate: string;
  endDate: string;
  /** Minimum of each prize as set in the admin (built-in values otherwise). */
  minOrders?: Record<string, number>;
  /** Rules of the codes set in the admin: validity, and whether codes still work after the closing. */
  codeRules?: { validDays: number; afterClose: boolean };
  /** The wheel switched on in the admin. */
  wheelEnabled?: boolean;
  /** Texts rewritten in the admin. */
  texts?: EventTexts;
  /** Popular perfumes the codes work on. */
  picks?: WheelPick[];
};

export default function WheelPage({ locale, startDate, endDate, minOrders, codeRules, wheelEnabled = true, texts, picks = [] }: Props) {
  const lang = locale === 'ar' ? 'ar' : locale === 'en' ? 'en' : 'fr';
  const t = useMemo(() => {
    const own = texts?.[lang] ?? {};
    const base = { ...COPY[lang], ...(own.wheelTitle ? { title: own.wheelTitle } : {}), ...(own.wheelIntro ? { intro: own.wheelIntro } : {}) };
    const dates = eventDateTokens(startDate, endDate, lang);
    const validDays = codeRules?.validDays ?? 2;
    // last day a code can be used: the closing, or later when codes still work after it
    const useUntil = codeRules?.afterClose ? new Date(Date.parse(endDate) + (validDays - 1) * 86_400_000).toISOString() : endDate;
    const tokens = { ...dates, hours: String(validDays * 24), endUse: eventDateTokens(startDate, useUntil, lang).end ?? dates.end ?? '' };
    return withEventDates(base, tokens);
  }, [lang, texts, startDate, endDate, codeRules]);
  const prizes = useMemo(
    () => WHEEL_PRIZES.map((p) => (typeof minOrders?.[p.id] === 'number' ? { ...p, minOrder: minOrders[p.id] } : p)),
    [minOrders]
  );
  const intl = locale === 'ar' ? 'ar-MA' : locale === 'en' ? 'en-GB' : 'fr-FR';
  const { cart, getSubtotal, applyPromo, appliedPromo, cartHasEventPromo, addToCart } = useCart();
  const { customer } = useAuth();
  const { faceRef, pointerRef, burstRef, setAngle, spinTo, burst } = useWheelSpinner();

  const [data, setData] = useState<Data | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [justWon, setJustWon] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const [reminded, setReminded] = useState(false);
  const [addedId, setAddedId] = useState<number | null>(null);
  const [pageUrl, setPageUrl] = useState('');
  useEffect(() => {
    setPageUrl(`${window.location.origin}/${locale}/roue-des-fetes`);
  }, [locale]);
  // the clock, read after mount and once a minute (calendar states, hours left on codes)
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/wheel/history', { cache: 'no-store' });
      if (r.ok) setData(await r.json());
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load, customer?.id]);

  const today = data?.today;
  const spunToday = Boolean(today?.spun && typeof today.index === 'number');

  // the pointer rests on today's prize once spun, on the first slice before
  useEffect(() => {
    if (spinning) return;
    setAngle(restAngle(spunToday ? (today?.index as number) : 0));
  }, [spunToday, today?.index, spinning, setAngle]);

  const countdown = useCountdown(spunToday ? today?.nextAt ?? null : null);

  const spin = async () => {
    if (spinning || spunToday) return;
    setMsg('');
    setSpinning(true);
    try {
      const res = await fetch('/api/wheel', { method: 'POST' });
      const d = await res.json().catch(() => null);
      if (res.status === 401) {
        setAuthOpen(true);
        return;
      }
      if (!res.ok || typeof d?.index !== 'number') {
        setMsg(d?.error === 'closed' ? (wheelEnabled ? t.closed : t.paused) : t.error);
        return;
      }
      await spinTo(d.index);
      burst();
      setJustWon(true);
      await load();
    } catch {
      setMsg(t.error);
    } finally {
      setSpinning(false);
    }
  };

  const apply = async (code: string) => {
    setMsg('');
    if (cartHasEventPromo) {
      setMsg(t.eventRuleShort);
      return;
    }
    if (cart.length === 0) {
      setMsg(t.emptyCart);
      return;
    }
    try {
      const res = await fetch('/api/checkout/validate-promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, items: cart, subtotal: getSubtotal() }),
      });
      const d = await res.json();
      if (!res.ok || !d.success) {
        setMsg(d?.error || t.error);
        return;
      }
      applyPromo({
        code: d.code,
        type: d.type,
        value: d.value,
        applicableScope: d.applicableScope,
        categories: d.categories,
        productIds: d.productIds,
        minOrderAmount: d.minOrderAmount,
        minQuantity: d.minQuantity,
        description: d.description,
        maxDiscount: d.maxDiscount ?? null,
        keepsFreeShipping: Boolean(d.keepsFreeShipping),
      });
    } catch {
      setMsg(t.error);
    }
  };

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {}
  };

  const isApplied = (code?: string) => Boolean(code && appliedPromo?.code?.toUpperCase() === code);
  const dayLabel = (day: number, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(intl, { timeZone: 'UTC', ...opts }).format(new Date(day * DAY));
  const hoursLeft = (iso: string) => (now ? Math.max(1, Math.ceil((Date.parse(iso) - now) / 3_600_000)) : 48);

  // every day of the event, each with its spin (if any)
  const calendar = useMemo(() => {
    const s = data?.window.startDate || startDate;
    const e = data?.window.endDate || endDate;
    const first = Math.floor(Date.parse(s) / DAY);
    const last = Math.floor(Date.parse(e) / DAY);
    if (!Number.isFinite(first) || !Number.isFinite(last) || last < first || last - first > 40) return [];
    const byDay = new Map((data?.history ?? []).map((h) => [h.day, h]));
    const todayDay = wheelDayOf(now);
    return Array.from({ length: last - first + 1 }, (_, k) => {
      const day = first + k;
      const item = byDay.get(day) ?? null;
      const state = !now ? 'soon' : item ? 'spun' : day === todayDay ? 'today' : day < todayDay ? 'missed' : 'soon';
      return { day, item, state };
    });
  }, [data, startDate, endDate, now]);

  const todayPrize = spunToday ? prizes[today?.index as number] : null;

  // the biggest prizes, shown first
  const ranked = useMemo(() => {
    const score = (p: WheelPrize) => (p.kind === 'percentage' ? 1000 + p.value : p.kind === 'fixed' ? p.value : 500);
    return [...prizes].sort((a, b) => score(b) - score(a));
  }, [prizes]);
  const topPrizes = useMemo(() => {
    const pct = ranked.find((p) => p.kind === 'percentage');
    const mad = ranked.find((p) => p.kind === 'fixed');
    const ship = ranked.find((p) => p.kind === 'free_shipping');
    return [pct, mad, ship].filter(Boolean) as WheelPrize[];
  }, [ranked]);
  // the board: the three headline prizes first, then the others, biggest first
  const board = useMemo(() => [...topPrizes, ...ranked.filter((p) => !topPrizes.includes(p))], [ranked, topPrizes]);
  const topLabel = topPrizes[0] ? prizeLines(topPrizes[0], locale).join(' ') : '';

  // where the event stands today: before, day x of n, or over
  const track = useMemo(() => {
    if (!calendar.length || !now) return null;
    const first = calendar[0].day;
    const total = calendar.length;
    const todayDay = wheelDayOf(now);
    const idx = todayDay - first;
    if (idx < 0) return { phase: 'before' as const, total, idx: -1, left: total };
    if (idx >= total) return { phase: 'over' as const, total, idx: total, left: 0 };
    return { phase: 'live' as const, total, idx, left: total - idx - (spunToday ? 1 : 0) };
  }, [calendar, now, spunToday]);

  // a daily calendar reminder, made in the browser (an .ics file)
  const addReminder = () => {
    if (!calendar.length) return;
    const first = Math.max(calendar[0].day, now ? wheelDayOf(now) : 0);
    const last = calendar[calendar.length - 1].day;
    const count = Math.max(1, last - first + 1);
    const url = pageUrl || '';
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const esc = (v: string) => v.replace(/[\\,;]/g, (m) => '\\' + m);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//NAY Parfums//Roue des Fetes//FR',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:roue-des-fetes-${icsDate(first)}@nay-parfums`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${icsDate(first)}T100000`,
      `DTEND:${icsDate(first)}T101500`,
      `RRULE:FREQ=DAILY;COUNT=${count}`,
      `SUMMARY:${esc(t.remindTitle)}`,
      `DESCRIPTION:${esc(`${t.remindText} ${url}`)}`,
      `URL:${url}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(t.remindTitle)}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'roue-des-fetes-nay.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setReminded(true);
  };

  const shareHref = `https://wa.me/?text=${encodeURIComponent(`${t.shareText(topLabel)} ${pageUrl}`.trim())}`;

  const addPick = (p: WheelPick) => {
    addToCart({ id: p.id, sku: p.sku, slug: p.slug, name: p.name, price: p.price, image: p.image, images: p.image ? [p.image] : [] }, 1, p.size);
    setAddedId(p.id);
    window.setTimeout(() => setAddedId((v) => (v === p.id ? null : v)), 2000);
  };
  const history = data?.history ?? [];
  const firstName = customer?.name?.split(' ')[0];

  return (
    <div className="bg-[#faf7f4]">
      <Header />

      {/* ===================== THE STAGE ===================== */}
      <section data-ny-own className="noel-wheel-stage relative overflow-hidden text-white">
        <WinterAmbience mode="contained" tone="dark" density={0.5} layer="back" />
        <div className="noel-wheel-light absolute inset-0 pointer-events-none" aria-hidden="true" />
        <div className="relative z-[2] max-w-[1240px] mx-auto px-5 sm:px-8 pt-[112px] sm:pt-[128px] lg:pt-[150px] pb-16 lg:pb-24 grid lg:grid-cols-[1.05fr_1fr] gap-y-10 lg:gap-x-16 lg:gap-y-0">
          <div className="order-2 lg:order-none lg:col-start-1 lg:row-start-1 lg:row-span-2 flex items-center justify-center">
            <WheelDial faceRef={faceRef} pointerRef={pointerRef} burstRef={burstRef} locale={locale} winner={spunToday && !spinning ? (today?.index as number) : null} className="w-[min(84vw,420px)] lg:w-[min(42vw,540px)]" />
          </div>

          <div className="order-1 lg:order-none lg:col-start-2 lg:row-start-1 lg:self-end">
            <p className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.26em] text-white/70">{t.eyebrow}</p>
            <h1 className="mt-3 text-[44px] sm:text-[62px] lg:text-[72px] font-extrabold uppercase leading-[0.92] tracking-[-0.035em]">{t.title}</h1>
            <p className="mt-5 max-w-[480px] text-[15px] sm:text-[16px] leading-relaxed text-white/80">{t.intro}</p>

            {/* the biggest prizes, as small coupons */}
            {topPrizes.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-white/60 me-1">{t.toWin}</span>
                {topPrizes.map((p) => (
                  <span key={p.id} className="wheel-jackpot">
                    <span>
                      {prizeLines(p, locale).map((line, i) => (
                        <Fragment key={line}>
                          {i > 0 && ' '}
                          <Amount line={line} />
                        </Fragment>
                      ))}
                    </span>
                  </span>
                ))}
              </div>
            )}

            {/* the action card */}
            <div className="wheel-card mt-8 rounded-[22px] bg-white text-[#111827] p-6 sm:p-7" aria-live="polite">
              {!data ? (
                <div className="h-[132px] animate-pulse rounded-[14px] bg-slate-100" />
              ) : !data.loggedIn ? (
                <>
                  <p className="text-[19px] font-extrabold tracking-[-0.01em]">{t.signInTitle}</p>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">{t.signInText}</p>
                  {track?.phase === 'before' && <p className="mt-2 text-[12.5px] font-bold text-[#a50f2b]">{t.closedTitle}</p>}
                  <button type="button" onClick={() => setAuthOpen(true)} className="noel-wheel-cta mt-5 w-full h-[56px] rounded-full text-white text-[12px] font-extrabold uppercase tracking-[0.16em] cursor-pointer">
                    {t.signIn}
                  </button>
                </>
              ) : spunToday && todayPrize && !spinning ? (
                <div className={justWon ? 'noel-wheel-result' : ''}>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-slate-500">{justWon ? t.won : t.yours}</p>
                  <p className="mt-1.5 text-[24px] sm:text-[26px] font-extrabold leading-[1.15] tracking-[-0.02em]">{prizeSentence(todayPrize, locale)}</p>
                  <div className="noel-wheel-code mt-4 flex items-stretch rounded-[14px] overflow-hidden">
                    <div className="flex-1 min-w-0 px-4 py-3 text-start">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#a50f2b]/70">{t.code}</p>
                      <p className="mt-0.5 font-mono text-[16px] font-bold tracking-[0.08em] text-[#a50f2b] truncate" dir="ltr">
                        {today?.code}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => today?.code && copy(today.code)}
                      className="shrink-0 px-4 border-s border-[#a50f2b]/20 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#a50f2b] hover:bg-[#a50f2b]/[0.06] cursor-pointer"
                    >
                      {copied === today?.code ? <Check size={15} /> : <Copy size={15} />}
                      {copied === today?.code ? t.copied : t.copy}
                    </button>
                  </div>
                  {today?.used ? (
                    <p className="mt-4 text-[13px] text-slate-600">{t.used}</p>
                  ) : (
                    <>
                    <button
                      type="button"
                      onClick={() => today?.code && apply(today.code)}
                      disabled={isApplied(today?.code)}
                      className={`mt-4 w-full h-[54px] rounded-full text-[12px] font-extrabold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 ${
                        isApplied(today?.code) ? 'bg-emerald-600 text-white cursor-default' : 'noel-wheel-cta text-white cursor-pointer'
                      }`}
                    >
                      {isApplied(today?.code) && <Check size={16} />}
                      {isApplied(today?.code) ? t.applied : t.apply}
                    </button>
                    </>
                  )}
                  {countdown && (
                    <p className="mt-4 flex items-center justify-between gap-3 rounded-[12px] bg-slate-50 px-4 py-3 text-[12px] font-semibold text-slate-600">
                      {t.next}
                      <span className="font-extrabold text-[#111827] tabular-nums text-[15px]" dir="ltr">
                        {countdown}
                      </span>
                    </p>
                  )}
                </div>
              ) : !data.window.open ? (
                <>
                  {firstName && <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#a50f2b]">{`${t.hello} ${firstName}`}</p>}
                  <p className={`${firstName ? 'mt-1.5 ' : ''}text-[19px] font-extrabold tracking-[-0.01em]`}>{wheelEnabled ? t.closedTitle : t.paused}</p>
                  {wheelEnabled && <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">{t.closedText}</p>}
                  <Link
                    href={`/${locale}/shop`}
                    className="noel-wheel-cta mt-5 w-full h-[56px] rounded-full text-white text-[12px] font-extrabold uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2"
                  >
                    <ShoppingBag size={16} />
                    {t.shopNow}
                  </Link>
                </>
              ) : (
                <>
                  {firstName && <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-[#a50f2b]">{`${t.hello} ${firstName}`}</p>}
                  <p className={`${firstName ? 'mt-1.5 ' : ''}text-[19px] font-extrabold tracking-[-0.01em]`}>{t.ready}</p>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500">{t.readyText}</p>
                  <button
                    type="button"
                    onClick={spin}
                    disabled={spinning}
                    data-ny-snowbtn
                    className="noel-wheel-cta mt-5 w-full h-[58px] rounded-full text-white text-[12.5px] font-extrabold uppercase tracking-[0.18em] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {spinning ? t.spinning : t.spin}
                  </button>
                </>
              )}
              {msg && <p className="mt-4 text-center text-[13px] font-medium text-[#a50f2b]">{msg}</p>}
            </div>
          </div>

          <div className="order-3 lg:order-none lg:col-start-2 lg:row-start-2 lg:self-start">
            {/* where the event stands */}
            {track && (
              <div className="wheel-track lg:mt-4 rounded-[18px] px-5 py-4">
                <div className="flex items-center justify-between gap-3 text-[12px] font-bold">
                  <span className="uppercase tracking-[0.16em] text-white/90">
                    {track.phase === 'live' ? t.trackDay(track.idx + 1, track.total) : track.phase === 'before' ? t.trackBefore(track.total) : t.trackOver}
                  </span>
                  {track.phase === 'live' && <span className="text-white/70 whitespace-nowrap">{t.trackLeft(track.left)}</span>}
                </div>
                <div className="mt-3 flex gap-1" aria-hidden="true">
                  {Array.from({ length: track.total }, (_, k) => (
                    <span
                      key={k}
                      className={`wheel-track-seg ${k < track.idx ? 'is-past' : k === track.idx ? (spunToday ? 'is-past' : 'is-today') : ''}`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* come back every day, bring someone */}
            <div className="mt-4 grid grid-cols-1 min-[440px]:grid-cols-2 gap-2.5">
              <button type="button" onClick={addReminder} className="wheel-ghost h-[48px] rounded-full px-4 inline-flex items-center justify-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] cursor-pointer">
                {reminded ? <Check size={15} /> : <BellRing size={15} />}
                <span className="truncate">{reminded ? t.remindDone : t.remind}</span>
              </button>
              <a href={shareHref} target="_blank" rel="noopener noreferrer" className="wheel-ghost h-[48px] rounded-full px-4 inline-flex items-center justify-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em]">
                <MessageCircle size={15} />
                <span className="truncate">{t.share}</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== THE PRIZES ===================== */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-16 sm:pt-20">
        <h2 className="text-[30px] sm:text-[40px] font-extrabold uppercase tracking-[-0.03em] leading-none text-[#111827]">{t.prizesTitle}</h2>
        <p className="mt-2.5 max-w-[620px] text-[14px] sm:text-[15px] text-slate-500">{t.prizesText}</p>
        <ul className="mt-8 grid grid-cols-1 min-[520px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {board.map((p, i) => {
            const Icon = KIND_ICONS[p.kind];
            return (
              <li
                key={p.id}
                className={`wheel-ticket ${i < 3 ? 'wheel-ticket--top' : `wheel-ticket--${p.kind}`} ${i === 0 ? 'wheel-ticket--hero min-[520px]:col-span-2' : ''}`}
              >
                <div className="wheel-ticket-main">
                  <span className="wheel-ticket-kind">
                    <Icon size={13} strokeWidth={2.4} />
                    {t.ticketKinds[p.kind]}
                  </span>
                  <span className={`wheel-ticket-value ${p.kind === 'free_shipping' ? 'is-words' : ''}`}>
                    {prizeLines(p, locale).map((line) => (
                      <span key={line} className="block">
                        <Amount line={line} />
                      </span>
                    ))}
                  </span>
                </div>
                <div className="wheel-ticket-stub">
                  <MiniDial index={prizes.indexOf(p)} total={prizes.length} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ===================== HISTORY ===================== */}
      <section id="historique" className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-16 sm:pt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-[30px] sm:text-[40px] font-extrabold uppercase tracking-[-0.03em] leading-none text-[#111827]">{t.historyTitle}</h2>
            <p className="mt-2.5 text-[14px] sm:text-[15px] text-slate-500">{t.historyText}</p>
          </div>
        </div>

        {data && !data.loggedIn ? (
          <div className="wheel-why mt-8 rounded-[24px] overflow-hidden grid lg:grid-cols-[1fr_1.4fr]">
            <div className="wheel-why-side p-7 sm:p-9 text-white flex flex-col justify-between gap-6">
              <div>
                <p className="text-[22px] sm:text-[26px] font-extrabold leading-[1.1] tracking-[-0.02em]">{t.whyTitle}</p>
                <p className="mt-2 text-[14px] leading-relaxed text-white/75">{t.historyLocked}</p>
              </div>
              <button type="button" onClick={() => setAuthOpen(true)} className="h-[52px] px-7 rounded-full bg-white text-[#a50f2b] text-[11.5px] font-extrabold uppercase tracking-[0.16em] cursor-pointer inline-flex items-center justify-center gap-2 hover:bg-[#fff5f7] transition-colors">
                {t.signIn}
                <ArrowRight size={15} className="rtl:rotate-180" />
              </button>
            </div>
            <ul className="bg-white p-7 sm:p-9 grid gap-5">
              {t.why.map(([title, text], i) => {
                const Icon = WHY_ICONS[i];
                return (
                  <li key={title} className="flex items-start gap-4">
                    <span className="w-11 h-11 rounded-full bg-[#fff5f7] text-[#a50f2b] flex items-center justify-center shrink-0 shadow-[inset_0_0_0_1px_rgba(165,15,43,0.15)]">
                      <Icon size={18} />
                    </span>
                    <div>
                      <p className="text-[16px] font-extrabold text-[#111827]">{title}</p>
                      <p className="mt-0.5 text-[13.5px] leading-relaxed text-slate-500">{text}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <>
            {/* totals */}
            <div className="wheel-dash mt-8 rounded-[26px] text-white overflow-hidden grid md:grid-cols-[auto_1fr]">
              <div className="flex items-center gap-5 p-6 sm:p-8 md:pe-10">
                <div
                  className="wheel-ring shrink-0"
                  style={{ ['--p' as string]: `${Math.min(100, ((data?.stats?.spins ?? 0) / Math.max(1, calendar.length || 12)) * 100)}%` }}
                >
                  <span className="wheel-ring-inner">
                    <span className="text-[30px] font-extrabold leading-none tabular-nums" dir="ltr">
                      {data?.stats ? data.stats.spins : '–'}
                    </span>
                    <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">
                      {t.of} {calendar.length || 12}
                    </span>
                  </span>
                </div>
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-white/60">{t.statSpins}</p>
                  <p className="mt-1.5 text-[20px] sm:text-[22px] font-extrabold leading-tight tracking-[-0.01em]">{t.yourSpins}</p>
                </div>
              </div>
              <dl className="wheel-dash-stats grid grid-cols-3">
                {[
                  [t.statActive, data?.stats ? String(data.stats.active) : '–', ''],
                  [t.statUsed, data?.stats ? String(data.stats.used) : '–', ''],
                  [t.statSaved, data?.stats ? String(Math.round(data.stats.saved)) : '–', t.mad],
                ].map(([label, value, unit]) => (
                  <div key={label} className="px-4 sm:px-7 py-6 sm:py-8 flex flex-col justify-center">
                    <dt className="text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-[0.18em] text-white/60">{label}</dt>
                    <dd className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-[30px] sm:text-[44px] font-extrabold leading-none tracking-[-0.03em] tabular-nums" dir="ltr">
                        {value}
                      </span>
                      {unit && <span className="text-[11px] sm:text-[13px] font-extrabold uppercase text-white/70">{unit}</span>}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* every day of the event */}
            {calendar.length > 0 && (
              <div className="mt-10">
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">{t.calendar}</p>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] font-semibold text-slate-500">
                    {(
                      [
                        ['spun', t.played],
                        ['today', t.today],
                        ['soon', t.soon],
                        ['missed', t.missed],
                      ] as const
                    ).map(([key, label]) => (
                      <li key={key} className="inline-flex items-center gap-1.5">
                        <span className={`wheel-legend wheel-legend--${key}`} aria-hidden="true" />
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-4 grid grid-cols-3 min-[520px]:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
                  {calendar.map(({ day, item, state }) => (
                    <div key={day} className={`wheel-day wheel-day--${state}`}>
                      <div className="wheel-day-head">
                        <span className="wheel-day-week">{dayLabel(day, { weekday: 'short' })}</span>
                        <span className="wheel-day-num">{dayLabel(day, { day: 'numeric' })}</span>
                      </div>
                      {item ? (
                        <span className="wheel-day-prize">
                          {prizeLines(prizes[item.index], locale).map((line, k) => (
                            <Fragment key={line}>
                              {k > 0 && ' '}
                              <Amount line={line} />
                            </Fragment>
                          ))}
                        </span>
                      ) : (
                        <span className="wheel-day-label">
                          {state === 'soon' && <LockKeyhole size={11} strokeWidth={2.6} />}
                          {state === 'today' && <RotateCw size={11} strokeWidth={2.6} />}
                          {state === 'today' ? t.today : state === 'missed' ? t.missed : t.soon}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* every spin */}
            <div className="mt-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">{t.list}</p>
              {data && history.length === 0 ? (
                <p className="mt-3 rounded-[18px] bg-white border border-[#efe7df] px-6 py-8 text-center text-[14px] text-slate-500">{t.empty}</p>
              ) : (
                <ul className="mt-3 grid gap-2.5">
                  {history.map((h) => {
                    const prize = prizes[h.index];
                    return (
                      <li key={h.day} className="rounded-[18px] bg-white border border-[#efe7df] px-5 py-4 grid grid-cols-[auto_1fr] sm:grid-cols-[120px_1fr_auto_auto] items-center gap-x-5 gap-y-3">
                        <div className="text-start">
                          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{dayLabel(h.day, { weekday: 'long' })}</p>
                          <p className="text-[15px] font-extrabold text-[#111827]">{dayLabel(h.day, { day: 'numeric', month: 'long' })}</p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[18px] font-extrabold tracking-[-0.01em] text-[#a50f2b]" dir={prize.kind === 'free_shipping' ? undefined : 'ltr'} style={{ textAlign: 'start' }}>
                            {prizeLines(prize, locale).join(' ')}
                          </p>
                          <button
                            type="button"
                            onClick={() => copy(h.code)}
                            className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-[12.5px] font-bold tracking-[0.06em] text-slate-500 hover:text-[#a50f2b] cursor-pointer"
                            dir="ltr"
                          >
                            {h.code}
                            {copied === h.code ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                        </div>
                        <span className={`wheel-status wheel-status--${h.status} col-span-2 sm:col-span-1 justify-self-start`}>
                          {h.status === 'active'
                            ? `${t.active} · ${t.expires} ${hoursLeft(h.expiresAt)} ${t.h}`
                            : h.status === 'used'
                            ? `${t.usedOn} · ${t.order} ${h.order?.number ?? ''}`
                            : t.expired}
                        </span>
                        <div className="col-span-2 sm:col-span-1 sm:justify-self-end">
                          {h.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => apply(h.code)}
                              disabled={isApplied(h.code)}
                              className={`h-[40px] px-5 rounded-full text-[11px] font-extrabold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 ${
                                isApplied(h.code) ? 'bg-emerald-600 text-white' : 'noel-wheel-cta text-white cursor-pointer'
                              }`}
                            >
                              {isApplied(h.code) && <Check size={14} />}
                              {isApplied(h.code) ? t.applied : t.apply}
                            </button>
                          )}
                          {h.status === 'used' && h.order && (
                            <p className="text-[12px] text-slate-500" dir="ltr">
                              {new Intl.DateTimeFormat(intl, { day: 'numeric', month: 'short' }).format(new Date(h.order.date))} · {Math.round(h.order.total)} {t.mad}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                  {!data && <li className="h-[76px] rounded-[18px] bg-white border border-[#efe7df] animate-pulse" />}
                </ul>
              )}
            </div>
          </>
        )}
      </section>

      {/* ===================== WHERE TO USE YOUR CODE ===================== */}
      {picks.length > 0 && (
        <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-16 sm:pt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[30px] sm:text-[40px] font-extrabold uppercase tracking-[-0.03em] leading-none text-[#111827]">{t.picksTitle}</h2>
              <p className="mt-2.5 text-[14px] sm:text-[15px] text-slate-500">{t.picksText}</p>
            </div>
            <Link href={`/${locale}/shop`} className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold uppercase tracking-[0.16em] text-[#a50f2b] hover:underline">
              {t.seeShop}
              <ArrowRight size={14} className="rtl:rotate-180" />
            </Link>
          </div>
          <ul className="wheel-picks mt-8 -mx-5 px-5 sm:mx-0 sm:px-0 flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 overflow-x-auto sm:overflow-visible snap-x snap-mandatory">
            {picks.map((p) => (
              <li key={p.id} className="wheel-pick snap-start shrink-0 w-[68vw] max-w-[260px] sm:w-auto sm:max-w-none rounded-[20px] bg-white border border-[#efe7df] overflow-hidden flex flex-col">
                <Link href={`/${locale}/product/${p.slug}`} className="relative block aspect-square bg-[#f7f3ee]">
                  {p.image && <Image src={p.image} alt={p.name} fill sizes="(min-width:1024px) 280px, (min-width:640px) 45vw, 68vw" className="object-contain p-6 transition-transform duration-500 hover:scale-[1.04]" />}
                </Link>
                <div className="p-4 flex flex-col flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a50f2b] truncate">{p.brand}</p>
                  <Link href={`/${locale}/product/${p.slug}`} className="mt-1 text-[14.5px] font-extrabold leading-snug text-[#111827] line-clamp-2 hover:underline">
                    {p.name}
                  </Link>
                  <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                    <span className="text-[16px] font-extrabold text-[#111827] tabular-nums" dir="ltr">{formatMAD(p.price)}</span>
                    <button
                      type="button"
                      onClick={() => addPick(p)}
                      aria-label={`${t.add} ${p.name}`}
                      className={`h-[38px] px-4 rounded-full text-[10.5px] font-extrabold uppercase tracking-[0.14em] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        addedId === p.id ? 'bg-emerald-600 text-white' : 'noel-wheel-cta text-white'
                      }`}
                    >
                      {addedId === p.id ? <Check size={14} /> : <Plus size={14} />}
                      {addedId === p.id ? t.added : t.add}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ===================== HOW IT WORKS ===================== */}
      <section className="max-w-[1240px] mx-auto px-5 sm:px-8 pt-16 sm:pt-20 pb-20 sm:pb-28">
        <div>
          <h2 className="text-[24px] sm:text-[30px] font-extrabold uppercase tracking-[-0.02em] text-[#111827]">{t.how}</h2>
          <ol className="wheel-steps mt-5 grid md:grid-cols-3 gap-3">
            {t.steps.map(([title, text], i) => {
              const Icon = STEP_ICONS[i];
              return (
                <li key={title} className="flex items-start gap-4 rounded-[18px] bg-white border border-[#efe7df] px-5 py-4">
                  <span className="w-11 h-11 rounded-full bg-[#a50f2b] text-white flex items-center justify-center shrink-0">
                    <Icon size={18} />
                  </span>
                  <div>
                    <p className="text-[15px] font-extrabold text-[#111827]">{title}</p>
                    <p className="mt-0.5 text-[13.5px] leading-relaxed text-slate-500">{text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="mt-5 text-[12px] leading-relaxed text-slate-400">{t.fine}</p>
        </div>

        <div className="mt-16 sm:mt-20 grid lg:grid-cols-[0.8fr_1.2fr] gap-6 lg:gap-12">
          <h2 className="text-[30px] sm:text-[40px] font-extrabold uppercase tracking-[-0.03em] leading-none text-[#111827]">{t.faqTitle}</h2>
          <div className="grid gap-2.5">
            {t.faq.map(([q, a]) => (
              <details key={q} className="wheel-faq group rounded-[18px] bg-white border border-[#efe7df]">
                <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none text-[15px] font-extrabold text-[#111827]">
                  {q}
                  <ChevronDown size={18} className="shrink-0 text-[#a50f2b] transition-transform duration-300 group-open:rotate-180" />
                </summary>
                <p className="px-5 pb-5 -mt-1 text-[14px] leading-relaxed text-slate-500">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Footer />
      <CartDrawer />
      <div className="relative z-[260]">
        <PromoAuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} onSuccess={() => load()} />
      </div>
    </div>
  );
}
