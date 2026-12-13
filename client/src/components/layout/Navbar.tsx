import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useAppPreferences } from '../../context/AppPreferencesContext';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const NAV_LINKS = [
  { to: '/cars', label: 'Cars' },
  { to: '/motos', label: 'Motos' },
  { to: '/apartments', label: 'Apartments' },
  { to: '/villas', label: 'Villas' },
  { to: '/contact', label: 'Contact' },
] as const;

function BrandEmblem({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8.5 3.5h7l4.5 4.5v8l-4.5 4.5h-7L4 16V8l4.5-4.5Z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}

function SunIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.354 15.354A9 9 0 0 1 8.646 3.646 9.003 9.003 0 0 0 12 21a9.003 9.003 0 0 0 8.354-5.646Z" />
    </svg>
  );
}

export function Navbar() {
  const { pathname } = useLocation();
  const { theme, setTheme, openReservationModal } = useAppPreferences();

  const wrapperRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [isScrolled, setIsScrolled] = useState(false);
  const [overLightSurface, setOverLightSurface] = useState(pathname !== '/');
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close mobile menu on route navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Adaptive contrast detection against hero section or light subpages
  useEffect(() => {
    const evaluateSurface = () => {
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 24);

      if (pathname !== '/') {
        setOverLightSurface(theme !== 'dark');
        return;
      }

      const heroEl = document.getElementById('hero-stage');
      if (!heroEl) {
        setOverLightSurface(scrollY > 480 && theme !== 'dark');
        return;
      }

      const rect = heroEl.getBoundingClientRect();
      // White glass while over the dark photographic hero; obsidian-on-frost once scrolled onto light sections
      const overDarkHero = rect.top <= 52 && rect.bottom > 84;
      setOverLightSurface(!overDarkHero && theme !== 'dark');
    };

    evaluateSurface();
    window.addEventListener('scroll', evaluateSurface, { passive: true });
    window.addEventListener('resize', evaluateSurface, { passive: true });
    return () => {
      window.removeEventListener('scroll', evaluateSurface);
      window.removeEventListener('resize', evaluateSurface);
    };
  }, [pathname, theme]);

  // GSAP initial entrance float + fade
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (pillRef.current) {
          gsap.fromTo(
            pillRef.current,
            { y: -16, autoAlpha: 0 },
            {
              y: 0,
              autoAlpha: 1,
              duration: 0.72,
              ease: 'power3.out',
              clearProps: 'transform',
            },
          );
        }
      });
      return () => mm.revert();
    },
    { scope: wrapperRef },
  );

  // Smooth mobile dropdown reveal
  useGSAP(
    () => {
      if (!mobileOpen || !dropdownRef.current) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          dropdownRef.current,
          { y: -10, autoAlpha: 0, scale: 0.98 },
          {
            y: 0,
            autoAlpha: 1,
            scale: 1,
            duration: 0.28,
            ease: 'power3.out',
            clearProps: 'transform',
          },
        );
      });
      return () => mm.revert();
    },
    { scope: wrapperRef, dependencies: [mobileOpen] },
  );

  const handleBookNow = () => {
    setMobileOpen(false);
    openReservationModal({
      listingTitle: 'Réservation Conciergerie Marrakech',
      neighborhood: 'Marrakech',
    });
  };

  const pillSurfaceClass = overLightSurface
    ? 'bg-white/80 border-black/10 text-[#111111] shadow-[0_8px_32px_rgba(0,0,0,0.08)]'
    : theme === 'dark' && isScrolled
      ? 'bg-neutral-950/75 border-white/20 text-white shadow-[0_10px_34px_rgba(0,0,0,0.45)]'
      : 'bg-white/[0.12] border-white/25 text-white shadow-[0_8px_32px_rgba(0,0,0,0.12)]';

  const dividerClass = overLightSurface ? 'bg-black/15' : 'bg-white/20';

  const toggleCapsuleClass = overLightSurface
    ? 'bg-black/[0.06] border-black/10'
    : 'bg-white/15 border-white/15';

  const ctaClass = overLightSurface
    ? 'bg-[#111111] text-white hover:bg-neutral-800'
    : 'bg-white text-neutral-950 hover:bg-white/95';

  return (
    <header
      ref={wrapperRef}
      className={`fixed left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-4xl transition-[top] duration-300 ${
        isScrolled ? 'top-3.5' : 'top-6'
      }`}
    >
      <div
        ref={pillRef}
        className={`rounded-full backdrop-blur-xl border px-3 pl-5 flex items-center justify-between transition-[padding,background-color,border-color,color,box-shadow] duration-300 ${
          isScrolled ? 'py-1.5' : 'py-2'
        } ${pillSurfaceClass}`}
      >
        {/* Left — Brand Identity */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta rounded-full pr-1"
        >
          <BrandEmblem className="w-5 h-5 shrink-0" />
          <span className="font-semibold tracking-tight text-sm whitespace-nowrap">
            NOMAD Motion
          </span>
        </Link>

        {/* Vertical Hairline Divider (Desktop) */}
        <span
          aria-hidden="true"
          className={`hidden md:block h-5 w-[1px] mx-5 shrink-0 transition-colors duration-300 ${dividerClass}`}
        />

        {/* Center-Left — Navigation Links (Desktop) */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative py-1 whitespace-nowrap transition-opacity duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta rounded-full px-1 ${
                  isActive
                    ? 'opacity-100 font-semibold'
                    : overLightSurface
                      ? 'opacity-75 hover:opacity-100'
                      : 'opacity-80 hover:opacity-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-1/2 -translate-x-1/2 -bottom-0.5 w-1 h-1 rounded-full ${
                        overLightSurface ? 'bg-[#111111]' : 'bg-white'
                      }`}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Right-Center — Nested Theme Toggle Pill */}
        <div
          role="group"
          aria-label="Changer le thème"
          className={`rounded-full border p-1 flex items-center gap-1 ml-auto mr-2.5 md:mr-3 shrink-0 transition-colors duration-300 ${toggleCapsuleClass}`}
        >
          <button
            type="button"
            onClick={() => setTheme('light')}
            aria-label="Mode clair"
            aria-pressed={theme === 'light'}
            className={`rounded-full p-1.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
              theme === 'light'
                ? 'bg-white text-neutral-900 shadow-sm'
                : overLightSurface
                  ? 'text-neutral-600 hover:text-neutral-900'
                  : 'text-white/75 hover:text-white'
            }`}
          >
            <SunIcon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            aria-label="Mode sombre"
            aria-pressed={theme === 'dark'}
            className={`rounded-full p-1.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
              theme === 'dark'
                ? 'bg-white text-neutral-900 shadow-sm'
                : overLightSurface
                  ? 'text-neutral-600 hover:text-neutral-900'
                  : 'text-white/75 hover:text-white'
            }`}
          >
            <MoonIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Far Right — Primary CTA Pill (Desktop) */}
        <button
          type="button"
          onClick={handleBookNow}
          className={`hidden md:inline-flex items-center justify-center rounded-full px-5 py-2 text-sm font-semibold hover:scale-[1.03] active:scale-[0.98] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${ctaClass}`}
        >
          Book Now
        </button>

        {/* Mobile Menu Trigger (< 768px) */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-dropdown"
          aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          className={`md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
            overLightSurface
              ? 'bg-[#111111] text-white border-[#111111]'
              : 'bg-white text-neutral-950 border-white'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="w-4 h-4"
            aria-hidden="true"
          >
            {mobileOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 8h16M4 16h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Frosted-Glass Dropdown Menu (< 768px) */}
      {mobileOpen && (
        <div
          id="mobile-nav-dropdown"
          ref={dropdownRef}
          className={`md:hidden mt-3 rounded-3xl backdrop-blur-xl border p-4 shadow-[0_16px_40px_rgba(0,0,0,0.22)] ${
            overLightSurface
              ? 'bg-white/90 border-black/10 text-[#111111]'
              : 'bg-neutral-950/85 border-white/20 text-white'
          }`}
        >
          <nav aria-label="Menu mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? overLightSurface
                        ? 'bg-black/[0.06] font-semibold'
                        : 'bg-white/15 font-semibold'
                      : overLightSurface
                        ? 'hover:bg-black/[0.04]'
                        : 'hover:bg-white/10'
                  }`
                }
              >
                <span>{item.label}</span>
                <span aria-hidden="true" className="text-xs opacity-60">
                  →
                </span>
              </NavLink>
            ))}
          </nav>

          <div
            className={`mt-3 pt-3 border-t flex items-center justify-between gap-3 ${
              overLightSurface ? 'border-black/10' : 'border-white/15'
            }`}
          >
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 text-xs font-medium opacity-75 hover:opacity-100"
            >
              Admin
            </Link>
            <button
              type="button"
              onClick={handleBookNow}
              className={`flex-1 rounded-full px-5 py-2.5 text-sm font-semibold text-center hover:scale-[1.02] active:scale-[0.98] transition-transform ${ctaClass}`}
            >
              Book Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
