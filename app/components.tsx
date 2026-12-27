"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { pixelDrop } from "./pixel-drop";
import { DetailEntry, profile } from "./site-data";

const homeNavItems = [
  { href: "/#", hash: "", label: "Home", tone: "navPaint1" },
  { href: "/#work", hash: "work", label: "Work", tone: "navPaint2" },
  { href: "/#projects", hash: "projects", label: "Projects", tone: "navPaint3" },
  { href: "/#extracurriculars", hash: "extracurriculars", label: "Extracurriculars", tone: "navPaint4" },
  { href: "/#contact", hash: "contact", label: "Contact", tone: "navPaint5" },
];

const secondaryNavItems = [
  { href: "/more-me", label: "More Me 🎸", tone: "navPaint2" },
  { href: "/blog", label: "Blog ⚙️", tone: "navPaint3" },
];

const primaryMobileNavItems = homeNavItems;
const utilityNavItems = secondaryNavItems;

const wordmarkPaints = [
  "wordmarkPaint1",
  "wordmarkPaint2",
  "wordmarkPaint3",
  "wordmarkPaint4",
  "wordmarkPaint5",
];

export function SiteShell({
  children,
  title,
  intro,
  fullScreen = false,
}: {
  children: React.ReactNode;
  title?: string;
  intro?: string;
  /** Nav bar on top, content filling the rest of the screen. */
  fullScreen?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const photoRef = useRef<HTMLImageElement>(null);
  const [wordmarkTone, setWordmarkTone] = useState(wordmarkPaints[0]);
  const [activeHash, setActiveHash] = useState("");

  useEffect(() => {
    const syncHash = () => {
      setActiveHash(window.location.hash.replace("#", ""));
    };

    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  /** More Me is a pixel world, so the photo falls into it. */
  const dropIn = (event: MouseEvent, href: string) => {
    const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (href !== "/more-me" || pathname === href || !plain || !photoRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    pixelDrop(photoRef.current, () => router.push(href));
  };

  const randomizeWordmarkTone = () => {
    const nextTone = wordmarkPaints[Math.floor(Math.random() * wordmarkPaints.length)];
    setWordmarkTone(nextTone);
  };

  return (
    <main className={fullScreen ? "page pageFullScreen" : "page"}>
      <header className="masthead">
        <div className="mastheadTop">
          <Link
            href="/"
            className={`wordmark ${wordmarkTone}`}
            onMouseEnter={randomizeWordmarkTone}
            onFocus={randomizeWordmarkTone}
          >
            <Image
              ref={photoRef}
              src={profile.headshot}
              alt={`${profile.name} headshot`}
              width={44}
              height={44}
              priority
              className="wordmarkPhoto"
            />
          </Link>
          <nav className="topNav" aria-label="Primary">
            <div className="topNavGroup topNavGroupPrimary">
              {primaryMobileNavItems.map((item) => (
                <Link
                  href={item.href}
                  key={item.href}
                  className={`navPaintLink ${item.tone} ${
                    pathname === "/" && ((item.hash === "" && activeHash === "") || item.hash === activeHash)
                      ? "navActive"
                      : ""
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <span className="navDivider" aria-hidden="true">
              |
            </span>
            <div className="topNavGroup topNavGroupSecondary">
              {utilityNavItems.map((item) => (
                <Link
                  href={item.href}
                  key={item.href}
                  onClick={(event) => dropIn(event, item.href)}
                  className={`navPaintLink ${item.tone} ${
                    "hash" in item
                      ? pathname === "/" && ((item.hash === "" && activeHash === "") || item.hash === activeHash)
                        ? "navActive"
                        : ""
                      : pathname === item.href
                        ? "navActive"
                        : ""
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        </div>
        {(title || intro) && (
          <div className="pageIntro">
            {title ? <h1>{title}</h1> : null}
            {intro ? <p>{intro}</p> : null}
          </div>
        )}
      </header>
      {children}
    </main>
  );
}

export function SectionList({
  label,
  items,
  basePath,
}: {
  label: string;
  items: DetailEntry[];
  basePath: string;
}) {
  return (
    <section className="listSection">
      <h2 className="sectionSubhead">{label}</h2>
      <div className="rule" aria-hidden="true" />
      <div className="lineList">
        {items.map((item) => (
          <Link className="lineItem interactiveRow" href={`${basePath}/${item.slug}`} key={item.slug}>
            <div className="linePrimary">
              <h2>{item.title}</h2>
              <p>{item.subtitle}</p>
            </div>
            <div className="lineMeta">
              <span>{item.period}</span>
              {item.location ? <span>{item.location}</span> : null}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function DetailPage({
  entry,
  backHref,
  backLabel,
}: {
  entry: DetailEntry;
  backHref: string;
  backLabel: string;
}) {
  return (
    <SiteShell title={entry.title} intro={entry.summary}>
      <section className="detailSection">
        <div className="detailMeta">
          <p>{entry.subtitle}</p>
          <div className="detailMetaRow">
            <span>{entry.period}</span>
            {entry.location ? <span>{entry.location}</span> : null}
          </div>
          {entry.tags?.length ? (
            <div className="tagRow">
              {entry.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          ) : null}
        </div>
        <div className="rule" aria-hidden="true" />
        <div className="detailBody">
          {entry.details.map((detail) => (
            <p key={detail}>{detail}</p>
          ))}
        </div>
        <div className="rule" aria-hidden="true" />
        <Link href={backHref} className="backLink">
          Back to {backLabel}
        </Link>
      </section>
    </SiteShell>
  );
}
