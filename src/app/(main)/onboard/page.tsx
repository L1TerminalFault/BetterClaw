"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { FaCircleNotch } from "react-icons/fa6";
import { GiCrabClaw } from "react-icons/gi";

import { isFirstTimeUsage, setNotFirstTime } from "@/lib/utils";

export default function Onboard() {
  const [ready, setReady] = useState(false);
  const [animate, setAnimate] = useState(false);
  const hasRun = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    if (!isFirstTimeUsage()) {
      router.replace("/chat");
      return;
    }

    setNotFirstTime();
    setReady(true);
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, [router]);

  return (
    <div className="flex w-full h-full p-6 sm:p-10 items-center justify-center">
      {!ready ? (
        <FaCircleNotch className="animate-spin size-8 text-orange-500/80" />
      ) : (
        <div
          className={`${
            animate ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          } duration-500 transition-all flex lg:p-14 max-lg:flex-col w-full max-w-5xl p-8 gap-10 items-center justify-center border bg-white/3 rounded-4xl border-white/8 shadow-2xl shadow-black/40`}
        >
          <div className="flex flex-col w-full gap-5">
            <div className="flex gap-4 items-center">
              <GiCrabClaw className="lg:size-18 size-14 text-orange-600 transition-all" />

              <div className="flex lg:text-5xl text-4xl text-gray-300">
                Better<span className="text-orange-500">Claw</span>
              </div>
            </div>

            <div className="gap-2.5 flex flex-col">
              <div className="text-gray-200 text-lg">
                A sleek UI for casual AI conversations powered by OpenRouter.
              </div>
              <div className="text-gray-400 text-sm leading-relaxed">
                Switch between multiple models, keep chats locally in your
                browser, or sign in to sync sessions to MongoDB.
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Link
                href="/chat"
                className="px-6 py-3 rounded-full border border-orange-500/30 bg-orange-600 text-white font-medium transition-colors hover:bg-orange-500"
              >
                Start a Chat
              </Link>
            </div>
          </div>

          <div className="min-w-1/3 p-4 pt-12 pb-4 bg-black/50 flex flex-1 w-full rounded-3xl border border-white/6">
            <div className="flex flex-col w-full gap-3">
              <div className="w-full flex flex-col items-end gap-1">
                <div className="bg-white/8 px-4 py-2 mr-3 rounded-full rounded-br-sm text-sm">
                  Hey, how are you doing?
                </div>
                <div className="p-1.5 bg-white/5 mr-1 rounded-full" />
                <div className="p-0.5 bg-white/8 rounded-full" />
              </div>

              <div className="w-full flex flex-col items-start gap-1">
                <div className="bg-orange-300/8 px-4 py-2 rounded-full ml-3 rounded-bl-sm text-sm">
                  How can I help today?
                </div>
                <div className="p-1.5 bg-orange-400/10 ml-1 rounded-full" />
                <div className="p-0.5 bg-orange-500/15 rounded-full" />
              </div>

              <div className="w-full text-white/40 bg-white/5 shadow-md shadow-black/40 p-3.5 px-5 rounded-full text-sm mt-2">
                Say something...
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
