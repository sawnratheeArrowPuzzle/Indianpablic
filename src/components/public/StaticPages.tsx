import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Eye,
  HelpCircle,
  Layers,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../services/api';
import type { PublicCatalogResponse, UserProfile } from '../../types/savvvn';
import type { PublicRoute } from '../common/TopNav';

export const AboutPage: React.FC<{
  catalog: PublicCatalogResponse;
  onNavigate: (r: PublicRoute) => void;
}> = ({ catalog, onNavigate }) => (
  <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
    {/* 1. About SavvvnLab */}
    <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
      <div className="text-xs font-semibold uppercase tracking-wider text-[#4F1CEB]">
        About {catalog.settings.siteName}
      </div>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1E36] tracking-tight">
        Practical Digital Skill Learning, Built Around Clarity
      </h1>
      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
        {catalog.settings.aboutSummary ||
          'SavvvnLab is a digital learning platform focused on structured skill packages in video editing, visual design, and content creation.'}
      </p>
    </section>

    {/* 2. Our Mission & 3. Our Vision */}
    <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4F1CEB] flex items-center justify-center">
          <Compass className="w-5 h-5" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#0B1E36]">Our Mission</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          To make practical digital and creative education straightforward, structured, and accessible through focused learning packages that learners can apply step by step at their own pace.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0D9488] flex items-center justify-center">
          <Eye className="w-5 h-5" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#0B1E36]">Our Vision</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          To build an honest, transparent digital learning environment where individuals develop real creative skills, track their progress clearly, and engage with a fair, verified partner system.
        </p>
      </div>
    </section>

    {/* 4. What We Offer & 5. Why Choose Us */}
    <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6B00] flex items-center justify-center">
          <Layers className="w-5 h-5" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#0B1E36]">What We Offer</h2>
        <ul className="space-y-2 text-sm text-slate-600 leading-relaxed list-disc list-inside">
          <li>Bundled multi-course learning packages covering video editing, visual design, and social growth workflows.</li>
          <li>Step-by-step recorded video lessons organized into clear modules.</li>
          <li>Optional verified partner referral tracking with transparent commission and wallet records.</li>
          <li>Direct account dashboard for courses, payment records, support tickets, and profile settings.</li>
        </ul>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#16A34A] flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#0B1E36]">Why Choose Us</h2>
        <ul className="space-y-2 text-sm text-slate-600 leading-relaxed list-disc list-inside">
          <li>Structured package bundles instead of disconnected single tutorials.</li>
          <li>Manual UPI transaction verification to prevent duplicate or fraudulent entries.</li>
          <li>Owner-isolated private dashboards with clear order, payment, and ledger history.</li>
          <li>Clear terms, privacy protection, and no unrealistic income claims.</li>
        </ul>
      </div>
    </section>

    {/* 6. Our Learning Platform */}
    <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#0B1E36] text-white flex items-center justify-center shrink-0">
          <BookOpen className="w-5 h-5" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#0B1E36]">Our Learning Platform</h2>
      </div>
      <p className="text-sm text-slate-600 leading-relaxed">
        Once your Google account is signed in and your package UPI payment is verified by an administrator, every included course unlocks inside your personal Member Dashboard. You can browse lessons cleanly on mobile phones, tablets, or desktop computers, watch course videos directly inside your course player, and reach our support team anytime you need help.
      </p>
    </section>

    {/* 7. Contact Information */}
    <section className="bg-[#0B1E36] text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
      <div className="space-y-2">
        <h2 className="font-display text-xl font-bold">Contact Information</h2>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-200">
          <span className="inline-flex items-center gap-2">
            <Mail className="w-4 h-4 text-teal-300 shrink-0" />
            <span>{catalog.settings.supportEmail}</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <Phone className="w-4 h-4 text-teal-300 shrink-0" />
            <span className="font-mono-num">{catalog.settings.supportPhone}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('packages')}
          className="px-5 py-2.5 rounded-lg bg-[#FF6B00] hover:bg-[#ea580c] text-white text-sm font-semibold cursor-pointer"
        >
          Explore Packages
        </button>
        <button
          type="button"
          onClick={() => onNavigate('contact')}
          className="px-5 py-2.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-semibold cursor-pointer"
        >
          Contact Us
        </button>
      </div>
    </section>
  </div>
);

export const ContactPage: React.FC<{ catalog: PublicCatalogResponse }> = ({ catalog }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.submitPublicContact({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setError(err?.message || 'Failed to send message');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
      <div className="md:col-span-5 space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#0B1E36] tracking-tight">Contact Us</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Questions about package enrollment, UPI payment verification, refund requests, or partner commissions? Reach out directly to our team.
        </p>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
          <div>
            <span className="text-xs text-slate-500 block">Official Support Email</span>
            <span className="font-medium text-[#0B1E36] break-all">{catalog.settings.supportEmail}</span>
          </div>
          <div>
            <span className="text-xs text-slate-500 block">Phone / WhatsApp</span>
            <span className="font-mono-num font-medium text-[#0B1E36]">{catalog.settings.supportPhone}</span>
          </div>
          <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
            Support inquiries are reviewed in order of receipt. For faster tracking on an existing order, sign in and include your Order ID or UTR reference.
          </div>
        </div>
      </div>

      <div className="md:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        {sent ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
            <h2 className="font-display text-lg font-bold text-[#0B1E36]">Inquiry Received</h2>
            <p className="text-sm text-slate-600">
              Your message has been logged in our support queue. Our team will respond shortly.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1E36] cursor-pointer"
            >
              Send Another Message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0D9488]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0D9488]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 rounded-lg bg-[#0B1E36] hover:bg-[#132f53] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export const SupportPage: React.FC<{
  user: UserProfile | null;
  settings?: PublicCatalogResponse['settings'] | null;
  onGoogleSignIn: () => Promise<void>;
  onNavigate: (r: PublicRoute) => void;
}> = ({ user, settings, onGoogleSignIn, onNavigate }) => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.createSupportTicket({ subject, message });
      setDone(true);
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setError(err?.message || 'Could not submit ticket');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-[#0B1E36] tracking-tight">
          Help &amp; Support Desk
        </h1>
        <p className="text-sm text-slate-600">
          Need assistance with a pending UPI payment, course unlock, refund review, or withdrawal? Raise a support ticket or review our payment verification guide below.
        </p>
      </div>

      {/* Clear Official Contact + Quick Policy Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#0D9488]">
            Official Support Contact
          </div>
          <div className="text-sm text-[#0B1E36] space-y-1.5">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="break-all">{settings?.supportEmail || 'support@savvvnlab.in'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-slate-500 shrink-0" />
              <span className="font-mono-num">{settings?.supportPhone || '+91 98765 00000'}</span>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#4F1CEB]">
            Helpful Guides &amp; Policies
          </div>
          <div className="flex flex-wrap gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onNavigate('faq')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#0B1E36] text-xs font-semibold text-[#0B1E36] cursor-pointer"
            >
              Read FAQ
            </button>
            <button
              type="button"
              onClick={() => onNavigate('refund-policy')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#0B1E36] text-xs font-semibold text-[#0B1E36] cursor-pointer"
            >
              Refund Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('disclaimer')}
              className="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#0B1E36] text-xs font-semibold text-[#0B1E36] cursor-pointer"
            >
              Disclaimer
            </button>
          </div>
        </div>
      </div>

      {/* Clear Payment Status Guide */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0B1E36]">
          <Clock className="w-4 h-4 text-[#0D9488]" />
          <span>UPI Payment &amp; Verification Status Guide</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-semibold text-[#0B1E36]">1. Awaiting Payment</div>
            <p className="text-slate-600">Order created. Complete the UPI transfer and submit your UTR plus screenshot.</p>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-1">
            <div className="font-semibold text-amber-800">2. Pending Verification</div>
            <p className="text-amber-900/80">Your UTR proof is queued for administrator check against settled UPI records.</p>
          </div>
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 space-y-1">
            <div className="font-semibold text-emerald-800">3. Paid / Unlocked</div>
            <p className="text-emerald-900/80">Payment confirmed. All mapped package courses unlock immediately in My Courses.</p>
          </div>
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 space-y-1">
            <div className="font-semibold text-red-800">4. Rejected / Refunded</div>
            <p className="text-red-900/80">Transaction could not be matched or was refunded. Check admin note in My Payments.</p>
          </div>
        </div>
      </div>

      {/* Support Ticket Form */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        {!user ? (
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#0B1E36]">Raise a Support Ticket</h2>
            <p className="text-sm text-slate-700">
              Sign in with Google to raise a tracked member support ticket linked to your account, or use the public contact form.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onGoogleSignIn()}
                className="px-5 py-2.5 rounded-lg bg-[#0B1E36] text-white text-sm font-semibold cursor-pointer"
              >
                Sign In with Google
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-[#0B1E36] cursor-pointer"
              >
                Open Public Contact Form
              </button>
            </div>
          </div>
        ) : done ? (
          <div className="py-6 space-y-3">
            <div className="text-base font-semibold text-[#16A34A]">Support Ticket Created</div>
            <p className="text-sm text-slate-600">
              You can track replies directly inside your Member Dashboard &rarr; Support section.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="px-5 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-semibold cursor-pointer"
            >
              Open Dashboard
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-xs text-slate-500">Signed in as {user.email}</div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Ticket Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Payment verification check for Order ORD-..."
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Details</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0D9488]"
              />
            </div>
            {error && <div className="text-xs text-red-700">{error}</div>}
            <button
              type="submit"
              disabled={busy}
              className="px-6 py-2.5 rounded-lg bg-[#0B1E36] text-white text-sm font-semibold cursor-pointer"
            >
              {busy ? 'Submitting...' : 'Submit Ticket'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

const FAQ_ITEMS = [
  {
    q: 'How are courses unlocked after payment?',
    a: 'After paying via UPI and submitting your UTR reference plus screenshot, an administrator verifies the transaction. Once approved, the package and all mapped courses unlock immediately in your My Courses section.',
  },
  {
    q: 'Can I buy a single course without a package?',
    a: 'No. SavvvnLab offers structured multi-course packages so every learner gets complete, cohesive skill tracks rather than isolated fragments.',
  },
  {
    q: 'How can I check my UTR or payment verification status?',
    a: 'Open your Member Dashboard and click My Payments to view every submitted UTR reference, amount, current status (Pending, Approved, or Rejected), and any administrator notes.',
  },
  {
    q: 'How do referral commissions and wallet payouts work?',
    a: 'When someone enrolls through your referral link and their UPI payment is verified, a commission entry is recorded under your account. Once approved, it credits to your available wallet balance for UPI withdrawal within configured minimum and maximum limits.',
  },
  {
    q: 'What happens if a payment UTR is invalid or duplicate?',
    a: 'Duplicate UTR submissions are automatically blocked. If a transaction cannot be matched, an administrator rejects the submission with a reason and no package or commission is credited.',
  },
  {
    q: 'What is the refund and cancellation policy?',
    a: 'Because digital packages unlock online course access upon verification, verified orders are generally non-refundable unless a duplicate charge or verified technical/payment error occurred. Approved refunds revoke package access and reverse linked referral commissions.',
  },
  {
    q: 'Can I update or delete my account data?',
    a: 'Yes. Inside My Profile in your Member Dashboard you can customize your 3D avatar, update your payout UPI details, sign out securely, or permanently delete your account profile.',
  },
];

export const FaqPage: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#4F1CEB]">
          <HelpCircle className="w-4 h-4" />
          <span>Answers</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#0B1E36] tracking-tight">
          Frequently Asked Questions
        </h1>
      </div>
      <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-xl">
        {FAQ_ITEMS.map((item, idx) => (
          <div key={idx} className="p-5">
            <button
              type="button"
              onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
              className="w-full flex items-center justify-between gap-4 text-left font-display font-semibold text-[#0B1E36] cursor-pointer"
            >
              <span>{item.q}</span>
              <ChevronDown
                className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                  openIndex === idx ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openIndex === idx && (
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">{item.a}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const TermsPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
    <h1 className="font-display text-3xl font-bold text-[#0B1E36] tracking-tight">
      Terms &amp; Conditions
    </h1>
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
      <p>
        1. Enrollment &amp; Access: SavvvnLab learning packages grant personal, non-transferable digital access to the courses mapped to your purchased tier once UPI payment is verified by an administrator.
      </p>
      <p>
        2. Payment Verification: Uploading a payment screenshot or UTR does not grant automatic access. Access is provisioned strictly after manual verification of the settled UPI transaction against the exact package amount.
      </p>
      <p>
        3. Educational Purpose &amp; No Guarantees: Courses provide structured skill training. SavvvnLab does not promise guaranteed earnings, employment, or fixed income from completing courses or participating in the referral program.
      </p>
      <p>
        4. Partner Commissions &amp; Reversals: Referral commissions apply only to verified, non-refunded package sales attributed to active sponsors. Self-referrals and duplicate UTRs are prohibited. Refunded or cancelled orders result in automatic commission reversal and course access revocation.
      </p>
      <p>
        5. Withdrawals: Withdrawal requests are subject to available verified wallet balance and minimum/maximum thresholds configured by SavvvnLab administration.
      </p>
      <p>
        6. Account Integrity: Account sharing, automated scraping of lesson links, or abusive behavior may result in account suspension.
      </p>
    </div>
  </div>
);

export const PrivacyPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-4">
    <h1 className="font-display text-3xl font-bold text-[#0B1E36] tracking-tight">
      Privacy Policy
    </h1>
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
      <p>
        1. Account Information: SavvvnLab uses Google Sign-In via Firebase Authentication to verify your identity and secure member accounts. We store your name, verified email address, Unique User ID, optional phone number, payout UPI handle, and customizable 3D avatar configuration solely for platform delivery and payouts.
      </p>
      <p>
        2. No Mandatory Personal Photo Upload: Members use customizable 3D profile avatars rather than uploading personal profile photographs.
      </p>
      <p>
        3. Financial &amp; Transaction Records: Order history, UPI reference numbers (UTRs), payment screenshots, and wallet ledger entries are retained for transaction verification, duplicate prevention, and audit transparency.
      </p>
      <p>
        4. Strict Data Isolation: Personal profile details, private UTR submissions, wallet balances, commission history, withdrawal history, and support tickets are accessible only to the signed-in account owner and authorized SavvvnLab administrators.
      </p>
      <p>
        5. Account Deletion: Members may delete their account profile anytime from My Profile inside the Member Dashboard. Personal profile data, notifications, and support tickets are removed while anonymized financial audit records remain intact where required for ledger integrity.
      </p>
    </div>
  </div>
);

export const RefundPolicyPage: React.FC<{
  settings?: PublicCatalogResponse['settings'] | null;
  onNavigate: (r: PublicRoute) => void;
}> = ({ settings, onNavigate }) => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-5">
    <h1 className="font-display text-3xl font-bold text-[#0B1E36] tracking-tight">
      Refund &amp; Cancellation Policy
    </h1>
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
      <p>
        1. Order Cancellation Before Verification: If you created a pending order by mistake and have not yet completed the UPI transfer, no funds are charged and you may simply leave the unpaid order without submitting a UTR.
      </p>
      <p>
        2. Digital Course Packages: Because SavvvnLab provides immediate digital access to structured video courses upon payment approval, verified orders are generally non-refundable once course access has been unlocked.
      </p>
      <p>
        3. Eligible Refund Cases: A refund or payment adjustment may be approved by an administrator in verified cases such as duplicate UPI transfers for the same package, incorrect excess transfer amounts, or technical payment discrepancies verified against bank/UPI settlement logs.
      </p>
      <p>
        4. Effect of an Approved Refund: When an order is marked Refunded by an administrator, access to the associated package courses is automatically revoked and any linked referral commission is reversed from the sponsor ledger.
      </p>
      <p>
        5. How to Request a Review: Submit a request within 7 days of transaction via our Support Desk or email{' '}
        <strong className="text-[#0B1E36]">{settings?.supportEmail || 'support@savvvnlab.in'}</strong>{' '}
        with your Order ID, 12-digit UTR number, and payment screenshot.
      </p>
      <div className="pt-2">
        <button
          type="button"
          onClick={() => onNavigate('support')}
          className="px-5 py-2.5 rounded-lg bg-[#0B1E36] hover:bg-[#132f53] text-white text-xs font-semibold cursor-pointer"
        >
          Contact Support for Payment / Refund Review
        </button>
      </div>
    </div>
  </div>
);

export const DisclaimerPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-5">
    <h1 className="font-display text-3xl font-bold text-[#0B1E36] tracking-tight">
      Platform Disclaimer
    </h1>
    <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 text-sm text-slate-600 leading-relaxed">
      <p>
        1. Educational Content Only: All SavvvnLab courses, lessons, and skill packages are designed purely for educational and skill-development purposes in creative fields such as video editing, visual design, and digital content creation.
      </p>
      <p>
        2. No Guaranteed Earnings or Outcomes: SavvvnLab makes no promises, claims, or guarantees regarding specific financial income, client acquisitions, employment, or social media growth. Individual results depend solely on personal effort, practice, consistency, and market conditions.
      </p>
      <p>
        3. Referral Program Transparency: Partner commissions are earned only on genuine, manually verified package enrollments completed through your referral link under published package rates. Referral participation is completely optional and not an employment relationship.
      </p>
      <p>
        4. External Video &amp; Tool Links: Course lessons and community channels may link to external educational platforms or tools such as YouTube. SavvvnLab is not responsible for the availability or independent policies of external third-party platforms.
      </p>
    </div>
  </div>
);
