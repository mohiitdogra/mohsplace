
import { useEffect, useRef } from "react";
import "./Cursor.css";

const PARTICLE_COUNT = 6;

export default function Cursor() {
  const particlesRef = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const positions = Array.from(
      { length: PARTICLE_COUNT },
      () => ({ x: -100, y: -100 })
    );

    let targetX = -100;
    let targetY = -100;
    let frameId = 0;

    const handlePointerMove = (event: PointerEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
    };

    const animate = () => {
      positions.forEach((particle, index) => {
        const previous = index === 0
          ? { x: targetX, y: targetY }
          : positions[index - 1];

        const speed = index === 0 ? 0.22 : 0.18;

        particle.x += (previous.x - particle.x) * speed;
        particle.y += (previous.y - particle.y) * speed;

        const element = particlesRef.current[index];

        if (element) {
          element.style.transform =
            `translate3d(${particle.x}px, ${particle.y}px, 0)`;
        }
      });

      frameId = requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", handlePointerMove);
    frameId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <div className="cursor-trail" aria-hidden="true">
      {Array.from({ length: PARTICLE_COUNT }).map((_, index) => (
        <div
          key={index}
          ref={(element) => {
            if (element) particlesRef.current[index] = element;
          }}
          className="cursor-trail-particle"
          style={{
            opacity: 0.16 - index * 0.018,
            width: `${22 - index * 2}px`,
            height: `${22 - index * 2}px`,
          }}
        />
      ))}
    </div>
  );
}
