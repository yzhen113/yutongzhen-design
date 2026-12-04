import type { CSSProperties } from "react";
import Image from "next/image";
import { AutoplayVideo } from "@/components/AutoplayVideo";
import { DasherHero } from "@/components/projects/DasherHero";
import type { Project } from "@/lib/site";

export function ProjectMedia({ project }: { project: Project }) {
  if (project.href === "/projects/dasher") {
    return <DasherHero thumbnail />;
  }

  if (project.media.type === "video") {
    return (
      <div className="w-full overflow-hidden">
        <AutoplayVideo
          className="block h-auto w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
          src={project.media.src}
          poster={project.media.poster}
          playWhenVisible
          preload="metadata"
        />
      </div>
    );
  }

  const scale = project.media.scale ?? 1;

  return (
    <div
      className={[
        "relative aspect-[690/392] w-full overflow-hidden",
        project.media.src.startsWith("/media/doordash/") ? "bg-[#fcfcfc]" : "",
      ].join(" ")}
    >
      <Image
        src={project.media.src}
        alt={project.title}
        fill
        quality={100}
        // Eager, so a card that reappears on a filter switch has its image
        // ready (from cache) when the transition captures it, not a blank box.
        loading="eager"
        unoptimized={
          project.media.src.startsWith("/media/cmused/") ||
          project.media.src.startsWith("/media/doordash/") ||
          project.media.src.startsWith("/media/crimson/")
        }
        className="object-cover transition-transform duration-300 ease-out [transform:scale(var(--thumb-scale))] group-hover:[transform:scale(var(--thumb-hover-scale))]"
        style={
          {
            "--thumb-scale": String(scale),
            "--thumb-hover-scale": String(scale * 1.03),
          } as CSSProperties
        }
        sizes="(max-width: 1099px) 100vw, 50vw"
      />
    </div>
  );
}

export function ProjectMeta({ project }: { project: Project }) {
  return (
    <div className="flex flex-col gap-1 pt-[13px] text-[14px] leading-[18.2px] tracking-[0.14px]">
      <p className="text-foreground">{project.title}</p>
      <p className="text-foreground/70">{project.tags}</p>
    </div>
  );
}
