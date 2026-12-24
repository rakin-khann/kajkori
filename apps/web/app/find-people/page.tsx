import AppShell from "../../components/app-shell";
import RightRail from "../../components/right-rail";
import Avatar from "../../components/avatar";
import { DEMO_PEOPLE } from "@kajkori/shared";
import { IconLocation, IconVerified } from "../../components/icons";

export const metadata = { title: "মানুষ খুঁজুন" };

export default function FindPeoplePage() {
  return (
    <AppShell rail={<RightRail />}>
      <div className="pageHead card sectionCard">
        <div>
          <h1>মানুষ খুঁজুন</h1>
          <p>দক্ষ মানুষ ও কাজদাতাদের প্রোফাইল ঘুরে দেখুন।</p>
        </div>
      </div>

      <section className="card sectionCard" aria-label="সার্চ ও ফিল্টার">
        <div className="chipCloud">
          <button className="chip" style={{ background: "var(--primary)", color: "#fff" }}>
            সব
          </button>
          <button className="chip">অনলাইন</button>
          <button className="chip">যাচাইকৃত</button>
          <button className="chip">ঢাকা</button>
          <button className="chip">ডিজাইন</button>
          <button className="chip">ডেলিভারি</button>
          <button className="chip">শিক্ষা</button>
        </div>
      </section>

      <div className="peopleGrid">
        {DEMO_PEOPLE.map((p) => (
          <article key={p.id} className="personCard card">
            <Avatar name={p.name} size={64} online={p.online} />
            <b>
              {p.name}
              {p.verified && <IconVerified width={14} height={14} />}
            </b>
            <span className="role">{p.headline}</span>
            <span className="loc">
              <IconLocation width={13} height={13} style={{ verticalAlign: -2 }} /> {p.location}
            </span>
            <div className="personSkills">
              {p.skills.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
            <button className="btn btnSoft btnSm">ফলো করুন</button>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
