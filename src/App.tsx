import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { AlertCircle, Check, Copy, ExternalLink, X } from 'lucide-react';
import {
  AUTHORIZED_ADMIN_EMAIL,
  auth,
  clearFirestoreProfileCache,
  deleteUserProfileFromFirestore,
  loadOrSyncUserProfileWithFirestore,
  prepareGoogleProvider,
} from './lib/firebase';
import { detectBrowserEnvironment } from './lib/browserEnv';
import { api } from './services/api';
import type { Package, PublicCatalogResponse, UserProfile } from './types/savvvn';
import { BrandLogo } from './components/common/BrandLogo';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { TopNav, type PublicRoute } from './components/common/TopNav';
import { Footer } from './components/common/Footer';
import { HomePage } from './components/public/HomePage';
import { PackagesPage, PackageDetailPage } from './components/public/PackagesView';

const CheckoutView = React.lazy(() =>
  import('./components/public/CheckoutView').then((m) => ({ default: m.CheckoutView }))
);
const AboutPage = React.lazy(() =>
  import('./components/public/StaticPages').then((m) => ({ default: m.AboutPage }))
);
const ContactPage = React.lazy(() =>
  import('./components/public/StaticPages').then((m) => ({ default: m.ContactPage }))
);
const SupportPage = React.lazy(() =>
  import('./components/public/StaticPages').then((m) => ({ default: m.SupportPage }))
);
const FaqPage = React.lazy(() =>
  import('./components/public/StaticPages').then((m) => ({ default: m.FaqPage }))
);
const TermsPage = React.lazy(() =>
  import('./components/public/StaticPages').then((m) => ({ default: m.TermsPage }))
);
const PrivacyPage = React.lazy(() =>
  import('./components/public/StaticPages').then((m) => ({ default: m.PrivacyPage }))
);
const RefundPolicyPage = React.lazy(() =>
  import('./components/public/StaticPages').then((m) => ({ default: m.RefundPolicyPage }))
);
const DisclaimerPage = React.lazy(() =>
  import('./components/public/StaticPages').then((m) => ({ default: m.DisclaimerPage }))
);
const MemberPortal = React.lazy(() =>
  import('./components/dashboard/MemberPortal').then((m) => ({ default: m.MemberPortal }))
);
const AdminPanel = React.lazy(() =>
  import('./components/admin/AdminPanel').then((m) => ({ default: m.AdminPanel }))
);

const LazyFallback = () => (
  <div className="min-h-[40vh] flex items-center justify-center p-8">
    <div className="text-center space-y-3">
      <div className="w-7 h-7 rounded-full border-2 border-[#4F1CEB] border-t-transparent animate-spin mx-auto" />
      <p className="text-xs text-slate-500 font-medium">Loading view...</p>
    </div>
  </div>
);

const SESSION_PKG_KEY = 'savvvn_pending_pkg';
const SESSION_REF_KEY = 'savvvn_ref_code';

function isAuthorizedAdmin(profile?: UserProfile | null): boolean {
  return Boolean(
    profile &&
      profile.role === 'admin' &&
      profile.email.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL
  );
}

export function App() {
  const [catalog, setCatalog] = useState<PublicCatalogResponse | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [route, setRoute] = useState<PublicRoute>('home');
  const [selectedPackageId, setSelectedPackageId] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_PKG_KEY) || '';
    } catch {
      return '';
    }
  });
  const [referralCode, setReferralCode] = useState<string>(() => {
    try {
      return sessionStorage.getItem(SESSION_REF_KEY) || '';
    } catch {
      return '';
    }
  });

  const [user, setUser] = useState<UserProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [inAppAuthModalOpen, setInAppAuthModalOpen] = useState(false);
  const [inAppBannerDismissed, setInAppBannerDismissed] = useState(false);
  const [copiedExternalUrl, setCopiedExternalUrl] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);

  const browserEnv = useMemo(() => detectBrowserEnvironment(), []);

  const referralCodeRef = useRef(referralCode);
  referralCodeRef.current = referralCode;

  const authPopupLockRef = useRef(false);
  const manualSignInRef = useRef(false);
  const pendingDestinationRef = useRef<PublicRoute | undefined>(undefined);

  const loadCatalog = useCallback(async () => {
    setCatalogError(null);
    try {
      const data = await api.getPublicCatalog();
      setCatalog(data);
    } catch (err: any) {
      setCatalogError(err?.message || 'Unable to load SavvvnLab catalog.');
    }
  }, []);

  // Parse query params (?ref=CODE&pkg=PKG_ID&view=checkout) once on load + load catalog immediately
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refParam = params.get('ref')?.trim();
      const pkgParam = params.get('pkg')?.trim();
      const viewParam = params.get('view')?.trim() as PublicRoute | null;

      if (refParam) {
        const cleanRef = refParam.toUpperCase();
        sessionStorage.setItem(SESSION_REF_KEY, cleanRef);
        setReferralCode(cleanRef);
        referralCodeRef.current = cleanRef;
      }
      if (pkgParam) {
        sessionStorage.setItem(SESSION_PKG_KEY, pkgParam);
        setSelectedPackageId(pkgParam);
        setRoute(viewParam === 'checkout' ? 'checkout' : 'package-detail');
      } else if (
        viewParam &&
        [
          'home',
          'packages',
          'about',
          'contact',
          'support',
          'faq',
          'terms',
          'privacy',
          'refund-policy',
          'disclaimer',
        ].includes(viewParam)
      ) {
        setRoute(viewParam);
      }
    } catch {
      // Ignore storage/URL parsing errors
    }
    loadCatalog();
  }, [loadCatalog]);

  const syncProfileInBackground = useCallback((profile: UserProfile) => {
    void loadOrSyncUserProfileWithFirestore(profile)
      .then(async ({ profile: mergedProfile, syncedFromFirestore }) => {
        if (!syncedFromFirestore) return;
        setUser((prev) => (prev && prev.uid === mergedProfile.uid ? mergedProfile : prev));
        await api.updateProfile({
          displayName: mergedProfile.displayName,
          phone: mergedProfile.phone || '',
          upiId: mergedProfile.upiId || '',
          ...(mergedProfile.avatarConfig ? { avatarConfig: mergedProfile.avatarConfig } : {}),
        });
      })
      .catch((err: any) => {
        console.error('Background profile sync failed:', err);
        setAuthNotice(err?.message || 'Profile synchronization encountered an error.');
      });
  }, []);

  // Register Firebase Auth observer once (uses refs + single-flight deduplication so no duplicate session requests run)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (fbUser) => {
        if (!fbUser) {
          setUser(null);
          return;
        }

        // If an explicit sign-in click is running, it coordinates session creation + immediate redirect directly
        if (manualSignInRef.current) {
          return;
        }

        try {
          let savedRef = '';
          try {
            savedRef = sessionStorage.getItem(SESSION_REF_KEY) || '';
          } catch {
            savedRef = '';
          }
          const { user: profile } = await api.establishSession(
            savedRef || referralCodeRef.current,
            fbUser
          );
          setUser(profile);
          syncProfileInBackground(profile);
        } catch (err: any) {
          console.error('Session sync failed:', err);
          setAuthNotice(err?.message || 'Could not verify your account session.');
        }
      },
      (authErr) => {
        console.error('Firebase Auth state error:', authErr);
        setAuthNotice(authErr?.message || 'Authentication session error. Please sign in again.');
      }
    );

    return () => unsubscribe();
  }, [syncProfileInBackground]);

  const navigate = useCallback((nextRoute: PublicRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selectedPackage = useMemo<Package | null>(() => {
    if (!catalog?.packages?.length) return null;
    if (selectedPackageId) {
      const match = catalog.packages.find((p) => p.id === selectedPackageId);
      if (match) return match;
    }
    return catalog.packages[0] || null;
  }, [catalog, selectedPackageId]);

  const executeGooglePopupSignIn = useCallback(
    async (destinationOnSuccess?: PublicRoute) => {
      if (authPopupLockRef.current) return;
      authPopupLockRef.current = true;
      manualSignInRef.current = true;
      setAuthBusy(true);
      setAuthNotice(null);

      try {
        const provider = prepareGoogleProvider();
        const credential = await signInWithPopup(auth, provider);
        setInAppAuthModalOpen(false);
        let savedRef = '';
        let pendingPkg = '';
        try {
          savedRef = sessionStorage.getItem(SESSION_REF_KEY) || '';
          pendingPkg = sessionStorage.getItem(SESSION_PKG_KEY) || '';
        } catch {
          savedRef = '';
          pendingPkg = '';
        }

        const { user: profile } = await api.establishSession(
          savedRef || referralCodeRef.current,
          credential.user
        );
        setUser(profile);
        syncProfileInBackground(profile);

        const adminAuthorized = isAuthorizedAdmin(profile);

        if (adminAuthorized && destinationOnSuccess !== 'checkout') {
          navigate('admin');
        } else if (destinationOnSuccess === 'checkout' || pendingPkg) {
          if (pendingPkg) {
            setSelectedPackageId(pendingPkg);
          }
          navigate('checkout');
        } else if (destinationOnSuccess) {
          if (destinationOnSuccess === 'admin' && !adminAuthorized) {
            navigate('dashboard');
          } else {
            navigate(destinationOnSuccess);
          }
        } else {
          navigate(adminAuthorized ? 'admin' : 'dashboard');
        }
      } catch (err: any) {
        const code = err?.code || '';
        const rawMsg = String(err?.message || '');
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          setAuthNotice('Google login was cancelled before finishing. Tap Login to choose your Google account.');
        } else if (
          code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment' ||
          code === 'auth/web-storage-unsupported' ||
          /disallowed_useragent|web-storage/i.test(rawMsg)
        ) {
          if (browserEnv.isInAppBrowser) {
            setInAppAuthModalOpen(true);
            setAuthNotice(
              `Google Sign-In is restricted inside the ${browserEnv.browserLabel}. Please open SavvvnLab in Chrome or your external browser.`
            );
          } else {
            setAuthNotice(
              'Sign-in popup was blocked by your browser. Please allow popups for SavvvnLab and tap Continue with Google again.'
            );
          }
        } else if (code === 'auth/network-request-failed') {
          setAuthNotice('Network error during Google Sign-In. Please check your internet connection and try again.');
        } else if (code === 'auth/unauthorized-domain') {
          const host = typeof window !== 'undefined' ? window.location.hostname : '';
          setAuthNotice(
            `This domain (${host || 'current host'}) is not yet added to Firebase Authentication Authorized Domains.`
          );
        } else {
          setAuthNotice(rawMsg || 'Google sign-in could not be completed. Please try again.');
        }
      } finally {
        manualSignInRef.current = false;
        authPopupLockRef.current = false;
        setAuthBusy(false);
      }
    },
    [browserEnv.browserLabel, browserEnv.isInAppBrowser, navigate, syncProfileInBackground]
  );

  const handleGoogleSignIn = useCallback(
    async (destinationOnSuccess?: PublicRoute) => {
      pendingDestinationRef.current = destinationOnSuccess;
      if (browserEnv.isInAppBrowser) {
        setInAppAuthModalOpen(true);
        return;
      }
      await executeGooglePopupSignIn(destinationOnSuccess);
    },
    [browserEnv.isInAppBrowser, executeGooglePopupSignIn]
  );

  const handleCopyExternalLink = useCallback(async () => {
    const urlToCopy =
      typeof window !== 'undefined' ? window.location.href : browserEnv.currentUrl;
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopiedExternalUrl(true);
      setTimeout(() => setCopiedExternalUrl(false), 2000);
    } catch {
      // Clipboard may be restricted in some embedded WebViews
    }
  }, [browserEnv.currentUrl]);

  const handleSelectPackage = useCallback(
    (pkg: Package) => {
      setSelectedPackageId(pkg.id);
      try {
        sessionStorage.setItem(SESSION_PKG_KEY, pkg.id);
      } catch {
        // Ignore storage error
      }
      navigate('package-detail');
    },
    [navigate]
  );

  const handleBuyPackage = useCallback(
    async (pkg: Package) => {
      setSelectedPackageId(pkg.id);
      try {
        sessionStorage.setItem(SESSION_PKG_KEY, pkg.id);
      } catch {
        // Ignore storage error
      }

      if (auth.currentUser && user) {
        navigate('checkout');
      } else {
        await handleGoogleSignIn('checkout');
      }
    },
    [handleGoogleSignIn, navigate, user]
  );

  const handleTopNavAuthAction = useCallback(() => {
    if (user) {
      navigate(isAuthorizedAdmin(user) ? 'admin' : 'dashboard');
    } else {
      handleGoogleSignIn();
    }
  }, [handleGoogleSignIn, navigate, user]);

  const executeLogout = useCallback(async () => {
    setLogoutBusy(true);
    try {
      clearFirestoreProfileCache();
      await signOut(auth);
      setUser(null);
      try {
        sessionStorage.removeItem(SESSION_PKG_KEY);
      } catch {
        // Ignore storage error
      }
      setLogoutConfirmOpen(false);
      navigate('home');
    } finally {
      setLogoutBusy(false);
    }
  }, [navigate]);

  const requestLogout = useCallback(async () => {
    setLogoutConfirmOpen(true);
  }, []);

  const handleDeleteMyAccount = useCallback(async () => {
    if (!user) return;
    await api.deleteMyAccount();
    await deleteUserProfileFromFirestore(user.uid);
    await signOut(auth);
    setUser(null);
    try {
      sessionStorage.removeItem(SESSION_PKG_KEY);
      sessionStorage.removeItem(SESSION_REF_KEY);
    } catch {
      // Ignore storage error
    }
    navigate('home');
  }, [navigate, user]);

  if (!catalog && !catalogError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <BrandLogo variant="full" className="mx-auto" />
          <div className="w-7 h-7 rounded-full border-2 border-[#4F1CEB] border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-slate-600 font-medium">Loading SavvvnLab...</p>
        </div>
      </div>
    );
  }

  const logoutDialog = (
    <ConfirmDialog
      open={logoutConfirmOpen}
      title="Sign out of SavvvnLab?"
      message="Are you sure you want to log out of your account on this device?"
      confirmLabel="Yes, Sign Out"
      cancelLabel="No, Stay Signed In"
      tone="primary"
      busy={logoutBusy}
      onConfirm={executeLogout}
      onCancel={() => setLogoutConfirmOpen(false)}
    />
  );

  // Full-screen Admin Console (strictly gated by server-verified sawn6849@gmail.com role)
  if (route === 'admin' && isAuthorizedAdmin(user) && user) {
    return (
      <>
        <Suspense fallback={<LazyFallback />}>
          <AdminPanel
            user={user}
            onOpenMemberDashboard={() => navigate('dashboard')}
            onGoPublicHome={() => {
              loadCatalog();
              navigate('home');
            }}
            onLogout={requestLogout}
          />
        </Suspense>
        {logoutDialog}
      </>
    );
  }

  // Full-screen Member Workspace
  if ((route === 'dashboard' || (route === 'admin' && user && !isAuthorizedAdmin(user))) && user && catalog) {
    return (
      <>
        <Suspense fallback={<LazyFallback />}>
          <MemberPortal
            user={user}
            catalog={catalog}
            onRefreshUser={(updated) => setUser(updated)}
            onBuyPackage={handleBuyPackage}
            onOpenAdmin={() => {
              if (isAuthorizedAdmin(user)) navigate('admin');
            }}
            onGoPublicHome={() => navigate('home')}
            onLogout={requestLogout}
            onDeleteAccount={handleDeleteMyAccount}
          />
        </Suspense>
        {logoutDialog}
      </>
    );
  }

  const fallbackSettings = {
    siteName: 'SavvvnLab',
    tagline: 'Learn · Create · Grow',
    heroTitle: 'Learn Today, Grow Tomorrow',
    heroSubtitle: 'Upgrade Your Skills with SavvvnLab',
    aboutSummary:
      'SavvvnLab is a creator-focused digital learning platform built around structured skill packages.',
    supportEmail: 'support@savvvnlab.in',
    supportPhone: '+91 98765 00000',
    instagramUrl: '',
    youtubeUrl: '',
    telegramUrl: '',
    whatsappUrl: '',
    upiId: '469519102@ybl',
    upiPayeeName: 'SavvvnLab',
    upiInstructions: '',
    customUpiQrUrl: '',
    minWithdrawal: 500,
    defaultCommissionPercent: 25,
  };

  const catalogUnavailableCard = (
    <div className="max-w-lg mx-auto px-4 py-16">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4 text-center shadow-xs">
        <BrandLogo variant="full" className="mx-auto" />
        <h1 className="font-display text-xl font-bold text-[#0B1E36]">
          Catalog Unavailable
        </h1>
        <p className="text-sm text-slate-600">{catalogError}</p>
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={loadCatalog}
            className="px-5 py-2.5 rounded-lg bg-[#0B1E36] hover:bg-[#132f53] text-white text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={() => navigate('support')}
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-[#0B1E36] hover:bg-slate-50 cursor-pointer"
          >
            Support
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopNav
        currentRoute={route}
        onNavigate={navigate}
        user={user}
        authBusy={authBusy}
        onAuthAction={handleTopNavAuthAction}
      />

      {browserEnv.isInAppBrowser && !inAppBannerDismissed && !user && (
        <div className="bg-[#0B1E36] text-white px-4 py-2 border-b border-slate-800">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <span>
              Opened in <strong>{browserEnv.browserLabel}</strong>. For one-tap Google account login, open in Chrome.
            </span>
            <div className="flex items-center gap-2">
              {browserEnv.chromeIntentUrl ? (
                <a
                  href={browserEnv.chromeIntentUrl}
                  className="px-3 py-1 rounded bg-[#FF6B00] hover:bg-[#ea580c] text-white font-semibold inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open in Chrome</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleCopyExternalLink}
                  className="px-3 py-1 rounded bg-[#FF6B00] hover:bg-[#ea580c] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedExternalUrl ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedExternalUrl ? 'Link Copied' : 'Copy Link for Browser'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setInAppBannerDismissed(true)}
                aria-label="Dismiss browser notice"
                className="p-1 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {authBusy && (
        <div className="bg-[#EEF2FF] border-b border-indigo-200 px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2.5 text-xs sm:text-sm text-[#3730A3] font-medium">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#4F1CEB] border-t-transparent animate-spin" />
            <span>Signing in with Google and preparing your SavvvnLab account...</span>
          </div>
        </div>
      )}

      {authNotice && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-900">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>{authNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              aria-label="Dismiss notice"
              className="p-1 rounded hover:bg-amber-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {route === 'home' &&
          (catalog ? (
            <HomePage
              catalog={catalog}
              onSelectPackage={handleSelectPackage}
              onBuyPackage={handleBuyPackage}
              onNavigate={navigate}
            />
          ) : (
            catalogUnavailableCard
          ))}

        {route === 'packages' &&
          (catalog ? (
            <PackagesPage
              catalog={catalog}
              onSelectPackage={handleSelectPackage}
              onBuyPackage={handleBuyPackage}
            />
          ) : (
            catalogUnavailableCard
          ))}

        {route === 'package-detail' &&
          (catalog && selectedPackage ? (
            <PackageDetailPage
              pkg={selectedPackage}
              catalog={catalog}
              onBack={() => navigate('packages')}
              onBuyPackage={handleBuyPackage}
            />
          ) : (
            catalogUnavailableCard
          ))}

        {route === 'checkout' &&
          (catalog && selectedPackage ? (
            <Suspense fallback={<LazyFallback />}>
              <CheckoutView
                pkg={selectedPackage}
                catalog={catalog}
                user={user}
                referralCode={referralCode}
                onGoogleSignIn={() => handleGoogleSignIn('checkout')}
                onBack={() => navigate('package-detail')}
                onGoToDashboard={() => navigate('dashboard')}
              />
            </Suspense>
          ) : (
            catalogUnavailableCard
          ))}

        {route === 'about' && (
          <Suspense fallback={<LazyFallback />}>
            <AboutPage
              catalog={
                catalog || {
                  packages: [],
                  courses: [],
                  packageCourses: [],
                  offers: [],
                  settings: fallbackSettings,
                }
              }
              onNavigate={navigate}
            />
          </Suspense>
        )}
        {route === 'contact' && (
          <Suspense fallback={<LazyFallback />}>
            <ContactPage
              catalog={
                catalog || {
                  packages: [],
                  courses: [],
                  packageCourses: [],
                  offers: [],
                  settings: fallbackSettings,
                }
              }
            />
          </Suspense>
        )}
        {route === 'support' && (
          <Suspense fallback={<LazyFallback />}>
            <SupportPage
              user={user}
              settings={catalog?.settings || fallbackSettings}
              onGoogleSignIn={() => handleGoogleSignIn('support')}
              onNavigate={navigate}
            />
          </Suspense>
        )}
        {route === 'faq' && (
          <Suspense fallback={<LazyFallback />}>
            <FaqPage />
          </Suspense>
        )}
        {route === 'terms' && (
          <Suspense fallback={<LazyFallback />}>
            <TermsPage />
          </Suspense>
        )}
        {route === 'privacy' && (
          <Suspense fallback={<LazyFallback />}>
            <PrivacyPage />
          </Suspense>
        )}
        {route === 'refund-policy' && (
          <Suspense fallback={<LazyFallback />}>
            <RefundPolicyPage
              settings={catalog?.settings || fallbackSettings}
              onNavigate={navigate}
            />
          </Suspense>
        )}
        {route === 'disclaimer' && (
          <Suspense fallback={<LazyFallback />}>
            <DisclaimerPage />
          </Suspense>
        )}

        {/* If user navigated to dashboard/admin while signed out, show prompt cleanly */}
        {route === 'dashboard' && user && !catalog && catalogUnavailableCard}
        {(route === 'dashboard' || route === 'admin') && !user && (
          <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-5">
            <BrandLogo variant="full" className="mx-auto" />
            <h1 className="font-display text-2xl font-bold text-[#0B1E36]">
              Sign in to access your SavvvnLab account
            </h1>
            <p className="text-sm text-slate-600">
              Use Google Sign-In to open your courses, referral links, wallet ledger, or administration console.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={authBusy}
                onClick={() => handleGoogleSignIn(route)}
                className="px-6 py-2.5 rounded-lg bg-[#0B1E36] hover:bg-[#132f53] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {authBusy && (
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                )}
                <span>{authBusy ? 'Signing in...' : 'Continue with Google'}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('home')}
                className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-[#0B1E36] cursor-pointer"
              >
                Back Home
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onSelectPackage={handleSelectPackage}
        packages={catalog?.packages || []}
        settings={catalog?.settings || fallbackSettings}
      />

      {inAppAuthModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => setInAppAuthModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0B1E36]">
                  Open in External Browser for Google Sign-In
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  You opened SavvvnLab inside the {browserEnv.browserLabel}. Google does not show your saved device accounts inside embedded app browsers and often displays an &ldquo;Email or phone&rdquo; screen or blocks login.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setInAppAuthModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-xs text-slate-700 space-y-1.5">
              <div className="font-semibold text-[#0B1E36]">Recommended for 1-Tap Google Account Chooser:</div>
              {browserEnv.chromeIntentUrl ? (
                <p>Tap <strong>Open in Chrome</strong> below to switch directly to Chrome with your SavvvnLab link.</p>
              ) : (
                <p>
                  Tap the <strong>&hellip;</strong> menu (or Share icon) and choose{' '}
                  <strong>Open in external browser</strong> / <strong>Open in Safari</strong>, or copy the link below.
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              {browserEnv.chromeIntentUrl && (
                <a
                  href={browserEnv.chromeIntentUrl}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#FF6B00] hover:bg-[#ea580c] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open in Chrome</span>
                </a>
              )}

              <button
                type="button"
                onClick={handleCopyExternalLink}
                className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                  browserEnv.chromeIntentUrl
                    ? 'border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1E36]'
                    : 'bg-[#FF6B00] hover:bg-[#ea580c] text-white'
                }`}
              >
                {copiedExternalUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>
                  {copiedExternalUrl
                    ? 'Link Copied! Paste in Chrome / Safari'
                    : browserEnv.chromeIntentUrl
                    ? 'Copy Website Link'
                    : 'Continue in External Browser (Copy Link)'}
                </span>
              </button>

              <button
                type="button"
                disabled={authBusy}
                onClick={() => executeGooglePopupSignIn(pendingDestinationRef.current)}
                className="w-full py-2 px-4 rounded-lg text-xs font-medium text-slate-600 hover:text-[#0B1E36] hover:bg-slate-100 cursor-pointer disabled:opacity-60"
              >
                {authBusy ? 'Trying Google Sign-In...' : 'Try Google Sign-In Here Anyway'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
