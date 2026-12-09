import { Component, useRef } from "react";
import type { ReactNode } from "react";
import { useWaterDistortion } from "../../hooks/useWaterDistortion";
import BackgroundSculpture from "./BackgroundSculpture";
import "./WhiteRoom.css";

type BoundaryState = { hasError: boolean };

class SculptureBoundary extends Component<
  { children: ReactNode },
  BoundaryState
> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export default function WhiteRoom() {
  const turbulenceRef = useRef<SVGFETurbulenceElement | null>(null);
  const displacementRef = useRef<SVGFEDisplacementMapElement | null>(null);

  useWaterDistortion({ turbulenceRef, displacementRef });

  return (
    <div className="white-room" aria-hidden="true">
      <div className="back-wall" />
      <div className="floor" />
      <div className="ambient-shadow" />
      <SculptureBoundary>
        <BackgroundSculpture />
      </SculptureBoundary>

      <svg className="filter-definitions" focusable="false">
        <filter
          id="water-distortion"
          x="-20%"
          y="-30%"
          width="140%"
          height="160%"
        >
          <feTurbulence
            ref={turbulenceRef}
            type="fractalNoise"
            baseFrequency="0.013 0.038"
            numOctaves="2"
            seed="8"
            result="noise"
          />
          <feDisplacementMap
            ref={displacementRef}
            in="SourceGraphic"
            in2="noise"
            scale="0"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </svg>
    </div>
  );
}
