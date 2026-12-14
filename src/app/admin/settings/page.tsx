import React from 'react';
import { redirect } from 'next/navigation';
import prisma from '@/lib/prisma';
import { getAuthenticatedAdmin } from '@/lib/auth/adminAuth';
import SettingsClient from './SettingsClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Paramètres & Contrôle Boutique — Maison NAY Parfums',
  description:
    'Centre de configuration complet de la boutique et du back-office Maison NAY Parfums : identité, livraison, vitrine, outils opérationnels, SEO et sécurité.',
};

export default async function SettingsPage() {
  const admin = await getAuthenticatedAdmin();

  if (!admin) {
    redirect('/admin/login');
  }

  let config = await prisma.siteConfig.findFirst();

  if (!config) {
    config = await prisma.siteConfig.create({
      data: {
        adminUsername: 'admin',
        shippingFee: 35,
        contactPhone: '+212 663-380011',
        contactEmail: 'contact@nayparfum.ma',
        heroTitle: "L'Essence de l'Élégance",
        heroSubtitle:
          'Découvrez notre collection de parfums de luxe, conçue pour laisser une empreinte inoubliable.',
        monthlyRevenueGoal: 150000,
        coffretsCoverImage: '/images/category/pack-decouverte-luxe.jpg',
        seasonalTrendTitle: 'Tendances Printemps-Été',
        seasonalTrendSubtitle: 'Nos fragrances fraîches, solaires et florales pour la belle saison.',
      },
    });
  }

  const { adminPassword, smtpPass, resendApiKey, ...safeConfig } = config;
  const serializedConfig = {
    ...safeConfig,
    updatedAt: config.updatedAt ? config.updatedAt.toISOString() : undefined,
  };

  const [
    adminUsers,
    totalProducts,
    publishedProducts,
    draftProducts,
    mqTotal,
    mqPublished,
    outOfStockCount,
    seoCoveredCount,
    brandsCount,
    pendingOrdersCount,
    openSavCount,
    publishedBlogCount,
  ] = await Promise.all([
    prisma.adminUser.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        jobTitle: true,
        phone: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.product.count(),
    prisma.product.count({ where: { published: true } }),
    prisma.product.count({ where: { published: false } }),
    prisma.product.count({ where: { subcategory: 'master-copier' } }),
    prisma.product.count({ where: { subcategory: 'master-copier', published: true } }),
    prisma.product.count({ where: { OR: [{ inStock: false }, { stock: { lte: 0 } }] } }),
    prisma.productSeo.count(),
    prisma.brand.count(),
    prisma.order.count({ where: { status: { in: ['pending', 'unconfirmed'] } } }),
    prisma.claimTicket.count({ where: { status: { notIn: ['RESOLVED', 'CLOSED'] } } }).catch(() => 0),
    prisma.blogPost.count({ where: { status: 'published' } }),
  ]);

  return (
    <SettingsClient
      initialConfig={serializedConfig}
      adminUser={{
        name: admin.name,
        email: admin.email,
        role: admin.role,
      }}
      adminUsers={adminUsers}
      initialTelemetry={{
        totalProducts,
        publishedProducts,
        draftProducts,
        mqTotal,
        mqPublished,
        mqDrafts: Math.max(0, mqTotal - mqPublished),
        outOfStockCount,
        seoCoveredCount,
        brandsCount,
        pendingOrdersCount,
        openSavCount,
        publishedBlogCount,
      }}
    />
  );
}
