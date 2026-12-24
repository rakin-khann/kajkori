"use client";

/**
 * Social job post card — every job appears as a feed post with the primary
 * action "কাজটি করতে চাই" (Contact Request) right on the card.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { relativeTimeBn, type DemoJobPost } from "@kajkori/shared";
import Avatar from "./avatar";
import {
  IconBookmark,
  IconCalendar,
  IconComment,
  IconHeart,
  IconLocation,
  IconMore,
  IconSend,
  IconShare,
  IconVerified,
} from "./icons";

export default function JobPostCard({ post, compact = false }: { post: DemoJobPost; compact?: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [liked, setLiked] = useState(false);
  const [contacted, setContacted] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  function contact() {
    // Honest behaviour: no session yet → route to auth instead of faking a request.
    setNotice("কন্টাক্ট রিকোয়েস্ট পাঠাতে লগ ইন দরকার — এখনো কোনো রিকোয়েস্ট পাঠানো হয়নি।");
    setContacted(true);
    setTimeout(() => router.push("/login"), 900);
  }

  return (
    <article className={`postCard card ${compact ? "compact" : ""}`}>
      <header className="postHead">
        <Avatar name={post.author.name} size={44} />
        <div className="postWho">
          <b>
            {post.author.name}
            {post.author.verified && (
              <span className="verified" title="যাচাইকৃত">
                <IconVerified width={15} height={15} />
              </span>
            )}
          </b>
          <small>
            {relativeTimeBn(post.createdAt)} · {post.author.location}
          </small>
        </div>
        <button className="iconBtn" aria-label="আরও অপশন">
          <IconMore />
        </button>
      </header>

      <div className="postBody">
        <h3 className="postTitle">{post.title}</h3>
        <p className="postText">{post.description}</p>

        <div className="postMeta">
          <span className="metaPill metaBudget">{post.budgetLabel}</span>
          <span className="metaPill">
            <IconLocation width={14} height={14} /> {post.location}
          </span>
          <span className="metaPill">
            <IconCalendar width={14} height={14} /> {post.deadlineLabel}
          </span>
          <span className="metaPill metaCat">{post.categoryName}</span>
        </div>

        {post.imagePrompt && <div className="postImage">{post.imagePrompt}</div>}
      </div>

      <div className="postStats">
        <span className="reactStack" aria-hidden>
          <i className="reactLike">👍</i>
          <i className="reactLove">❤️</i>
        </span>
        <span>{liked ? post.reactions + 1 : post.reactions}</span>
        <span className="postStatsRight">
          {post.comments}টি মন্তব্য · {post.shares}টি শেয়ার
        </span>
      </div>

      <div className="postActions">
        <button className={liked ? "active" : ""} onClick={() => setLiked((v) => !v)} aria-pressed={liked}>
          <IconHeart /> লাইক
        </button>
        <button>
          <IconComment /> মন্তব্য
        </button>
        <button onClick={() => setSaved((v) => !v)} aria-pressed={saved} className={saved ? "active" : ""}>
          <IconBookmark /> {saved ? "সেভ হয়েছে" : "সেভ"}
        </button>
        <button>
          <IconShare /> শেয়ার
        </button>
        <button className="contactBtn" onClick={contact} disabled={contacted}>
          <IconSend /> {contacted ? "অপেক্ষা করুন…" : "কাজটি করতে চাই"}
        </button>
      </div>

      {notice && (
        <p className="postNotice" role="status">
          {notice}
        </p>
      )}
    </article>
  );
}
