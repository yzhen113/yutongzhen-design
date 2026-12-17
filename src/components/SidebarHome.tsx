"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { ProjectMedia, ProjectMeta } from "@/components/ProjectCardParts";
import { ProjectMorph } from "@/components/ProjectMorph";
import { useHomeScrollMemory } from "@/components/HomeScrollMemory";
import { filterFromPath, type ProjectFilter } from "@/components/SidebarShell";
import { pageHeadingClass } from "@/lib/pageHeading";
import { projects, type Project } from "@/lib/site";

/** Order on the All view: evenly spaced, with product and experience work mixed. */
const ALL_ORDER = [
  "/projects/dasher",
  "/projects/cmu-out-loud",
  "/projects/bumble",
  "/projects/turning-toward",
  "/projects/tom",
  "/projects/cmused",
  "/projects/hybrid-exhibition-james-jean",
];

function projectsFor(filter: ProjectFilter): Project[] {
  if (filter !== "all") return projects.filter((project) => project.category === filter);
  const ordered = ALL_ORDER.flatMap((href) => projects.filter((project) => project.href === href));
  // Anything not listed (e.g. a new project) follows in the site's order.
  return [...ordered, ...projects.filter((project) => !ALL_ORDER.includes(project.href ?? ""))];
}

/** A name-safe id for a project (its URL slug, or its title). */
const slugFor = (project: Project) =>
  (project.href?.split("/").pop() ?? project.title).toLowerCase().replace(/[^a-z0-9]+/g, "-");

const headingFor = (filter: ProjectFilter) =>
  filter === "product" ? "Product" : filter === "experience" ? "Experience" : "Projects";

function Card({
  project,
  hovered,
  onHover,
}: {
  project: Project;
  hovered: boolean;
  onHover: (title: string | null) => void;
}) {
  const body = (
    <>
      {project.href ? (
        <ProjectMorph href={project.href}>
          <div className="overflow-hidden">
            <ProjectMedia project={project} />
          </div>
        </ProjectMorph>
      ) : (
        <div className="overflow-hidden">
          <ProjectMedia project={project} />
        </div>
      )}
      <div className={hovered ? "[&_p:first-child]:text-[var(--nav-active)]" : ""}>
        <ProjectMeta project={project} />
      </div>
    </>
  );

  return (
    <div
      className="filter-card"
      // Its own snapshot when the filter changes (see globals.css).
      style={{ "--filter-card": `filter-${slugFor(project)}` } as CSSProperties}
      onMouseEnter={() => onHover(project.title)}
      onMouseLeave={() => onHover(null)}
    >
      {project.href ? (
        <Link href={project.href} className="group block w-full">
          {body}
        </Link>
      ) : (
        <div className="group block w-full">{body}</div>
      )}
    </div>
  );
}

/** Home, Product and Experience: the project grid (the sidebar comes from the route group's layout). */
export function SidebarHome() {
  const pathname = usePathname();
  const filter = filterFromPath(pathname) ?? "all";
  useHomeScrollMemory(pathname);
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <>
      <h1 className={pageHeadingClass}>{headingFor(filter)}</h1>
      {/* A narrower sidebar opens a second column when the content has room. */}
      <div className="sidebar-project-grid grid grid-cols-1 gap-x-5 gap-y-[33px]">
        {projectsFor(filter).map((project) => (
          <Card
            key={project.title}
            project={project}
            hovered={hovered === project.title}
            onHover={setHovered}
          />
        ))}
      </div>
    </>
  );
}

/**
 * Home, Product and Experience share one grid, kept here in the layout
 * rather than on each page, so switching the filter only adds and removes
 * cards: the ones that stay (and their videos and animations) carry on.
 */
export function HomeGridSlot({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return filterFromPath(pathname) ? <SidebarHome /> : children;
}
