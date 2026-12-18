import { LinkCircle } from "@/components/LinkCircle";
import { LinkScribble } from "@/components/LinkScribble";

/** Bio link with a hand-drawn underline or loop that strokes on when hovered. */
export function BioLink({
  href,
  children,
  scribble = "flat",
}: {
  href: string;
  children: React.ReactNode;
  scribble?: "flat" | "short" | "loop" | "circle";
}) {
  return (
    <a className="plain-link scribble-link" href={href} target="_blank" rel="noreferrer">
      {children}
      {scribble === "circle" ? <LinkCircle /> : <LinkScribble variant={scribble} />}
    </a>
  );
}
