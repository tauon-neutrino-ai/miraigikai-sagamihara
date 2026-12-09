// 相模原の風景写真（写真はサイト運営者の撮影）。右下に場所の名前を小さく出す。
import Image, { type StaticImageData } from "next/image";
import greenTower from "@/assets/green-tower.webp";
import hirugatake from "@/assets/hirugatake.webp";
import illumillion from "@/assets/illumillion.webp";
import odako from "@/assets/odako.webp";
import sagamiharaParkNight from "@/assets/sagamihara-park-night.webp";
import sagamiharaPark from "@/assets/sagamihara-park.webp";
import sakuraDori from "@/assets/sakura-dori.webp";
import shibazakura from "@/assets/shibazakura.webp";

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
  sakuraDori: {
    src: sakuraDori,
    alt: "満開の桜がトンネルのように続く市役所さくら通り",
    caption: "市役所さくら通り",
    position: "50% 45%",
  },
  sagamiharaPark: {
    src: sagamiharaPark,
    alt: "県立相模原公園の噴水広場と、奥に見えるグリーンタワー",
    caption: "県立相模原公園",
    position: "50% 30%",
  },
  shibazakura: {
    src: shibazakura,
    alt: "相模川沿いに一面に咲く芝桜と桜",
    caption: "相模川の芝ざくら",
    position: "50% 55%",
  },
  sagamiharaParkNight: {
    src: sagamiharaParkNight,
    alt: "イルミネーションで彩られた夜の県立相模原公園",
    caption: "県立相模原公園（夜）",
    position: "60% 50%",
  },
  illumillion: {
    src: illumillion,
    alt: "さがみ湖イルミリオンの光で描かれた建物と噴水",
    caption: "さがみ湖イルミリオン",
    position: "50% 45%",
  },
  hirugatake: {
    src: hirugatake,
    alt: "夕焼けの蛭ヶ岳山頂の標柱と、遠くに見える富士山",
    caption: "蛭ヶ岳（丹沢の最高峰）",
    position: "45% 20%",
  },
  odako: {
    src: odako,
    alt: "相模の大凧まつりで、大凧を揚げる人たち",
    caption: "相模の大凧",
    position: "50% 35%",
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
