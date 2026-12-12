import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { getLenis } from './useLenis';

gsap.registerPlugin(ScrollTrigger);

export default function useGsapAnimations({ loading, settings, categories } = {}) {
  useLayoutEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const lenis = getLenis();
    if (lenis) lenis.on('scroll', ScrollTrigger.update);

    const ctx = gsap.context(() => {
      // parallax: data-par="-15" (percent of own height)
      document.querySelectorAll('[data-par]').forEach((el) => {
        const v = parseFloat(el.dataset.par);
        gsap.fromTo(el,
          { yPercent: -v },
          { yPercent: v, ease: 'none', scrollTrigger: { trigger: el.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } },
        );
      });

      // hero: content drift + gem rotation
      const hero = document.querySelector('.hero');
      if (hero) {
        gsap.to('.hero .hs', { yPercent: 18, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.hero .hgem', { rotate: 40, scale: 0.8, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
      }

      // rotate-on-scroll gems
      document.querySelectorAll('[data-spin]').forEach((el) => {
        gsap.fromTo(el,
          { rotate: -25, scale: 0.82 },
          { rotate: 25, scale: 1.05, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } },
        );
      });

      // bento: tiles scale in with stagger
      const bento = document.querySelector('.bento');
      const tiles = bento?.querySelectorAll('.bt');
      if (tiles?.length) {
        gsap.from(tiles, {
          y: 60, opacity: 0, scale: 0.94, duration: 1, ease: 'power3.out', stagger: 0.08,
          scrollTrigger: { trigger: bento, start: 'top 85%' },
        });
      }

      // Let the carousel CSS position its cards while they fade in.
      document.querySelectorAll('.posters').forEach((r) => {
        gsap.from(r.querySelectorAll('.poster'), {
          opacity: 0, duration: 0.65, ease: 'power3.out', stagger: 0.06, clearProps: 'opacity',
          scrollTrigger: { trigger: r, start: 'top 85%' },
        });
      });

      // Fade the price tiles in without moving them out of alignment.
      const pr = document.querySelector('.prices');
      if (pr) {
        gsap.from(pr.querySelectorAll('a'), {
          opacity: 0.7, duration: 0.45, ease: 'power2.out', stagger: 0.05,
          scrollTrigger: { trigger: pr, start: 'top 88%' },
        });
      }

      // band text slide
      const band = document.querySelector('.band');
      if (band) {
        gsap.from(band.querySelectorAll('.band .tx > *'), {
          x: -40, opacity: 0, duration: 1, stagger: 0.1, ease: 'power3.out',
          scrollTrigger: { trigger: band, start: 'top 75%' },
        });
      }

      // section headings: letter-space settle
      document.querySelectorAll('.sh h2').forEach((h) => {
        gsap.from(h, {
          letterSpacing: '.12em', opacity: 0, duration: 1.2, ease: 'power3.out',
          scrollTrigger: { trigger: h, start: 'top 90%' },
        });
      });

      // reels: rise
      const reels = document.querySelector('.reels');
      const reelItems = reels?.querySelectorAll('.reel');
      if (reelItems?.length) {
        gsap.from(reelItems, {
          y: 80, opacity: 0, duration: 1, stagger: 0.08, ease: 'power3.out',
          scrollTrigger: { trigger: reels, start: 'top 90%' },
        });
      }
    });

    ScrollTrigger.refresh();

    return () => {
      ctx.revert();
      if (lenis) lenis.off('scroll', ScrollTrigger.update);
    };
  }, [loading, settings, categories]);
}
