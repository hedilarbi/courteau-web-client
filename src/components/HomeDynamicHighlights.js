"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FaChevronLeft, FaChevronRight, FaPlus } from "react-icons/fa";
import { getMenuItems } from "@/services/FoodServices";
import {
  extractDailyScheduledItems,
  normalizeActiveHomeSlides,
  resolveHomeSlideHref,
} from "@/domain/home/homeDynamicPolicy";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "https://api.lecourteau.com/api";

const formatPrice = (prices) => {
  const first =
    Array.isArray(prices) && prices.length > 0 ? prices[0]?.price : null;
  if (typeof first !== "number") return "";
  return `${first.toFixed(2)} $`;
};

const HomeSlidesBanner = ({ slides }) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return undefined;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) return null;
  const active = slides[index % slides.length];
  const href = resolveHomeSlideHref(active);

  const imageEl = (
    <img
      src={active.image}
      alt={active.title || "Bannière Courteau"}
      className="h-full w-full object-cover"
    />
  );

  return (
    <section aria-label="Promotions en vedette" className="w-full pt-4">
      <div className="relative aspect-[20/9] max-h-[420px] w-full overflow-hidden bg-[#151513]">
        {href ? (
          <Link href={href} className="block h-full w-full">
            {imageEl}
          </Link>
        ) : (
          imageEl
        )}

        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Diapositive précédente"
              onClick={() =>
                setIndex((i) => (i - 1 + slides.length) % slides.length)
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-black/55 p-2 text-white hover:bg-black"
            >
              <FaChevronLeft size={14} />
            </button>
            <button
              type="button"
              aria-label="Diapositive suivante"
              onClick={() => setIndex((i) => (i + 1) % slides.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-black/55 p-2 text-white hover:bg-black"
            >
              <FaChevronRight size={14} />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {slides.map((s, i) => (
                <button
                  key={s.id || i}
                  type="button"
                  aria-label={`Aller à la diapositive ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    i === index % slides.length
                      ? "w-6 bg-pr"
                      : "w-2 bg-white/60"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

const HomeDailyItemsSection = ({ items }) => {
  if (items.length === 0) return null;

  return (
    <section
      data-testid="home-daily-items-section"
      className="mx-auto max-w-[1440px] px-5 pt-10 md:px-14"
    >
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="home-section-eyebrow">Disponibles aujourd&apos;hui</p>
          <h2 className="home-section-heading">Articles du jour</h2>
        </div>
        <Link
          href="/menu"
          className="border-b-2 border-pr pb-1 text-sm font-bold"
        >
          Voir tout →
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {items.slice(0, 8).map((item) => {
          const itemPath = item.slug
            ? `/menu/articles/${encodeURIComponent(item.slug)}`
            : `/menu/articles/${item._id}`;
          return (
            <Link
              key={item._id}
              href={itemPath}
              className="group overflow-hidden rounded-2xl border border-[#ece5d9] bg-white transition hover:-translate-y-1 hover:shadow-lg"
            >
              {item.image && (
                <div className="aspect-[1.45] w-full overflow-hidden bg-[#f3ede2]">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
              )}
              <div className="flex items-end justify-between gap-2 p-3.5">
                <div className="min-w-0">
                  <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-amber-800">
                    Aujourd&apos;hui
                  </span>
                  <h3 className="mt-1.5 truncate font-bebas-neue text-xl leading-none text-[#1a1714]">
                    {item.name}
                  </h3>
                  {formatPrice(item.prices) && (
                    <p className="mt-1 text-xs font-bold text-[#6e6659]">
                      {formatPrice(item.prices)}
                    </p>
                  )}
                </div>
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-pr text-black"
                >
                  <FaPlus size={12} />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default function HomeDynamicHighlights() {
  const [slides, setSlides] = useState([]);
  const [dailyItems, setDailyItems] = useState([]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [settingsRes, itemsRes] = await Promise.allSettled([
        fetch(`${API_URL}/home-settings`, { cache: "no-store" }),
        getMenuItems(),
      ]);
      if (!active) return;

      if (settingsRes.status === "fulfilled" && settingsRes.value.ok) {
        try {
          const data = await settingsRes.value.json();
          setSlides(normalizeActiveHomeSlides(data?.homeSlides));
        } catch {
          // Ignore malformed home settings response
        }
      }

      if (itemsRes.status === "fulfilled" && itemsRes.value?.status) {
        setDailyItems(extractDailyScheduledItems(itemsRes.value.data));
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  if (slides.length === 0 && dailyItems.length === 0) return null;

  return (
    <>
      <HomeSlidesBanner slides={slides} />
      <HomeDailyItemsSection items={dailyItems} />
    </>
  );
}
