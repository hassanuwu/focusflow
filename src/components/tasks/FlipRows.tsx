"use client";
import { Component, createRef } from "react";
import { Flip, gsap, MOTION_OK } from "@/lib/gsap";

type Props = { children: React.ReactNode };
type Place = { row: HTMLElement; top: number; left: number; width: number };
type Before = { state: Flip.FlipState; places: Place[] };

/** When one row leaves, it lifts off the glass and the others close the gap.
 *  Everything that should move carries data-flip-id.
 *  A class, because only getSnapshotBeforeUpdate can measure right before React changes the page. */
export class FlipRows extends Component<Props> {
  private root = createRef<HTMLDivElement>();

  private rows() {
    return gsap.utils.toArray<HTMLElement>("[data-flip-id]", this.root.current);
  }

  getSnapshotBeforeUpdate(): Before | null {
    const rows = this.rows();
    if (rows.length === 0 || !window.matchMedia(MOTION_OK).matches) return null;
    const root = this.root.current!.getBoundingClientRect();
    const places = rows.map((row) => {
      const { top, left, width } = row.getBoundingClientRect();
      return { row, top: top - root.top, left: left - root.left, width };
    });
    const state = Flip.getState(rows);
    // Measured mid-slide first, then finished, so a second tick continues from what is on screen.
    Flip.killFlipsOf(rows);
    return { state, places };
  }

  componentDidUpdate(_props: Props, _state: unknown, before: Before | null) {
    if (!before) return;
    const gone = before.places.filter(({ row }) => !row.isConnected);
    // A filter takes many rows away at once. Only a single one, just ticked, gets its own goodbye.
    const ticked = gone.filter(({ row }) => row.tagName === "LI").length === 1;
    if (ticked) gone.forEach((place) => lift(place, this.root.current!));
    Flip.from(before.state, {
      targets: this.rows(),
      duration: 0.55,
      delay: ticked ? 0.18 : 0,
      ease: "power3.inOut",
      onEnter: (added) => gsap.fromTo(added, { opacity: 0 }, { opacity: 1, duration: 0.3, clearProps: "opacity" }),
    });
  }

  render() {
    return (
      <div ref={this.root} className="relative">
        {this.props.children}
      </div>
    );
  }
}

/** React has let go of this row, so it can be put back for a moment, only to be seen leaving. */
function lift({ row, top, left, width }: Place, root: HTMLElement) {
  row.removeAttribute("data-flip-id");
  row.inert = true;
  row.ariaHidden = "true";
  gsap.set(row, { clearProps: "all" });
  Object.assign(row.style, { position: "absolute", top: `${top}px`, left: `${left}px`, width: `${width}px`, margin: "0", listStyle: "none" });
  root.append(row);
  gsap.to(row, { y: -30, opacity: 0, filter: "blur(8px)", duration: 0.5, ease: "power2.in", onComplete: () => row.remove() });
}
