"use client";

/** Feed hero banner — restrained 3-slide intro, no autoplay spam. */
import Link from "next/link";
import { useState } from "react";
import { KajKoriMark } from "./logo";
import { IconCheck } from "./icons";

const SLIDES = [
  {
    title: (
      <>
        আপনার কাজ,
        <br />
        <em>আপনার মানুষের সাথে যুক্ত হোন</em>
      </>
    ),
    sub: "কাজ খুঁজুন, কাজ দিন — সব এক জায়গায়",
  },
  {
    title: (
      <>
        এক অ্যাকাউন্টেই
        <br />
        <em>কাজ দিন ও কাজ নিন</em>
      </>
    ),
    sub: "কাজদাতাও আপনি, কর্মীও আপনি — কোনো আলাদা অ্যাকাউন্ট নয়",
  },
  {
    title: (
      <>
        নিজের এলাকায়
        <br />
        <em>কাছাকাছি কাজ খুঁজে নিন</em>
      </>
    ),
    sub: "ঢাকা থেকে সারা দেশ — বিশ্বস্ত মানুষের সঙ্গে সরাসরি যোগাযোগ",
  },
];

export default function HeroBanner() {
  const [i, setI] = useState(0);
  const slide = SLIDES[i];
  return (
    <section className="heroBanner" aria-roledescription="carousel" aria-label="KajKori পরিচিতি">
      <div className="heroCopy">
        <h1>{slide.title}</h1>
        <p>{slide.sub}</p>
        <Link href="/signup" className="heroCta">
          শুরু করুন <span aria-hidden>→</span>
        </Link>
        <div className="heroDots" role="tablist" aria-label="স্লাইড">
          {SLIDES.map((_, idx) => (
            <button
              key={idx}
              role="tab"
              aria-selected={idx === i}
              aria-label={`স্লাইড ${idx + 1}`}
              className={idx === i ? "active" : ""}
              onClick={() => setI(idx)}
            />
          ))}
        </div>
      </div>
      <div className="heroArt" aria-hidden>
        <div className="heroMark">
          <KajKoriMark size={132} tile={false} color="#FFFFFF" />
        </div>
        <ul className="heroChecks">
          <li>
            <IconCheck /> কাজ পোস্ট
          </li>
          <li>
            <IconCheck /> কাজ খোঁজুন
          </li>
          <li>
            <IconCheck /> সংযোগ হোন
          </li>
          <li>
            <IconCheck /> আয় করুন
          </li>
        </ul>
      </div>
    </section>
  );
}
