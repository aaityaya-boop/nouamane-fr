'use client';

import React, { useEffect, useState } from 'react';
import {
  Truck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Save,
  ShieldCheck,
  KeyRound,
  Loader2,
  Wifi,
  Power,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';

interface OzonPublicConfig {
  enabled: boolean;
  autoPushOnConfirm: boolean;
  customerId: string;
  hasApiKey: boolean;
  apiKeyMasked: string;
  source: 'database' | 'env' | 'none';
  baseUrlPreview: string;
  webhookUrlPreview: string;
  defaultOpenParcel: boolean;
  defaultFragile: boolean;
  defaultStock: boolean;
  defaultNature: string;
  defaultNotePrefix: string;
  updatedAt?: string;
}

interface ConnectionTestResult {
  connected: boolean;
  maintenance?: boolean;
  latencyMs?: number;
  citiesCount?: number;
  message: string;
}

interface Props {
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export default function OzonExpressSettingsCard({ onNotify }: Props) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [config, setConfig] = useState<OzonPublicConfig>({
    enabled: true,
    autoPushOnConfirm: true,
    customerId: '',
    hasApiKey: false,
    apiKeyMasked: '',
    source: 'none',
    baseUrlPreview: 'https://api.ozonexpress.ma/customers/{customer_id}/{api_key}',
    webhookUrlPreview: '',
    defaultOpenParcel: true,
    defaultFragile: true,
    defaultStock: false,
    defaultNature: 'Parfum',
    defaultNotePrefix: '!!!! PRODUIT TRES FRAGILE !!!!',
  });
  const [newApiKey, setNewApiKey] = useState('');
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [webhookCopied, setWebhookCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/carriers/ozon', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.config) {
          setConfig(data.config);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (overrideEnabled?: boolean) => {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        enabled: typeof overrideEnabled === 'boolean' ? overrideEnabled : config.enabled,
        autoPushOnConfirm: config.autoPushOnConfirm !== false,
        customerId: config.customerId.trim(),
        defaultOpenParcel: config.defaultOpenParcel,
        defaultFragile: config.defaultFragile,
        defaultStock: config.defaultStock,
        defaultNature: config.defaultNature,
        defaultNotePrefix: config.defaultNotePrefix,
      };
      if (newApiKey.trim()) {
        payload.apiKey = newApiKey.trim();
      }

      const res = await fetch('/api/admin/carriers/ozon', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success && data.config) {
        setConfig(data.config);
        setNewApiKey('');
        onNotify('success', data.message || 'Configuration Ozon Express enregistrée.');
      } else {
        onNotify('error', data.error || 'Échec de sauvegarde Ozon Express.');
      }
    } catch {
      onNotify('error', 'Erreur réseau lors de la sauvegarde.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/admin/carriers/ozon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test' }),
      });
      const data = await res.json();
      setTestResult({
        connected: Boolean(data.connected),
        maintenance: Boolean(data.maintenance),
        latencyMs: data.latencyMs,
        citiesCount: data.citiesCount,
        message: data.message || data.error || 'Réponse inattendue.',
      });
      if (data.connected) {
        onNotify('success', data.message);
      } else if (data.maintenance) {
        onNotify('error', 'API Ozon Express actuellement en maintenance (503).');
      } else {
        onNotify('error', data.message || 'Connexion échouée.');
      }
    } catch {
      setTestResult({
        connected: false,
        message: 'Erreur réseau lors du test de connexion.',
      });
      onNotify('error', 'Erreur réseau lors du test de connexion.');
    } finally {
      setTesting(false);
    }
  };

  const statusBadge = () => {
    if (!config.enabled) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-white/10 text-slate-500 border border-slate-200 dark:border-white/10">
          Désactivé
        </span>
      );
    }
    if (testResult?.connected) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
          Connecté · {testResult.latencyMs} ms
        </span>
      );
    }
    if (testResult?.maintenance) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/30">
          Maintenance Ozon
        </span>
      );
    }
    if (config.hasApiKey && config.customerId) {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-sky-500/12 text-[#0284c7] dark:text-[#38bdf8] border border-sky-500/30">
          Clé configurée ({config.source === 'database' ? 'Base' : 'ENV'})
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-500/12 text-rose-700 dark:text-rose-300 border border-rose-500/30">
        Non configuré
      </span>
    );
  };

  return (
    <div className="bg-white dark:bg-[#0b0f18] border border-slate-200/80 dark:border-white/10 rounded-2xl p-6 shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/10">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 text-[#0ea5e9] flex items-center justify-center shrink-0">
            <Truck size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Intégration API — Ozon Express
              </h3>
              {statusBadge()}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Créez vos colis et récupérez les numéros de suivi en 1 clic depuis chaque commande.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={loading || testing || !config.hasApiKey}
            onClick={handleTestConnection}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] hover:border-[#0ea5e9] text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            {testing ? (
              <Loader2 size={13} className="animate-spin text-[#0ea5e9]" />
            ) : (
              <Wifi size={13} className="text-[#0ea5e9]" />
            )}
            <span>Tester</span>
          </button>

          <button
            type="button"
            disabled={loading || saving}
            onClick={() => handleSave(!config.enabled)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
              config.enabled
                ? 'bg-[#0ea5e9] hover:bg-[#0284c7] text-white'
                : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-[#0ea5e9]'
            }`}
          >
            <Power size={13} />
            <span>{config.enabled ? 'Actif' : 'Activer'}</span>
          </button>
        </div>
      </div>

      {testResult && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
            testResult.connected
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-800 dark:text-emerald-200'
              : testResult.maintenance
              ? 'bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-200'
              : 'bg-rose-500/10 border-rose-500/25 text-rose-800 dark:text-rose-200'
          }`}
        >
          {testResult.connected ? (
            <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-500" />
          ) : (
            <AlertTriangle
              size={15}
              className={`shrink-0 mt-0.5 ${testResult.maintenance ? 'text-amber-500' : 'text-rose-500'}`}
            />
          )}
          <div className="min-w-0">
            <p className="font-semibold">{testResult.message}</p>
            {testResult.maintenance && (
              <p className="text-[11px] opacity-85 mt-0.5">
                La plateforme Ozon Express effectue une maintenance. Vos identifiants sont bien configurés et fonctionneront automatiquement dès le retour du service.
              </p>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 size={14} className="animate-spin text-[#0ea5e9]" />
          <span>Chargement de la configuration Ozon Express…</span>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                ID Client Ozon Express
              </span>
              <input
                type="text"
                value={config.customerId}
                onChange={(e) => setConfig((prev) => ({ ...prev, customerId: e.target.value }))}
                placeholder="Ex : 94672"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-2">
                <span>Clé API Ozon Express</span>
                {config.hasApiKey && (
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                    Active : {config.apiKeyMasked}
                  </span>
                )}
              </span>
              <div className="relative">
                <KeyRound
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <input
                  type="password"
                  value={newApiKey}
                  onChange={(e) => setNewApiKey(e.target.value)}
                  placeholder={
                    config.hasApiKey
                      ? 'Laisser vide pour conserver la clé actuelle'
                      : 'Coller votre clé API Ozon Express'
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] pl-8 pr-3.5 py-2.5 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
                />
              </div>
            </label>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/[0.07] flex items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
            <span className="truncate">{config.baseUrlPreview}</span>
            <a
              href="https://ozonexpress.ma/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#0284c7] dark:text-[#38bdf8] hover:underline font-sans font-semibold shrink-0"
            >
              <span>Portail</span>
              <ExternalLink size={11} />
            </a>
          </div>

          {config.webhookUrlPreview && (
            <div className="p-3 rounded-xl bg-sky-500/[0.06] border border-sky-500/20 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#0284c7] dark:text-[#38bdf8]">
                  URL Webhook (Notifications auto Livré / Retour)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(config.webhookUrlPreview);
                    setWebhookCopied(true);
                    onNotify('success', 'URL Webhook copiée.');
                    setTimeout(() => setWebhookCopied(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#0284c7] dark:text-[#38bdf8] hover:underline cursor-pointer"
                >
                  {webhookCopied ? <Check size={11} /> : <Copy size={11} />}
                  <span>{webhookCopied ? 'Copiée' : 'Copier'}</span>
                </button>
              </div>
              <div className="text-[10.5px] font-mono text-slate-600 dark:text-slate-300 break-all">
                {config.webhookUrlPreview}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Nature par défaut des colis
              </span>
              <input
                type="text"
                value={config.defaultNature}
                onChange={(e) => setConfig((prev) => ({ ...prev, defaultNature: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Consigne livreur par défaut
              </span>
              <input
                type="text"
                value={config.defaultNotePrefix}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, defaultNotePrefix: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0ea5e9]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {(
              [
                { key: 'autoPushOnConfirm', label: 'Envoi auto dès confirmation' },
                { key: 'defaultOpenParcel', label: 'Autoriser ouverture colis' },
                { key: 'defaultFragile', label: 'Marquer comme fragile' },
                { key: 'defaultStock', label: 'Expédier depuis stock Ozon' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <input
                  type="checkbox"
                  checked={config[opt.key]}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#0ea5e9] rounded cursor-pointer"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-white/10">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck size={13} className="text-[#0ea5e9] shrink-0" />
              <span>Clé chiffrée côté serveur, jamais exposée dans le navigateur.</span>
            </p>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500/10 hover:bg-[#0ea5e9] text-[#0284c7] dark:text-[#38bdf8] hover:text-white border border-sky-500/30 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              {saving ? (
                <RefreshCw size={13} className="animate-spin" />
              ) : (
                <Save size={13} />
              )}
              <span>Enregistrer Ozon Express</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
