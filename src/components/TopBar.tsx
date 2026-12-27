"use client";

import { GiCrabClaw as Icon } from "react-icons/gi";
import { useState, useEffect } from "react";
import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";

export default function TopBar() {
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="fixed w-full top-0 z-40 px-4 sm:px-6 pt-4 left-0 flex justify-center pointer-events-none">
      <div className="pointer-events-auto flex w-full items-center justify-between backdrop-blur-2xl bg-[#181818]/80 border border-white/8 max-w-6xl rounded-full shadow-xl shadow-black/40 p-1.5">
        <div className="transition-colors hover:bg-white/5 rounded-full">
          <Link
            href="/chat"
            className={`flex gap-3 ${
              animate ? "max-w-52" : "max-w-0"
            } duration-700 transition-all overflow-hidden items-center py-1 px-4`}
          >
            <div className="flex gap-2.5 items-center whitespace-nowrap">
              <Icon
                className={`text-orange-500 ${
                  animate ? "scale-100" : "scale-0"
                } duration-500 transition-transform size-5`}
              />
              <div className="text-base sm:text-lg text-gray-300 font-medium">
                Better<span className="text-orange-500">Claw</span>
              </div>
            </div>
            <div className="bg-orange-500 rounded-full blur-[1px] animate-pulse p-1 shrink-0" />
          </Link>
        </div>

        <Show when="signed-out">
          <SignInButton mode="modal">
            <button
              type="button"
              className="rounded-full px-5 py-1.5 text-sm font-medium bg-orange-600/90 text-white transition-colors hover:bg-orange-500 cursor-pointer"
            >
              Log in
            </button>
          </SignInButton>
        </Show>

        <Show when="signed-in">
          <div className="px-2 flex items-center">
            <UserButton
              showName
              appearance={{
                elements: {
                  userButtonOuterIdentifier: {
                    color: "#a1a1aa",
                  },
                },
              }}
            />
          </div>
        </Show>
      </div>
    </div>
  );
}
