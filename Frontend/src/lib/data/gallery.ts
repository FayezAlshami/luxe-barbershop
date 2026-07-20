import type { GalleryImage } from "@/types";

const q = "w=800&q=82";

export const galleryImages: GalleryImage[] = [
  {
    id: "g1",
    src: `https://images.unsplash.com/photo-1621605815971-fbc98d665033?${q}`,
    alt: "Barber cutting hair with precision",
    width: 600,
    height: 800,
    category: "haircut",
  },
  {
    id: "g2",
    src: `https://images.unsplash.com/photo-1585747860715-2ba37e788b70?${q}`,
    alt: "Luxury barbershop interior",
    width: 800,
    height: 600,
    category: "interior",
  },
  {
    id: "g3",
    src: `https://images.unsplash.com/photo-1503951914875-452162b0f3f1?${q}`,
    alt: "Perfect fade haircut",
    width: 600,
    height: 750,
    category: "haircut",
  },
  {
    id: "g4",
    src: `https://images.unsplash.com/photo-1599351431202-1e0f0137899a?${q}`,
    alt: "Classic barbershop atmosphere",
    width: 800,
    height: 600,
    category: "atmosphere",
  },
  {
    id: "g5",
    src: `https://images.unsplash.com/photo-1560066984-138dadb4c035?${q}`,
    alt: "Barber tools and accessories",
    width: 600,
    height: 800,
    category: "tools",
  },
  {
    id: "g6",
    src: `https://images.unsplash.com/photo-1622286342621-4bd786c2447c?${q}`,
    alt: "Beard styling and grooming",
    width: 800,
    height: 600,
    category: "haircut",
  },
  {
    id: "g7",
    src: `https://images.unsplash.com/photo-1512864084360-7c0c4d8d4179?${q}`,
    alt: "Barber scissors and razor",
    width: 600,
    height: 900,
    category: "tools",
  },
  {
    id: "g8",
    src: `https://images.unsplash.com/photo-1582095133179-bfd08e2fd6b3?${q}`,
    alt: "Modern barbershop interior",
    width: 800,
    height: 600,
    category: "interior",
  },
  {
    id: "g9",
    src: `https://images.unsplash.com/photo-1453396450673-3fe83d2db2c4?${q}`,
    alt: "Hot towel shave experience",
    width: 600,
    height: 800,
    category: "haircut",
  },
  {
    id: "g10",
    src: `https://images.unsplash.com/photo-1493256338651-d82f7acb2b38?${q}`,
    alt: "Atmospheric barbershop lighting",
    width: 800,
    height: 600,
    category: "atmosphere",
  },
  {
    id: "g11",
    src: `https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?${q}`,
    alt: "Premium barber products",
    width: 600,
    height: 750,
    category: "tools",
  },
  {
    id: "g12",
    src: `https://images.unsplash.com/photo-1604654894610-df63bc536371?${q}`,
    alt: "Classic men's haircut",
    width: 800,
    height: 600,
    category: "haircut",
  },
];

export const getGalleryPreview = (count = 6) => galleryImages.slice(0, count);
