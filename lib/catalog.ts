export type Variant = {
  id: string;
  name: string;
  color: string;
  image: string;
  stock: number | null;
  gallery?: string[];
};
export type Product = {
  id: string;
  name: string;
  category: string;
  price: number | null;
  description: string;
  included: string;
  shape: string;
  variants: Variant[];
  featured?: boolean;
  status?: "published" | "draft" | "archived";
  measurements?: {
    lens: number | null;
    bridge: number | null;
    temple: number | null;
  };
  addon?: { name: string; price: number };
};
const image = (n: number) =>
  `/products/IMG-20261126-WA${String(n).padStart(4, "0")}.webp`;
const variant = (
  id: string,
  name: string,
  color: string,
  n: number,
): Variant => ({ id, name, color, image: image(n), stock: null });
export const catalog: Product[] = [
  {
    id: "camouflage",
    name: "Camo sunglasses",
    category: "Sunglasses",
    price: 15499,
    description:
      "Square sunglasses with black frames. Choose camo arms or plain black.",
    included: "Protective case included.",
    shape: "square",
    variants: [
      variant("mono", "Monochrome", "#888888", 56),
      variant("green", "Green camo", "#657050", 58),
      variant("black", "Classic black", "#151515", 59),
    ],
    addon: { name: "Display stand", price: 5000 },
  },
  {
    id: "oversized",
    name: "Oversized sunglasses",
    category: "Sunglasses",
    price: 12499,
    description:
      "Large sunglasses with thin metal frames and round details on the arms.",
    included: "Pouch and lens cloth included.",
    shape: "geometric",
    variants: [
      variant("smoke", "Smoky violet", "#777184", 43),
      variant("champagne", "Champagne", "#d3b891", 45),
      variant("rose", "Rose", "#c7819d", 50),
      variant("brown", "Brown gradient", "#805d44", 52),
      variant("blue", "Blue gradient", "#56758f", 54),
    ],
    addon: { name: "Presentation box", price: 5000 },
  },
  {
    id: "optical",
    name: "Everyday glasses",
    category: "Optical frames",
    price: 13500,
    description:
      "Fashion glasses with black or clear frames and gold or silver details.",
    included: "Pouch and lens cloth included. Prescription service by enquiry.",
    shape: "square",
    variants: [
      variant("black-gold", "Black / gold", "#25211a", 47),
      variant("crystal-silver", "Crystal / silver", "#ced1cf", 49),
      variant("black-silver", "Black / silver", "#292929", 51),
      variant("crystal-gold", "Crystal / gold", "#c8b694", 55),
    ],
  },
  {
    id: "cat-eye",
    name: "Cat-eye sunglasses",
    category: "Sunglasses",
    price: 10999,
    description: "Cat-eye sunglasses with black frames and gold-coloured arms.",
    included: "Ask us about packaging options.",
    shape: "cat",
    variants: [
      variant("tortoise", "Tortoise", "#704d30", 44),
      variant("peach", "Peach lens", "#ceae93", 46),
      variant("dark", "Midnight", "#202522", 48),
      variant("clear", "Clear lens", "#b4b0a1", 53),
    ],
  },
  {
    id: "spiral",
    name: "Spiral bangles",
    category: "Bracelets",
    price: 6500,
    description:
      "Spiral bangles with eight rows of stones. Choose your colour below.",
    included: "Choose your preferred finish.",
    shape: "spiral",
    variants: [
      variant("rainbow", "Multicolour / gold", "#b8883d", 69),
      variant("gold", "Clear / gold", "#cbaa57", 67),
      variant("silver", "Clear / silver", "#b5b8b6", 66),
      variant("onyx", "Black / gold", "#292718", 65),
    ],
  },
  {
    id: "anklet",
    name: "Chain anklets",
    category: "Anklets",
    price: 5500,
    description:
      "Chain anklets with beads, charms or pearls. Choose your style below.",
    included:
      "Select a design. Material and care details available on request.",
    shape: "anklet",
    variants: [
      variant("hearts", "Colourful hearts", "#b68138", 25),
      variant("charms", "Beads & charms", "#719b8e", 26),
      variant("drops", "Golden drops", "#c6a34e", 27),
      variant("pearl", "Pearl layers", "#ded9c9", 28),
    ],
  },
  {
    id: "watch",
    name: "POEDAGAR watch",
    category: "Watches",
    price: 38000,
    description:
      "POEDAGAR wristwatch with a metal strap. Available in five colours.",
    included:
      "Branded box, warranty card, extra battery and carrier bag included. Ask us for model-specific specifications.",
    shape: "watch",
    variants: [
      variant("green", "Rose gold / green", "#315249", 32),
      variant("gold", "Gold / black", "#baa051", 33),
      variant("red", "Silver / burgundy", "#8c303e", 34),
      variant("silver", "Silver / silver", "#b7b9b6", 35),
      variant("navy", "Rose gold / navy", "#35455d", 36),
    ],
  },
  {
    id: "necklace",
    name: "Heart necklace set",
    category: "Necklaces",
    price: 4000,
    description:
      "A chain necklace with a heart pendant. Five designs available.",
    included:
      "Matching studs pictured. Confirm set contents with us when ordering.",
    shape: "necklace",
    variants: [
      variant("butterfly", "Heart & butterfly", "#c4a24b", 57),
      variant("open", "Open heart", "#cfad55", 60),
      variant("infinity", "Infinity heart", "#cbb174", 61),
      variant("sculpted", "Sculpted heart", "#c3a046", 62),
      variant("pave", "Pavé heart", "#c6ab62", 63),
    ],
  },
  {
    id: "shield",
    name: "Shield sunglasses",
    category: "Sunglasses",
    price: null,
    description:
      "Large shield sunglasses with gold-coloured details. Ask us for the price.",
    included: "Message us for pricing and availability.",
    shape: "shield",
    variants: [
      variant("lilac", "Lilac", "#a491aa", 38),
      variant("brown", "Brown", "#865c46", 39),
      variant("sand", "Sand", "#c2b6a2", 40),
      variant("gradient", "Gradient", "#857a8a", 41),
      variant("blue", "Blue", "#525975", 42),
    ],
  },
];
export const money = (n: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(n);
