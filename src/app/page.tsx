"use client";

import { useRouter } from "next/navigation";
import { GiCrabClaw } from "react-icons/gi";
import { useState, useEffect } from "react";

export default function Home() {
  const [animate, setAnimate] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const animFrame = requestAnimationFrame(() => setAnimate(true));
    const redirectTimeout = setTimeout(() => {
      router.replace("/onboard");
    }, 2500);

    return () => {
      cancelAnimationFrame(animFrame);
      clearTimeout(redirectTimeout);
    };
  }, [router]);

  return (
    <div className="transition-all w-full h-full gap-6 flex bg-white/0 items-center justify-center">
      <div
        className={`${
          animate ? "scale-100 opacity-100" : "scale-110 opacity-0"
        } duration-1000 transition-all flex gap-6 items-center justify-center`}
      >
        <GiCrabClaw
          className={`${
            animate ? "text-orange-700" : "text-orange-500"
          } delay-700 duration-700 transition-all size-24 sm:size-30`}
        />
        <div
          className={`${
            animate ? "max-w-100" : "max-w-0"
          } overflow-hidden delay-500 duration-700 transition-all text-gray-400 text-5xl sm:text-6xl`}
        >
          Better
          <span
            className={`${
              animate ? "text-orange-600" : ""
            } delay-1000 duration-500 transition-all`}
          >
            Claw
          </span>
        </div>
      </div>
    </div>
  );
}
