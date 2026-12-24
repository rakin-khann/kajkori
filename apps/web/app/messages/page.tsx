import AppShell from "../../components/app-shell";
import Avatar from "../../components/avatar";
import { DEMO_PEOPLE } from "@kajkori/shared";
import { IconChat } from "../../components/icons";

export const metadata = { title: "মেসেজ" };

export default function MessagesPage() {
  return (
    <AppShell wide>
      <div className="card messagesLayout">
        <div className="convoList">
          <h2>মেসেজ</h2>
          {DEMO_PEOPLE.slice(0, 5).map((p, i) => (
            <button key={p.id} className={`convoItem ${i === 0 ? "active" : ""}`}>
              <Avatar name={p.name} size={42} online={p.online} />
              <span>
                <b>{p.name}</b>
                <small>{i === 0 ? "আসসালামু আলাইকুম, কাজটি কি হয়েছে?" : `${p.headline}`}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="threadPane">
          <div className="threadHead">
            <Avatar name={DEMO_PEOPLE[0].name} size={38} />
            <div>
              <b style={{ fontSize: 14 }}>{DEMO_PEOPLE[0].name}</b>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>অনলাইন</div>
            </div>
          </div>
          <div className="threadBody">
            <div className="emptyState" style={{ padding: 20 }}>
              <span className="emptyIcon">
                <IconChat />
              </span>
              <b>কথোপকথন শুরু করুন</b>
              <p>
                কোনো কাজে যোগাযোগের রিকোয়েস্ট পাঠালে বা কাউকে মেসেজ দিলে কথোপকথন এখানে দেখা যাবে। রিয়েলটাইম মেসেজিং
                Supabase Realtime দিয়ে Part 2-তে চালু হবে।
              </p>
            </div>
          </div>
          <div className="threadFoot">
            <input placeholder="বার্তা লিখুন…" aria-label="বার্তা লিখুন" disabled />
            <button className="btn btnPrimary" disabled title="লগ ইন প্রয়োজন">
              পাঠান
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
