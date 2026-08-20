// UnoCard.tsx

import n0 from "../assets/c0.png";
import n1 from "../assets/c1.png";
import n2 from "../assets/c2.png";
import n3 from "../assets/c3.png";
import n4 from "../assets/c4.png";
import n5 from "../assets/c5.png";
import n6 from "../assets/c6.png";
import n7 from "../assets/c7.png";
import n8 from "../assets/c8.png";
import n9 from "../assets/c9.png";

import psk from "../assets/psk.png";
import prv from "../assets/prv.png";
import wld from "../assets/wld.png";
import p2 from "../assets/p2.png";
import pp4 from "../assets/pp4.png";
import pp8 from "../assets/pp8.png";

import card_back from "../assets/card_back.png";

type UnoCardProps = {
  card: string;
  width?: number;
  className?: string;
};

const numberCards: Record<string, string> = {
  "0": n0,
  "1": n1,
  "2": n2,
  "3": n3,
  "4": n4,
  "5": n5,
  "6": n6,
  "7": n7,
  "8": n8,
  "9": n9,
};

const colors: Record<string, string> = {
  r: "#ED1C24",
  y: "#fffb00",
  g: "#55A947",
  b: "#1268C4",
};

function getCardImage(card: string): string | undefined {
  const code = card.toLowerCase();

  // Card back
  if(code === "card_back") {
    return card_back;
  }

  // Wild
  if (code === "wld") {
    return wld;
  }

  // +4
  if (code === "pp4") {
    return pp4;
  }

  // +8
  if (code === "pp8") {
    return pp8;
  }

  // Colored number
  // r0, r1, b5, g9, y3...
  if (/^[rygb][0-9]$/.test(code)) {
    return numberCards[code[1]];
  }

  // Colored +2
  // rp2, bp2, gp2, yp2
  if (/^[rygb]p2$/.test(code)) {
    return p2;
  }

  // Colored Skip
  // rsk, bsk, gsk, ysk
  if (/^[rygb]sk$/.test(code)) {
    return psk;
  }

  // Colored Reverse
  // rrv, brv, grv, yrv
  if (/^[rygb]rv$/.test(code)) {
    return prv;
  }

  return undefined;
}

export default function UnoCard({
  card,
  width = 100,
  className = "",
}: UnoCardProps) {
  const code = card.toLowerCase();

  const image = getCardImage(code);

  if (!image) {
    console.warn(`Unknown UNO card: ${card}`);
    return null;
  }

  /*
   * Wild cards don't have a color.
   *
   * For normal cards:
   * r = red
   * y = yellow
   * g = green
   * b = blue
   */
  const color = colors[code[0]] ?? "#222";

  /*
   * UNO card ratio.
   *
   * 100 x 145
   */
  const height = width * 1.45;

  return (
<div
  className={className}
  style={{
    width,
    height,

    // WHITE / CREAM OUTER BORDER
    background: "#F4F2EE",

    // Outer card rounding
    borderRadius: width * 0.09,

    // This creates the white border thickness
    padding: width * 0.055,

    boxSizing: "border-box",

    overflow: "hidden",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    boxShadow: `
      0 ${width * 0.025}px ${width * 0.06}px
      rgba(0, 0, 0, 0.30)
    `,

    flexShrink: 0,
  }}
>
  <div
    style={{
      width: "100%",
      height: "100%",

      // Colored area behind PNG
      background: color,

      borderRadius: width * 0.055,

      overflow: "hidden",

      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <img
      src={image}
      alt={`UNO ${card}`}
      draggable={false}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        display: "block",
        borderRadius: width * 0.045,
        userSelect: "none",
      }}
    />
  </div>
</div>
  )
}