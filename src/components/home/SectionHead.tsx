import type { ReactNode } from "react";

import { Reveal } from "./Reveal";
import s from "./sections.module.css";

export function Head({ eyebrow, title, intro, center }: { eyebrow: string; title: ReactNode; intro?: ReactNode; center?: boolean }) {
  return (
    <Reveal className={`${s.head} ${center ? s.headCenter : ""}`}>
      <p className={s.eyebrow}>{eyebrow}</p>
      <h2 className={s.h2}>{title}</h2>
      {intro && <p className={s.intro}>{intro}</p>}
    </Reveal>
  );
}
