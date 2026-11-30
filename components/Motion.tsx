"use client";
import { useEffect } from "react";

// Content stays visible without JavaScript. Only the active observer enables reveals.
export default function Motion() {
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const selector =
      ".hero-copy > *, .hero-object-label, .section-heading > *, .home-category-grid > a, .product-card, .mirror-story-copy > *, .mirror-photo, .service-strip > div, .footer-top > *, .footer-links > *, .admin-stats > article, .admin-overview > article, .admin-panel, .studio-order, .admin-finish, .studio-header > *";
    const seen = new WeakSet<Element>();
    let observer: IntersectionObserver | null = null;
    function showAll() {
      document
        .querySelectorAll(".reveal-ready")
        .forEach((e) => e.classList.remove("reveal-ready"));
    }
    function setup() {
      observer?.disconnect();
      if (preference.matches) {
        showAll();
        return;
      }
      observer = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("reveal-in");
            observer?.unobserve(entry.target);
          }),
        { threshold: 0.08, rootMargin: "0px 0px -20px 0px" },
      );
      enroll();
    }
    function enroll() {
      if (preference.matches || !observer) return;
      document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        // Long grids stagger within each row, never across the entire catalogue.
        const siblings = el.parentElement
          ? Array.from(el.parentElement.children)
          : [];
        el.style.setProperty(
          "--reveal-delay",
          `${Math.max(0, siblings.indexOf(el) % 4) * 55}ms`,
        );
        el.classList.add("reveal-ready");
        observer!.observe(el);
      });
    }
    const mutation = new MutationObserver(enroll);
    mutation.observe(document.body, { childList: true, subtree: true });
    const focus = (e: FocusEvent) =>
      (e.target as HTMLElement)
        ?.closest(".reveal-ready")
        ?.classList.add("reveal-in");
    document.addEventListener("focusin", focus);
    preference.addEventListener("change", setup);
    setup();
    return () => {
      observer?.disconnect();
      mutation.disconnect();
      preference.removeEventListener("change", setup);
      document.removeEventListener("focusin", focus);
      showAll();
    };
  }, []);
  return null;
}
