import { announcement } from "@/config/public-site";

export function AnnouncementBar() {
  if (!announcement.visible) return null;

  return (
    <aside className="announcement" aria-label="اطلاعیه">
      <div className="ui-container announcement__content">
        <p>{announcement.text}</p>
      </div>
    </aside>
  );
}
