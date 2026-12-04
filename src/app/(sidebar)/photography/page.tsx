import Image from "next/image";
import { RecentTravelsMark } from "@/components/RecentTravelsMark";

export const metadata = {
  title: "Yutong Zhen - Photography",
  description:
    "Yutong Zhen is an interaction designer studying Design, HCI, and Physical Computing at Carnegie Mellon. Previously designing at DoorDash.",
};

const TRAVEL_LEFT = [
  {
    src: "/media/about/travel-l1.jpg",
    alt: "Tokyo Tower seen through trees",
    title: "Tokyo",
    width: 1365,
    height: 2048,
    portrait: true,
  },
  {
    src: "/media/about/travel-l2.jpg",
    alt: "Torii gate and paper streamers in Enoshima",
    title: "Enoshima",
    width: 2048,
    height: 1365,
    portrait: false,
  },
  {
    src: "/media/about/travel-l3.jpg",
    alt: "Two dogs resting on the sand in Kenting",
    title: "Kenting",
    width: 1365,
    height: 2048,
    portrait: true,
  },
  {
    src: "/media/about/travel-otaru.jpg",
    alt: "Snow-covered Otaru seen from above the harbor",
    title: "Otaru",
    width: 2048,
    height: 1365,
    portrait: false,
  },
  {
    src: "/media/about/travel-yosemite.jpg",
    alt: "Half Dome above a pine forest and meadow in Yosemite",
    title: "Yosemite",
    width: 1365,
    height: 2048,
    portrait: true,
    // Cropped to end level with the last two photos on the right.
    fill: true,
  },
] as const;

const TRAVEL_RIGHT = [
  {
    src: "/media/about/travel-r1.jpg",
    alt: "Sunset silhouettes along the water in Kamakura",
    title: "Kamakura",
    width: 2048,
    height: 1365,
    portrait: false,
  },
  {
    src: "/media/about/travel-r2.jpg",
    alt: "Niagara Falls from the water's edge",
    title: "Niagara Falls",
    width: 1365,
    height: 2048,
    portrait: true,
  },
  {
    src: "/media/about/travel-r3.jpg",
    alt: "Orange cat on a sidewalk in Tainan",
    title: "Tainan",
    width: 2048,
    height: 1365,
    portrait: false,
  },
  {
    src: "/media/about/travel-r4.jpg",
    alt: "Corner apartment building and yellow cab in NYC",
    title: "NYC",
    width: 2048,
    height: 3072,
    portrait: true,
  },
  {
    src: "/media/about/travel-temple.jpg",
    alt: "Curved temple roof ridges with carved figures and orange tiles against a blue sky",
    title: "孔廟",
    width: 2048,
    height: 1153,
    portrait: false,
  },
  {
    src: "/media/about/travel-hualien.jpg",
    alt: "Green cliffs dropping into a turquoise sea along the Hualien coast",
    title: "Hualien",
    width: 2048,
    height: 1365,
    portrait: false,
  },
] as const;

function TravelPhoto({
  src,
  alt,
  title,
  width,
  height,
  portrait,
  fill = false,
  priority = false,
  sizes = "(max-width: 809px) 100vw, 50vw",
}: {
  src: string;
  alt: string;
  title?: string;
  width: number;
  height: number;
  portrait: boolean;
  /** Stretch to the rest of the column's height instead of a fixed ratio. */
  fill?: boolean;
  priority?: boolean;
  sizes?: string;
}) {
  // A filling photo keeps its own ratio in the single phone column.
  const shape = fill
    ? "aspect-[2/3] min-[810px]:aspect-auto min-[810px]:flex-1"
    : portrait
      ? "aspect-[2/3]"
      : "aspect-[3/2]";
  return (
    <figure className={`group relative w-full overflow-hidden ${shape}`}>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={`${fill ? "absolute inset-0 " : ""}h-full w-full object-cover`}
        sizes={sizes}
        priority={priority}
        quality={95}
      />
      {title ? (
        <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] flex translate-y-full flex-col gap-1 p-4 text-[14px] leading-[18.2px] tracking-[0.14px] text-white transition-[translate] duration-[400ms] ease-[cubic-bezier(0.44,0,0.56,1)] group-hover:translate-y-0 motion-reduce:translate-y-0">
          <p>{title}</p>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** Photography, laid out for the sidebar's content column (the sidebar comes from the layout). */
export default function AboutPage() {
  return (
    <>
      <h1 className="sr-only">Photography</h1>

      <section>
        {/* Heading on the left, camera credit on the right. The credit drops 4px
            so its baseline meets the bottom of the handwritten "TRAVELS". */}
        <div className="flex items-end justify-between gap-3">
          <RecentTravelsMark />
          <p className="translate-y-[4px] text-right text-[14px] leading-[18.2px] tracking-[0.14px] text-[#7e7e7e]">
            Shot on Fujifilm X-S20 &amp; Sony RX100 VII
          </p>
        </div>
        {/* Two columns from 810px; one on phones. */}
        <div className="mt-3 grid grid-cols-1 gap-5 min-[810px]:grid-cols-2">
          <div className="flex flex-col gap-5">
            {TRAVEL_LEFT.map((photo, index) => (
              <TravelPhoto key={photo.src} {...photo} priority={index === 0} />
            ))}
          </div>
          <div className="flex flex-col gap-5">
            {TRAVEL_RIGHT.map((photo) => (
              <TravelPhoto key={photo.src} {...photo} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
