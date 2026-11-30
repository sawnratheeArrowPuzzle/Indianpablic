import React from 'react';
import { Mail, Phone, Youtube, Send, Instagram, Globe } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import type { PublicRoute } from './TopNav';
import { getSafeExternalUrl } from '../../lib/urlSafety';
import type { Package, PublicCatalogResponse } from '../../types/savvvn';

interface FooterProps {
  onNavigate: (route: PublicRoute) => void;
  onSelectPackage?: (pkg: Package) => void;
  packages?: Package[];
  settings?: PublicCatalogResponse['settings'] | null;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onSelectPackage,
  packages = [],
  settings,
}) => {
  const safeYoutube = getSafeExternalUrl(settings?.youtubeUrl);
  const safeTelegram = getSafeExternalUrl(settings?.telegramUrl);
  const safeInstagram = getSafeExternalUrl(settings?.instagramUrl);

  return (
    <footer className="bg-[#0B1530] text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
        {/* Column 1: Brand */}
        <div className="space-y-2.5">
          <div>
            <BrandLogo variant="footer" surface="dark" />
          </div>
          <p className="text-xs text-slate-300/90 tracking-wide">
            {settings?.tagline || 'Learn · Create · Grow'}
          </p>
        </div>

        {/* Column 2: Quick Links */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Platform</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Home
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                About Us
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Contact Us
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('faq')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                FAQ
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Help &amp; Support
              </button>
            </li>
          </ul>
        </div>

        {/* Column 3: Legal & Policies */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Policies</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('privacy')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('terms')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('refund-policy')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Refund Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('disclaimer')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Disclaimer
              </button>
            </li>
          </ul>
        </div>

        {/* Column 4: Dynamic Packages from Admin/Firestore */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Packages</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
            {packages.length > 0 ? (
              packages.slice(0, 5).map((pkg) => (
                <li key={pkg.id}>
                  <button
                    type="button"
                    onClick={() =>
                      onSelectPackage ? onSelectPackage(pkg) : onNavigate('packages')
                    }
                    className="hover:text-white transition-colors text-left cursor-pointer"
                  >
                    {pkg.name}
                  </button>
                </li>
              ))
            ) : (
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('packages')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  View Packages
                </button>
              </li>
            )}
          </ul>
        </div>

        {/* Column 5: Contact Us */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">Contact Us</h3>
          <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="break-all">
                {settings?.supportEmail || 'support@savvvnlab.in'}
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-mono-num">
                {settings?.supportPhone || '+91 98765 00000'}
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Copyright + Social Row */}
      <div className="border-t border-white/10 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} SavvvnLab. All rights reserved.</span>

          <div className="flex items-center gap-4 text-slate-300">
            {safeYoutube && (
              <a
                href={safeYoutube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="hover:text-white transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
            )}
            {safeTelegram && (
              <a
                href={safeTelegram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram"
                className="hover:text-white transition-colors"
              >
                <Send className="w-4 h-4" />
              </a>
            )}
            {safeInstagram && (
              <a
                href={safeInstagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="hover:text-white transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
            )}
            <button
              type="button"
              aria-label="Help and Support"
              onClick={() => onNavigate('support')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              <Globe className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
