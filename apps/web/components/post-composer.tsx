"use client";

/**
 * Post composer — social entry point for publishing a job post.
 * Opens the real publish modal; honest gates for missing session or
 * unverified identity (no fake success).
 */
import { useState } from "react";
import Link from "next/link";
import { useAuth } from "../lib/auth";
import Avatar from "./avatar";
import JobPublishModal from "./job-publish-modal";
import { IconBriefcase, IconCamera, IconSend } from "./icons";

export default function PostComposer() {
  const { user, profile, loading } = useAuth();
  const [open, setOpen] = useState(false);

  const name = profile?.full_name || user?.email || "ব্যবহারকারী";
  const verified = Boolean(profile?.is_verified);

  return (
    <>
      <section className="composer card" aria-label="নতুন পোস্ট">
        <div className="composerTop">
          <Avatar name={name} src={profile?.avatar_url} size={44} />
          {loading ? (
            <span className="composerPrompt">লোড হচ্ছে…</span>
          ) : user ? (
            <button className="composerPrompt" onClick={() => setOpen(true)}>
              কী দরকার? একটা কাজের পোস্ট লিখুন…
            </button>
          ) : (
            <Link href="/login" className="composerPrompt">
              কাজ পোস্ট করতে লগ ইন করুন…
            </Link>
          )}
        </div>
        <div className="composerActions">
          <button className="btn btnGhost btnSm" onClick={() => (user ? setOpen(true) : (window.location.href = "/login"))}>
            <IconBriefcase width={16} height={16} /> কাজ পোস্ট করুন
          </button>
          <span className="btn btnGhost btnSm" aria-hidden>
            <IconCamera width={16} height={16} /> ছবি যুক্ত
          </span>
          <span className="btn btnGhost btnSm" aria-hidden>
            <IconSend width={16} height={16} /> যোগাযোগ
          </span>
        </div>
        {user && !verified && (
          <p className="postNotice" role="status">
            কাজ পোস্ট করতে পরিচয় যাচাই সম্পন্ন করতে হবে — <Link href="/profile">প্রোফাইলে ডকুমেন্ট জমা দিন</Link>।
          </p>
        )}
      </section>

      <JobPublishModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
