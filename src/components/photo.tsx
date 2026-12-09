// 相模原の風景写真（写真はサイト運営者の撮影）。右下に場所の名前を小さく出す。
import Image, { type StaticImageData } from "next/image";
import greenTower from "@/assets/green-tower.webp";

export type SitePhoto = {
  src: StaticImageData;
  alt: string;
  caption: string;
  /** 写真のどこを見せるか（横 縦） */
  position?: string;
};

/** 各ページの見出しに使う写真。ページごとに写真を変えるときは、ここに足して PageTitle の photo で指定する */
export const PAGE_PHOTOS = {
  greenTower: {
    src: greenTower,
    alt: "あじさいの奥にそびえる麻溝公園のグリーンタワー",
    caption: "麻溝公園",
    position: "50% 10%",
  },
} satisfies Record<string, SitePhoto>;

export type PagePhotoName = keyof typeof PAGE_PHOTOS;

export function Photo({
  photo,
  className = "",
  priority = false,
  sizes,
}: {
  photo: SitePhoto;
  className?: string;
  priority?: boolean;
  sizes: string;
}) {
  return (
    <figure className={`relative overflow-hidden ${className}`}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        priority={priority}
        placeholder="blur"
        sizes={sizes}
        className="object-cover"
        style={{ objectPosition: photo.position ?? "50% 50%" }}
      />
      <figcaption className="absolute right-0 bottom-0 rounded-tl-md bg-black/45 px-2 py-0.5 text-[11px] text-white">
        {photo.caption}
      </figcaption>
    </figure>
  );
}
