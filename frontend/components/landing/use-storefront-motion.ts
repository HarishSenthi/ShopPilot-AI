"use client";

import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { STORE_BEATS, storefrontFrame, type StorefrontFrame } from "./storefront-story";

type StoryMotion = {
  root: RefObject<HTMLElement | null>;
  progressBar: RefObject<HTMLDivElement | null>;
  frame: RefObject<StorefrontFrame>;
  invalidate: RefObject<(() => void) | null>;
  reduced: boolean;
  onChapter: (chapter: number) => void;
};

export function useStorefrontMotion({ root, progressBar, frame, invalidate, reduced, onChapter }: StoryMotion) {
  useEffect(() => {
    const story = root.current;
    if (!story) return;
    gsap.registerPlugin(ScrollTrigger);

    const sections = Array.from(story.querySelectorAll<HTMLElement>("[data-storefront-chapter]"));
    const header = document.querySelector<HTMLElement>(".storefront-header");
    const stage = story.querySelector<HTMLElement>(".storefront-stage");
    let positions: number[] = [];
    let active = -1;
    let lastTime = -1;
    const shifted = new Set<HTMLElement>();

    const context = gsap.context(() => {
      const timeline = gsap.timeline({
        paused: true,
        defaults: { ease: "sine.inOut" },
      });

      if (!reduced) {
        Object.assign(frame.current, storefrontFrame(0));
        for (let index = 1; index < STORE_BEATS.length; index++) {
          timeline.to(frame.current, { ...storefrontFrame(index), duration: 0.76 }, index - 0.84);
        }
      }

      function update(trigger: ScrollTrigger) {
        if (positions.length !== sections.length) return;
        const scroll = trigger.scroll();
        let index = positions.findLastIndex((position) => scroll >= position - 2);
        index = Math.max(0, index);
        const next = positions[index + 1];
        const fraction = next === undefined ? 0 : gsap.utils.clamp(0, 1, (scroll - positions[index]) / Math.max(1, next - positions[index]));
        const time = index + fraction;

        if (progressBar.current) progressBar.current.style.transform = `scaleX(${trigger.progress})`;
        if (index !== active) {
          active = index;
          onChapter(index);
        }
        if (!reduced && time !== lastTime) {
          lastTime = time;
          timeline.time(time, true);
          const currentSection = sections[index];
          const nextSection = sections[index + 1];
          shifted.forEach((section) => {
            if (section !== currentSection && section !== nextSection) {
              section.style.removeProperty("--story-offset");
              shifted.delete(section);
            }
          });
          currentSection.style.setProperty("--story-offset", `${-10 * fraction}px`);
          shifted.add(currentSection);
          if (nextSection) {
            nextSection.style.setProperty("--story-offset", `${12 * (1 - fraction)}px`);
            shifted.add(nextSection);
          }
          invalidate.current?.();
        }
      }

      ScrollTrigger.create({
        trigger: story,
        start: () => `top top+=${header?.offsetHeight ?? 0}`,
        end: "bottom bottom",
        onUpdate: update,
        onRefresh(trigger) {
          const currentScroll = window.scrollY;
          const stageOffset = window.matchMedia("(max-width: 900px)").matches ? stage?.offsetHeight ?? 0 : 0;
          const offset = (header?.offsetHeight ?? 0) + stageOffset;
          positions = sections.map((section) => section.getBoundingClientRect().top + currentScroll - offset);
          update(trigger);
        },
      });
    }, story);

    return () => {
      context.revert();
      shifted.forEach((section) => section.style.removeProperty("--story-offset"));
    };
  }, [root, progressBar, frame, invalidate, reduced, onChapter]);
}
