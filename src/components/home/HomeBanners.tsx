"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { t } from "@/lib/i18n";

type Banner = { _id: string; title?: string; imageUrl: string; linkUrl?: string; isActive?: boolean };

const AUTOPLAY_MS = 5000;

/** Banner links are saved as full addresses; ones to this site open in the same tab. */
function bannerLink(raw?: string): { href: string; external: boolean } | null {
  const link = (raw || "").trim();
  if (!link) return null;
  if (link.startsWith("/") && !link.startsWith("//")) return { href: link, external: false };
  try {
    const url = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`);
    const own = /(^|\.)theprepzo\.com$/i.test(url.hostname);
    return own
      ? { href: url.pathname + url.search + url.hash, external: false }
      : { href: url.href, external: true };
  } catch {
    return null;
  }
}

/**
 * Slider of the banners an admin publishes for the website. Whole banners are
 * shown, never cropped, because their text runs close to the edges. Without
 * any banner it shows the study photo.
 */
export function HomeBanners() {
  const [banners, setBanners] = useState<Banner[] | null>(null);
  const [current, setCurrent] = useState(0);
  // Once a visitor picks a banner, it stays until they press play.
  const [held, setHeld] = useState(false);
  const [hovered, setHovered] = useState(false);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/v1/public/banners")
      .then((response) => response.json())
      .then((payload) =>
        setBanners((Array.isArray(payload?.data) ? payload.data : []).filter((b: Banner) => b.isActive !== false && b.imageUrl)),
      )
      .catch(() => setBanners([]));
  }, []);

  const count = banners?.length ?? 0;

  const goTo = (index: number) => {
    const el = track.current;
    if (!el || !count) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: ((index + count) % count) * el.clientWidth, behavior: smooth ? "smooth" : "auto" });
  };

  useEffect(() => {
    if (count < 2 || held || hovered) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => goTo(current + 1), AUTOPLAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- goTo only reads refs and count
  }, [count, current, held, hovered]);

  const frame = "aspect-video w-full overflow-hidden bg-white/10 lg:rounded-2xl";

  if (banners === null) return <div className={`${frame} motion-safe:animate-pulse`} aria-hidden="true" />;
  if (count === 0) {
    return (
      <div className={frame}>
        <Image src="/prepzo-study-hero.webp" alt={t("home.hero.photoAlt")} width={1100} height={733} className="h-full w-full object-cover" priority />
      </div>
    );
  }

  const pick = (index: number) => {
    setHeld(true);
    goTo(index);
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label={t("home.banners.label")}>
      <div className="relative" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)} onFocus={() => setHeld(true)}>
        <div
          ref={track}
          onScroll={(event) => setCurrent(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
          onTouchStart={() => setHeld(true)}
          className={`${frame} flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:shadow-[0_24px_60px_rgba(0,0,0,.35)] lg:ring-1 lg:ring-white/20`}
        >
          {banners.map((banner, index) => {
            const link = bannerLink(banner.linkUrl);
            const image = (
              // eslint-disable-next-line @next/next/no-img-element -- admin uploads, served from storage as they are
              <img src={banner.imageUrl} alt={banner.title || t("home.banners.alt", { number: index + 1 })} loading={index === 0 ? "eager" : "lazy"} className="h-full w-full object-contain" />
            );
            // Hidden slides stay out of the keyboard order.
            const tabIndex = index === current ? 0 : -1;
            return (
              <div key={banner._id} className="h-full w-full shrink-0 snap-center" aria-hidden={index !== current}>
                {link ? (
                  <a href={link.href} tabIndex={tabIndex} {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="block h-full w-full focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-[#e8a400]">
                    {image}
                  </a>
                ) : image}
              </div>
            );
          })}
        </div>
        {count > 1 && [-1, 1].map((step) => (
          <button
            key={step}
            type="button"
            onClick={() => pick(current + step)}
            aria-label={t(step < 0 ? "home.banners.previous" : "home.banners.next")}
            className={`absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-[#005c42] shadow-[0_6px_18px_rgba(0,73,51,.25)] transition-colors hover:bg-[#fff7df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8a400] lg:grid ${step < 0 ? "-left-5" : "-right-5"}`}
          >
            {step < 0 ? <ChevronLeft size={22} /> : <ChevronRight size={22} />}
          </button>
        ))}
      </div>
      {count > 1 && (
        <div className="mt-2 flex items-center justify-center">
          <button type="button" onClick={() => setHeld(!held)} aria-label={t(held ? "home.banners.play" : "home.banners.pause")} className="mr-1 grid h-8 w-8 place-items-center rounded-full text-white hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffc53d] motion-reduce:hidden">
            {held ? <Play aria-hidden="true" size={14} fill="currentColor" /> : <Pause aria-hidden="true" size={14} fill="currentColor" />}
          </button>
          {banners.map((banner, index) => (
            <button key={banner._id} type="button" onClick={() => pick(index)} aria-label={t("home.banners.goTo", { number: index + 1 })} aria-current={index === current} className="grid h-8 min-w-8 place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ffc53d]">
              <span className={`h-2 rounded-full transition-[width,background-color] duration-300 ${index === current ? "w-6 bg-[#ffc53d]" : "w-2 bg-white/45"}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
