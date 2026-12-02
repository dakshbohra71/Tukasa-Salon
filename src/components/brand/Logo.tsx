import type { CSSProperties } from "react";

/*
 * INTERIM LOGO. The emblem and wordmark are single-colour masks extracted from the
 * supplied wall render (public/images/brand/tukasa-logo-wall.png). They are painted
 * through CSS masks so they can take any brand colour (guidelines: ivory or gold on
 * charcoal, charcoal on ivory). Replace the two mask files with the vector masters
 * when they arrive; nothing else needs to change.
 */
const EMBLEM = { src: "/images/brand/tukasa-emblem-mask.png", ratio: 606 / 578 };
const WORDMARK = { src: "/images/brand/tukasa-wordmark-mask.png", ratio: 1212 / 116 };

type BrandTone = "ivory" | "champagne" | "gold" | "obsidian";
/** A brand tone, or any CSS colour value (e.g. "var(--chrome-fg)") for themeable contexts. */
type Tone = BrandTone | (string & {});

const toneVar: Record<BrandTone, string> = {
  ivory: "var(--color-ivory)",
  champagne: "var(--color-champagne)",
  gold: "var(--color-gold)",
  obsidian: "var(--color-obsidian)",
};

const resolveTone = (tone: Tone) => toneVar[tone as BrandTone] ?? tone;

function Mask({ src, ratio, height, tone }: { src: string; ratio: number; height: number; tone: Tone }) {
  const style: CSSProperties = {
    display: "block",
    height,
    width: Math.round(height * ratio),
    backgroundColor: resolveTone(tone),
    transition: "background-color 500ms var(--ease-editorial)",
    WebkitMaskImage: `url(${src})`,
    maskImage: `url(${src})`,
    WebkitMaskSize: "contain",
    maskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
  };
  return <span aria-hidden="true" style={style} />;
}

export function Emblem({ size = 40, tone = "champagne" }: { size?: number; tone?: Tone }) {
  return <Mask src={EMBLEM.src} ratio={EMBLEM.ratio} height={size} tone={tone} />;
}

export function Wordmark({ height = 14, tone = "ivory" }: { height?: number; tone?: Tone }) {
  return <Mask src={WORDMARK.src} ratio={WORDMARK.ratio} height={height} tone={tone} />;
}

/** Horizontal lockup for navigation: emblem + wordmark. */
export function LogoLockup({
  emblemSize = 40,
  wordmarkHeight = 13,
  emblemTone = "champagne",
  wordmarkTone = "ivory",
}: {
  emblemSize?: number;
  wordmarkHeight?: number;
  emblemTone?: Tone;
  wordmarkTone?: Tone;
}) {
  return (
    <span className="inline-flex items-center gap-3.5" role="img" aria-label="Tukasa Salon">
      <Emblem size={emblemSize} tone={emblemTone} />
      <Wordmark height={wordmarkHeight} tone={wordmarkTone} />
    </span>
  );
}
