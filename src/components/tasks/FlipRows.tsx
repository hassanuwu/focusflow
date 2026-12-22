"use client";
import { Component, createRef } from "react";
import { Flip, gsap, MOTION_OK } from "@/lib/gsap";

type Props = { children: React.ReactNode; className?: string };

/** When a row leaves or changes group, the others slide to their new place.
 *  Everything that should slide carries data-flip-id.
 *  A class, because only getSnapshotBeforeUpdate can measure right before React changes the page. */
export class FlipRows extends Component<Props> {
  private root = createRef<HTMLDivElement>();

  private rows() {
    return gsap.utils.toArray<HTMLElement>("[data-flip-id]", this.root.current);
  }

  getSnapshotBeforeUpdate() {
    const rows = this.rows();
    if (rows.length === 0 || !window.matchMedia(MOTION_OK).matches) return null;
    const before = Flip.getState(rows);
    // Measured mid-slide first, then finished, so a second tick continues from what is on screen.
    Flip.killFlipsOf(rows);
    return before;
  }

  componentDidUpdate(_props: Props, _state: unknown, before: Flip.FlipState | null) {
    if (!before) return;
    Flip.from(before, {
      targets: this.rows(),
      duration: 0.35,
      ease: "power2.out",
      onEnter: (added) => gsap.fromTo(added, { opacity: 0 }, { opacity: 1, duration: 0.25, clearProps: "opacity" }),
    });
  }

  render() {
    return (
      <div ref={this.root} className={this.props.className}>
        {this.props.children}
      </div>
    );
  }
}
