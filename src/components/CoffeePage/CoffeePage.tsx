import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Coffee,
  Copy,
  CreditCard,
  ExternalLink,
  Heart,
  HelpCircle,
  Lock,
  Mail,
  MoreHorizontal,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { projects } from '../../data/projects';
import { GitHubIcon, LinkedInIcon } from '../Contact/BrandIcons';
import styles from './CoffeePage.module.css';

type Currency = 'INR' | 'USD';

type Supporter = {
  id: string;
  name: string;
  count: number;
  amount: number;
  currency: Currency;
  monthly: boolean;
  message: string;
  videoUrl?: string;
  createdAt: number;
  likes: number;
  likedByMe?: boolean;
};

type CoffeePost = {
  id: string;
  category: string;
  badge: string;
  title: string;
  description: string;
  tags: string[];
  url: string;
  actionLabel: string;
};

const MEDIUM_POSTS: CoffeePost[] = [
  {
    id: 'medium-ai-software-designers',
    category: 'Writing',
    badge: 'MEDIUM ARTICLE',
    title: 'Software Designers Are Being Replaced by AI. This Time, It Will Be Different.',
    description:
      'An essay on Medium exploring how AI is reshaping software design workflows and why this shift feels fundamentally different.',
    tags: ['Medium', 'AI', 'Software Design', 'Essay'],
    url: 'https://medium.com/@jaishak/software-designers-are-being-replaced-by-ai-this-time-it-will-be-different-f4576f54f112?sharedUserId=jaishak',
    actionLabel: 'Read',
  },
];

const ALL_COFFEE_POSTS: CoffeePost[] = [
  ...MEDIUM_POSTS,
  ...projects.map((project): CoffeePost => ({
    id: project.id,
    category: project.category,
    badge: `BUILD #${project.number}`,
    title: project.title,
    description: project.description,
    tags: project.technologies.slice(0, 5),
    url:
      project.id === 'fsociety'
        ? 'https://fsociety-63.vercel.app/'
        : project.live ?? project.github ?? '#projects',
    actionLabel: 'Explore',
  })),
];

const PRESET_COUNTS = [1, 3, 5, 10, 20] as const;
const PRICE_PER_COFFEE: Record<Currency, number> = {
  INR: 280,
  USD: 5,
};
const CURRENCY_SYMBOL: Record<Currency, string> = {
  INR: '₹',
  USD: '$',
};
const MAX_MESSAGE_LEN = 280;
const SUPPORTERS_STORAGE_KEY = 'jaishak_coffee_supporters_v1';
const POST_LIKES_STORAGE_KEY = 'jaishak_coffee_post_likes_v1';

// Your verified Google Pay UPI ID & payee name (pulled from GitHub).
const OWNER_UPI_ID = 'jaishak1219@okicici';
const OWNER_PAYEE_NAME = 'Jaishak J';
const USD_TO_INR_RATE = 84;

// Optional: paste a hosted Stripe Payment Link / Razorpay.me URL here to enable Card / Link checkout.
// (Never collect raw card numbers directly in a static frontend.)
const EXTERNAL_CARD_PAYMENT_LINK = '';

const UPI_APPS = [
  { id: 'gpay', name: 'Google Pay', scheme: 'tez://upi/pay', color: '#4285F4' },
  { id: 'phonepe', name: 'PhonePe', scheme: 'phonepe://pay', color: '#5F259F' },
  { id: 'paytm', name: 'Paytm', scheme: 'paytmmp://pay', color: '#00BAF2' },
  { id: 'bhim', name: 'Any UPI App', scheme: 'upi://pay', color: '#F56E0F' },
] as const;

function buildUpiUrl(scheme: string, amountInr: number, note: string): string {
  const safeNote = note.replace(/[^a-zA-Z0-9 ]/g, '').trim().slice(0, 48) || 'Coffee support for Jaishak';
  const params = new URLSearchParams({
    pa: OWNER_UPI_ID,
    pn: OWNER_PAYEE_NAME,
    am: amountInr.toFixed(2),
    cu: 'INR',
    tn: safeNote,
  });
  return `${scheme}?${params.toString()}`;
}

function formatMoney(amount: number, currency: Currency): string {
  return `${CURRENCY_SYMBOL[currency]}${amount.toLocaleString(currency === 'INR' ? 'en-IN' : 'en-US')}`;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function isValidUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function CoffeePage() {
  const [activeTab, setActiveTab] = useState<'home' | 'posts'>('home');
  const [currency, setCurrency] = useState<Currency>('INR');
  const [count, setCount] = useState<number>(1);
  const [customCount, setCustomCount] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [showVideoInput, setShowVideoInput] = useState<boolean>(false);
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [monthly, setMonthly] = useState<boolean>(false);

  // Interactive popovers / menus / modal
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [infoTip, setInfoTip] = useState<'support' | 'monthly' | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [cardModalOpen, setCardModalOpen] = useState<boolean>(false);
  const [checkoutDone, setCheckoutDone] = useState<boolean>(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);

  // Persisted supporters list
  const [supporters, setSupporters] = useState<Supporter[]>(() => {
    try {
      const raw = localStorage.getItem(SUPPORTERS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Supporter[]) : [];
    } catch {
      return [];
    }
  });

  // Posts tab state
  const [postFilter, setPostFilter] = useState<string>('All');
  const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(POST_LIKES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  const menuRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (text: string) => {
    setToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    try {
      localStorage.setItem(SUPPORTERS_STORAGE_KEY, JSON.stringify(supporters));
    } catch {
      // Ignore storage quota errors
    }
  }, [supporters]);

  useEffect(() => {
    try {
      localStorage.setItem(POST_LIKES_STORAGE_KEY, JSON.stringify(likedPosts));
    } catch {
      // Ignore storage quota errors
    }
  }, [likedPosts]);

  // Close menus/tooltips/modal on Escape or outside click
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setInfoTip(null);
        if (cardModalOpen) setCardModalOpen(false);
        else if (modalOpen) setModalOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [modalOpen, cardModalOpen]);

  const effectiveCount = useMemo(() => {
    const parsed = parseInt(customCount, 10);
    if (customCount.trim() !== '' && !Number.isNaN(parsed)) {
      return Math.min(100, Math.max(1, parsed));
    }
    return count;
  }, [count, customCount]);

  const totalAmount = effectiveCount * PRICE_PER_COFFEE[currency];
  const amountInInr = currency === 'INR' ? totalAmount : totalAmount * USD_TO_INR_RATE;
  const totalCoffees = supporters.reduce((acc, item) => acc + item.count, 0);

  const upiNote = useMemo(() => {
    const label = `${effectiveCount} coffee${effectiveCount > 1 ? 's' : ''}`;
    const from = name.trim() ? ` from ${name.trim()}` : '';
    return `${label}${from}`;
  }, [effectiveCount, name]);

  const universalUpiUrl = useMemo(
    () => buildUpiUrl('upi://pay', amountInInr, upiNote),
    [amountInInr, upiNote]
  );

  // Generate crisp client-side UPI QR code whenever the modal is open
  useEffect(() => {
    if (!modalOpen || checkoutDone) return;
    let active = true;
    QRCode.toDataURL(universalUpiUrl, {
      width: 312,
      margin: 1,
      color: { dark: '#0D0D11', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [modalOpen, checkoutDone, universalUpiUrl]);

  const postCategories = useMemo(
    () => ['All', ...Array.from(new Set(ALL_COFFEE_POSTS.map((p) => p.category)))],
    []
  );

  const filteredPosts = useMemo(
    () =>
      postFilter === 'All'
        ? ALL_COFFEE_POSTS
        : ALL_COFFEE_POSTS.filter((p) => p.category === postFilter),
    [postFilter]
  );

  const handleCopyLink = async (url = window.location.href, label = 'Link copied to clipboard') => {
    try {
      await navigator.clipboard.writeText(url);
      showToast(label);
    } catch {
      showToast('Copy failed — copy URL from address bar');
    }
    setMenuOpen(false);
  };

  const handleShare = async (title = 'Buy Jaishak J a coffee', url = window.location.href) => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User cancelled or share unavailable — fallback to copy
      }
    }
    handleCopyLink(url, 'Page link copied to clipboard');
  };

  const handleOpenSupport = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedVideo = videoUrl.trim();
    if (showVideoInput && trimmedVideo && !isValidUrl(trimmedVideo)) {
      showToast('Enter a valid http(s) video URL or clear it');
      return;
    }
    setCheckoutDone(false);
    setModalOpen(true);
  };

  const handleConfirmSupport = () => {
    const entry: Supporter = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim() || 'Someone',
      count: effectiveCount,
      amount: totalAmount,
      currency,
      monthly,
      message: message.trim(),
      videoUrl: showVideoInput && videoUrl.trim() && isValidUrl(videoUrl.trim())
        ? videoUrl.trim()
        : undefined,
      createdAt: Date.now(),
      likes: 0,
    };

    setSupporters((prev) => [entry, ...prev]);
    setCheckoutDone(true);
    setName('');
    setMessage('');
    setVideoUrl('');
    setShowVideoInput(false);
    setCustomCount('');
    showToast(`Thank you for ${effectiveCount} coffee${effectiveCount > 1 ? 's' : ''}!`);
  };

  const toggleSupporterLike = (id: string) => {
    setSupporters((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextLiked = !item.likedByMe;
        return {
          ...item,
          likedByMe: nextLiked,
          likes: Math.max(0, item.likes + (nextLiked ? 1 : -1)),
        };
      })
    );
  };

  const removeSupporter = (id: string) => {
    setSupporters((prev) => prev.filter((item) => item.id !== id));
    showToast('Supporter note removed');
  };

  const togglePostLike = (id: string) => {
    setLikedPosts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <main id="coffee-content" className={styles.page}>
      <div className={styles.container}>
        {/* Top bar */}
        <div className={styles.topBar}>
          <a href="#home" className={styles.backLink} data-cursor-hover>
            <ArrowLeft size={14} aria-hidden="true" />
            Portfolio
          </a>

          <div className={styles.currencySwitch} role="group" aria-label="Currency selector">
            {(['INR', 'USD'] as Currency[]).map((code) => (
              <button
                key={code}
                type="button"
                className={`${styles.currencyBtn} ${currency === code ? styles.currencyBtnActive : ''}`}
                aria-pressed={currency === code}
                onClick={() => setCurrency(code)}
              >
                {CURRENCY_SYMBOL[code]} {code}
              </button>
            ))}
          </div>
        </div>

        {/* Profile Header Card */}
        <section className={styles.profileCard} aria-label="Creator profile">
          <div className={styles.banner}>
            <img
              src="/assets/bg.gif"
              alt=""
              aria-hidden="true"
              className={styles.bannerGif}
              loading="eager"
              decoding="async"
            />
            <div className={styles.bannerOverlay} aria-hidden="true" />
            <span className={styles.bannerTag}>SUPPORT // OPEN SOURCE &amp; AI</span>
          </div>

          <div className={styles.profileBody}>
            <div className={styles.profileActions}>
              <div className={styles.menuWrap} ref={menuRef}>
                <button
                  type="button"
                  className={styles.iconAction}
                  aria-label="More options"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  onClick={() => setMenuOpen((v) => !v)}
                >
                  <MoreHorizontal size={18} aria-hidden="true" />
                </button>
                {menuOpen && (
                  <div className={styles.dropdownMenu} role="menu">
                    <button
                      type="button"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => handleCopyLink()}
                    >
                      <Copy size={14} aria-hidden="true" />
                      Copy page link
                    </button>
                    <button
                      type="button"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => handleCopyLink(OWNER_UPI_ID, 'UPI ID copied')}
                    >
                      <Coffee size={14} aria-hidden="true" />
                      Copy UPI ID
                    </button>
                    <a
                      href="mailto:jaishak.dev@gmail.com"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <Mail size={14} aria-hidden="true" />
                      Email Jaishak
                    </a>
                    <a
                      href="https://github.com/jaishakj"
                      target="_blank"
                      rel="noreferrer"
                      className={styles.menuItem}
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                    >
                      <GitHubIcon width={14} height={14} />
                      View GitHub
                    </a>
                  </div>
                )}
              </div>

              <button
                type="button"
                className={styles.iconAction}
                aria-label="Share this page"
                onClick={() => handleShare()}
              >
                <Share2 size={16} aria-hidden="true" />
              </button>
            </div>

            <div className={styles.avatarWrap}>
              <img
                src="/assets/anime2.png"
                alt="Jaishak J avatar"
                className={styles.avatar}
                width={96}
                height={96}
              />
            </div>

            <div className={styles.nameRow}>
              <h1 className={styles.name}>Jaishak J</h1>
              <span className={styles.badgeDot} title="Verified creator" aria-label="Verified creator">
                <Coffee size={13} aria-hidden="true" />
              </span>
            </div>
            <p className={styles.subtitle}>@jaishakj · AI Engineering &amp; Creative Systems</p>
          </div>

          <div className={styles.tabs} role="tablist" aria-label="Page sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'home'}
              className={`${styles.tab} ${activeTab === 'home' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('home')}
            >
              Home
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'posts'}
              className={`${styles.tab} ${activeTab === 'posts' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('posts')}
            >
              Posts
              <span className={styles.tabCount}>{ALL_COFFEE_POSTS.length}</span>
            </button>
          </div>
        </section>

        {activeTab === 'home' ? (
          <>
            {/* Buy a Coffee Form Card */}
            <form className={styles.card} onSubmit={handleOpenSupport}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitleRow}>
                  <h2 className={styles.cardTitle}>Buy Jaishak J a coffee</h2>
                  <div className={styles.tooltipWrap}>
                    <button
                      type="button"
                      className={styles.infoBtn}
                      aria-label="What does buying a coffee support?"
                      aria-expanded={infoTip === 'support'}
                      onClick={() => setInfoTip((t) => (t === 'support' ? null : 'support'))}
                    >
                      <HelpCircle size={13} aria-hidden="true" />
                    </button>
                    {infoTip === 'support' && (
                      <div className={styles.tooltipPopover} role="tooltip">
                        Support goes directly toward server hosting, GPU inference experiments,
                        and open-source AI &amp; simulation projects.
                      </div>
                    )}
                  </div>
                </div>
                {totalCoffees > 0 && (
                  <span className={styles.coffeeCountBadge}>
                    <Coffee size={12} aria-hidden="true" />
                    {totalCoffees} received
                  </span>
                )}
              </div>

              {/* Coffee Count Selector */}
              <div className={styles.selectorBox}>
                <div className={styles.coffeeBrand}>
                  <span className={styles.coffeeCup} aria-hidden="true">
                    <Coffee size={18} />
                  </span>
                  <span>×</span>
                </div>

                <div className={styles.amountGroup} role="group" aria-label="Number of coffees">
                  {PRESET_COUNTS.map((preset) => {
                    const isActive = customCount.trim() === '' && count === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        className={`${styles.amountPill} ${isActive ? styles.amountPillActive : ''}`}
                        aria-pressed={isActive}
                        onClick={() => {
                          setCount(preset);
                          setCustomCount('');
                        }}
                      >
                        {preset}
                      </button>
                    );
                  })}
                  <input
                    type="number"
                    min={1}
                    max={100}
                    inputMode="numeric"
                    aria-label="Custom number of coffees"
                    placeholder="+"
                    value={customCount}
                    onChange={(e) => setCustomCount(e.target.value)}
                    className={styles.customInput}
                  />
                </div>
              </div>

              {/* Supporter Name */}
              <div className={styles.field}>
                <input
                  type="text"
                  maxLength={60}
                  placeholder="Name or @yoursocial"
                  aria-label="Name or social handle"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={styles.input}
                />
              </div>

              {/* Message Textarea + Video Toggle */}
              <div className={styles.field}>
                <textarea
                  maxLength={MAX_MESSAGE_LEN}
                  placeholder="Say something nice..."
                  aria-label="Support message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className={styles.textarea}
                />
                <div className={styles.textareaFooter}>
                  <span className={styles.charCount}>
                    {message.length}/{MAX_MESSAGE_LEN}
                  </span>
                  <button
                    type="button"
                    className={`${styles.videoToggleBtn} ${showVideoInput ? styles.videoToggleBtnActive : ''}`}
                    aria-label={showVideoInput ? 'Hide video message link' : 'Attach a video message link'}
                    aria-pressed={showVideoInput}
                    title="Attach a video message link"
                    onClick={() => setShowVideoInput((v) => !v)}
                  >
                    <Video size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {showVideoInput && (
                <div className={styles.videoFieldRow}>
                  <input
                    type="url"
                    placeholder="Paste a video note URL (Loom, YouTube, etc.)"
                    aria-label="Video message URL"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    className={styles.input}
                  />
                  <button
                    type="button"
                    className={styles.clearBtn}
                    aria-label="Remove video link"
                    onClick={() => {
                      setVideoUrl('');
                      setShowVideoInput(false);
                    }}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Monthly Toggle */}
              <div className={styles.monthlyRow}>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={monthly}
                    onChange={(e) => setMonthly(e.target.checked)}
                    className={styles.checkbox}
                  />
                  Make this monthly
                </label>
                <div className={styles.tooltipWrap}>
                  <button
                    type="button"
                    className={styles.infoBtn}
                    aria-label="About monthly support"
                    aria-expanded={infoTip === 'monthly'}
                    onClick={() => setInfoTip((t) => (t === 'monthly' ? null : 'monthly'))}
                  >
                    <HelpCircle size={13} aria-hidden="true" />
                  </button>
                  {infoTip === 'monthly' && (
                    <div className={styles.tooltipPopover} role="tooltip">
                      Mark your pledge as monthly to support ongoing open-source work every month.
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <button type="submit" className={styles.supportBtn} data-cursor-hover>
                Support {formatMoney(totalAmount, currency)}
                {monthly ? ' / month' : ''}
              </button>
              <p className={styles.unitHint}>
                {formatMoney(PRICE_PER_COFFEE[currency], currency)} per coffee · {effectiveCount} selected
              </p>
            </form>

            {/* Recent Supporters Card */}
            <section className={styles.card} aria-labelledby="supporters-heading">
              <div className={styles.cardHeader}>
                <h2 id="supporters-heading" className={styles.cardTitle}>
                  Recent supporters
                </h2>
                {supporters.length > 0 && (
                  <span className={styles.supporterMeta}>{supporters.length} total</span>
                )}
              </div>

              {supporters.length === 0 ? (
                <div className={styles.emptyState}>
                  <Heart size={20} fill="currentColor" className={styles.emptyHeart} aria-hidden="true" />
                  <p className={styles.emptyText}>Be the first one to support Jaishak J.</p>
                </div>
              ) : (
                <div className={styles.supporterList}>
                  {supporters.map((item) => (
                    <article key={item.id} className={styles.supporterItem}>
                      <div className={styles.supporterAvatar} aria-hidden="true">
                        {item.name.charAt(0).toUpperCase()}
                      </div>
                      <div className={styles.supporterBody}>
                        <div className={styles.supporterTop}>
                          <span className={styles.supporterName}>{item.name}</span>
                          <span className={styles.supporterMeta}>
                            bought {item.count} coffee{item.count > 1 ? 's' : ''} ·{' '}
                            {formatMoney(item.amount, item.currency)}
                          </span>
                          {item.monthly && <span className={styles.monthlyTag}>Monthly</span>}
                          <span className={styles.supporterMeta}>· {formatRelativeTime(item.createdAt)}</span>
                        </div>
                        {item.message && <p className={styles.supporterMsg}>{item.message}</p>}
                        <div className={styles.supporterActions}>
                          <button
                            type="button"
                            className={`${styles.inlineAction} ${item.likedByMe ? styles.inlineActionLiked : ''}`}
                            aria-pressed={Boolean(item.likedByMe)}
                            onClick={() => toggleSupporterLike(item.id)}
                          >
                            <Heart
                              size={13}
                              fill={item.likedByMe ? 'currentColor' : 'none'}
                              aria-hidden="true"
                            />
                            {item.likes > 0 ? item.likes : 'Heart'}
                          </button>
                          {item.videoUrl && (
                            <a
                              href={item.videoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={styles.inlineAction}
                            >
                              <Video size={13} aria-hidden="true" />
                              Watch video
                              <ExternalLink size={11} aria-hidden="true" />
                            </a>
                          )}
                          <button
                            type="button"
                            className={styles.inlineAction}
                            aria-label={`Remove note from ${item.name}`}
                            onClick={() => removeSupporter(item.id)}
                          >
                            <Trash2 size={12} aria-hidden="true" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* About Card */}
            <section className={styles.card} aria-labelledby="about-heading">
              <h2 id="about-heading" className={styles.cardTitle}>
                About Jaishak J
              </h2>
              <p className={styles.aboutText}>
                I build applied AI pipelines, retrieval-augmented generation systems, numerical
                simulations, and full-stack software out of Chennai, India. Every coffee helps keep
                the side projects online, fuels late-night debugging, and supports open-source work.
              </p>
              <div className={styles.aboutLinks}>
                <a
                  href="https://github.com/jaishakj"
                  target="_blank"
                  rel="noreferrer"
                  className={styles.aboutChip}
                >
                  <GitHubIcon width={14} height={14} /> GitHub
                </a>
                <a
                  href="https://www.linkedin.com/in/jaishakj"
                  target="_blank"
                  rel="noreferrer"
                  className={styles.aboutChip}
                >
                  <LinkedInIcon width={14} height={14} /> LinkedIn
                </a>
                <a href="mailto:jaishak.dev@gmail.com" className={styles.aboutChip}>
                  <Mail size={14} aria-hidden="true" /> Email
                </a>
                <a href="#resume" className={styles.aboutChip}>
                  Résumé <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </div>
            </section>
          </>
        ) : (
          /* Posts Tab */
          <>
            <div className={styles.filterRow} role="group" aria-label="Filter posts by category">
              {postCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`${styles.filterPill} ${postFilter === cat ? styles.filterPillActive : ''}`}
                  aria-pressed={postFilter === cat}
                  onClick={() => setPostFilter(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className={styles.postList}>
              {filteredPosts.map((post) => {
                const liked = Boolean(likedPosts[post.id]);
                const isExternal = post.url.startsWith('http');
                return (
                  <article key={post.id} className={styles.postCard}>
                    <div className={styles.postMeta}>
                      <span className={styles.postCat}>{post.category}</span>
                      <span>{post.badge}</span>
                    </div>
                    <h3 className={styles.postTitle}>
                      <a
                        href={post.url}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noreferrer' : undefined}
                        className={styles.postTitleLink}
                      >
                        <span>{post.title}</span>
                        <ArrowUpRight
                          size={15}
                          className={styles.postTitleIcon}
                          aria-hidden="true"
                        />
                      </a>
                    </h3>
                    <p className={styles.postExcerpt}>{post.description}</p>
                    <div className={styles.postTech}>
                      {post.tags.map((tag) => (
                        <span key={tag} className="tag">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className={styles.postFooter}>
                      <div className={styles.postActions}>
                        <button
                          type="button"
                          className={`${styles.inlineAction} ${liked ? styles.inlineActionLiked : ''}`}
                          aria-pressed={liked}
                          onClick={() => togglePostLike(post.id)}
                        >
                          <Heart
                            size={14}
                            fill={liked ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                          {liked ? 'Liked' : 'Like'}
                        </button>
                        <button
                          type="button"
                          className={styles.inlineAction}
                          onClick={() => handleShare(post.title, post.url)}
                        >
                          <Share2 size={14} aria-hidden="true" />
                          Share
                        </button>
                      </div>
                      <a
                        href={post.url}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noreferrer' : undefined}
                        className={styles.aboutChip}
                      >
                        {post.actionLabel} <ArrowUpRight size={13} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Confirmation / Direct UPI Checkout Modal */}
      {modalOpen && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalAvatarWrap}>
              <img
                src="/assets/anime2.png"
                alt="Jaishak J"
                className={styles.modalAvatar}
                width={68}
                height={68}
              />
            </div>

            {!checkoutDone ? (
              <>
                <div className={styles.modalHeader}>
                  <button
                    type="button"
                    className={styles.modalClose}
                    aria-label="Close modal"
                    onClick={() => setModalOpen(false)}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                  <h2 id="checkout-title" className={styles.modalTitle}>
                    Support {OWNER_PAYEE_NAME}
                  </h2>
                  <p className={styles.modalSub}>
                    You&apos;ll pay{' '}
                    <strong>
                      {formatMoney(totalAmount, currency)}
                      {monthly ? ' / month' : ''}
                    </strong>
                    {currency === 'USD' && ` (≈ ₹${amountInInr.toLocaleString('en-IN')} via UPI)`}
                  </p>
                </div>

                {/* Primary Direct UPI Launch Button */}
                <a
                  href={universalUpiUrl}
                  className={styles.upiPrimaryBtn}
                  onClick={() => showToast(`Opening UPI app for ₹${amountInInr.toLocaleString('en-IN')}…`)}
                >
                  <Smartphone size={17} aria-hidden="true" />
                  Pay ₹{amountInInr.toLocaleString('en-IN')} securely with UPI
                </a>

                {/* Pay with Credit Card button -> opens dedicated secure card modal */}
                <button
                  type="button"
                  className={styles.cardLinkBtn}
                  onClick={() => {
                    setModalOpen(false);
                    setCardModalOpen(true);
                  }}
                >
                  <CreditCard size={16} aria-hidden="true" />
                  Pay with Credit Card
                  <ArrowUpRight size={14} aria-hidden="true" />
                </button>

                <div className={styles.modalDivider}>OR CHOOSE YOUR UPI APP</div>

                {/* Preferred App Direct Deep Links */}
                <div className={styles.appGrid}>
                  {UPI_APPS.map((app) => (
                    <a
                      key={app.id}
                      href={buildUpiUrl(app.scheme, amountInInr, upiNote)}
                      className={styles.appBtn}
                      onClick={() => showToast(`Launching ${app.name}…`)}
                    >
                      <span className={styles.appBtnLabel}>
                        <span
                          className={styles.appBtnDot}
                          style={{ backgroundColor: app.color }}
                          aria-hidden="true"
                        />
                        {app.name}
                      </span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  ))}
                </div>

                {/* Scannable Client-Side QR Code + Copy UPI */}
                <div className={styles.qrSection}>
                  {qrDataUrl && (
                    <div className={styles.qrFrame}>
                      <img
                        src={qrDataUrl}
                        alt={`UPI QR code to pay ₹${amountInInr} to ${OWNER_UPI_ID}`}
                        className={styles.qrImage}
                        width={156}
                        height={156}
                      />
                    </div>
                  )}
                  <span className={styles.qrCaption}>
                    Scan with any UPI app on desktop · ₹{amountInInr.toFixed(2)} pre-filled
                  </span>
                  <div className={styles.upiRow}>
                    <span>{OWNER_UPI_ID}</span>
                    <button
                      type="button"
                      className={styles.inlineAction}
                      onClick={() => handleCopyLink(OWNER_UPI_ID, 'UPI ID copied')}
                    >
                      <Copy size={13} aria-hidden="true" />
                      Copy
                    </button>
                  </div>
                </div>

                <div className={styles.summaryBox}>
                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLabel}>COFFEES</span>
                    <span className={styles.summaryValue}>
                      {effectiveCount} {monthly ? '(monthly pledge)' : '(one-time)'}
                    </span>
                  </div>
                  <div className={styles.summaryRow}>
                    <span className={styles.summaryLabel}>FROM</span>
                    <span className={styles.summaryValue}>{name.trim() || 'Someone'}</span>
                  </div>
                </div>

                <div className={styles.securityRow}>
                  <Lock size={12} className={styles.securityIcon} aria-hidden="true" />
                  <span>Direct UPI transfer · Zero card data collected here</span>
                </div>

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.secondaryConfirmBtn}
                    onClick={handleConfirmSupport}
                  >
                    <Sparkles size={15} aria-hidden="true" />
                    I&apos;ve paid — Leave my note
                  </button>
                  <p className={styles.demoNotice}>
                    Supporter notes are saved locally in your browser.
                  </p>
                </div>
              </>
            ) : (
              <div className={styles.successState}>
                <div className={styles.successIcon} aria-hidden="true">
                  <Check size={28} />
                </div>
                <h2 id="checkout-title" className={styles.modalTitle}>
                  Thank you so much!
                </h2>
                <p className={styles.aboutText}>
                  Your coffee note has been added to Recent supporters. Your support genuinely keeps
                  the projects brewing.
                </p>
                <div className={styles.modalActions} style={{ width: '100%' }}>
                  <button type="button" className={styles.supportBtn} onClick={() => setModalOpen(false)}>
                    View in Recent supporters
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dedicated Secure Credit Card Checkout Modal */}
      {cardModalOpen && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="card-checkout-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCardModalOpen(false);
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalAvatarWrap}>
              <img
                src="/assets/anime2.png"
                alt="Jaishak J"
                className={styles.modalAvatar}
                width={68}
                height={68}
              />
            </div>

            <div className={styles.modalHeader}>
              <button
                type="button"
                className={styles.modalClose}
                aria-label="Close card checkout modal"
                onClick={() => setCardModalOpen(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
              <h2 id="card-checkout-title" className={styles.modalTitle}>
                Support {OWNER_PAYEE_NAME}
              </h2>
              <p className={styles.modalSub}>
                You&apos;ll be charged{' '}
                <strong>
                  {formatMoney(totalAmount, currency)}
                  {monthly ? ' / month' : ''}
                </strong>
              </p>
            </div>

            <div className={styles.cardBrandRow} aria-label="Supported card networks">
              <span className={styles.cardBrandPill}>VISA</span>
              <span className={styles.cardBrandPill}>MASTERCARD</span>
              <span className={styles.cardBrandPill}>AMEX</span>
              <span className={styles.cardBrandPill}>RUPAY</span>
            </div>

            <div className={styles.securityRow}>
              <ShieldCheck size={13} className={styles.securityIcon} aria-hidden="true" />
              <span>PCI-DSS hosted checkout · Zero card details touch this site</span>
            </div>

            {EXTERNAL_CARD_PAYMENT_LINK ? (
              <>
                <a
                  href={EXTERNAL_CARD_PAYMENT_LINK}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.hostedPrimaryBtn}
                >
                  <Lock size={16} aria-hidden="true" />
                  Continue to Secure Card Checkout
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
                <p className={styles.demoNotice}>
                  You&apos;ll be redirected to our verified payment provider to complete your{' '}
                  {formatMoney(totalAmount, currency)} payment securely.
                </p>
              </>
            ) : (
              <div className={styles.hostedCheckoutCard}>
                <div className={styles.hostedHeading}>
                  <Lock size={14} className={styles.securityIcon} aria-hidden="true" />
                  <span>Card checkout not connected yet</span>
                </div>
                <p className={styles.hostedBody}>
                  For your security, this portfolio never collects credit card numbers, expiry
                  dates, or CVCs directly in the browser. Connect a hosted PCI-DSS payment link to
                  enable instant card payments:
                </p>
                <div className={styles.providerList}>
                  <a
                    href="https://razorpay.com/payment-links/"
                    target="_blank"
                    rel="noreferrer"
                    className={styles.providerItem}
                  >
                    <span>Razorpay Payment Links (India / Cards / UPI)</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                  <a
                    href="https://stripe.com/payments/payment-links"
                    target="_blank"
                    rel="noreferrer"
                    className={styles.providerItem}
                  >
                    <span>Stripe Payment Links (Global / Link)</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                </div>
                <p className={styles.demoNotice}>
                  Paste your hosted URL into <code>EXTERNAL_CARD_PAYMENT_LINK</code> in{' '}
                  <code>CoffeePage.tsx</code> to activate this button.
                </p>
              </div>
            )}

            <button
              type="button"
              className={styles.backToUpiBtn}
              onClick={() => {
                setCardModalOpen(false);
                setModalOpen(true);
              }}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back to UPI Payment (Active now)
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={styles.toast} role="status" aria-live="polite">
          <Check size={14} aria-hidden="true" />
          {toast}
        </div>
      )}
    </main>
  );
}
