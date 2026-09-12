type ContactBranch = {
  id: string;
  title: string;
  shortDescription: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  businessHours: string | null;
  mapUrl: string | null;
};

function ContactIcon({ kind }: { kind: "phone" | "email" | "location" }) {
  const path =
    kind === "phone"
      ? "M6.6 10.8a15.5 15.5 0 0 0 6.6 6.6l2.2-2.2c.3-.3.8-.4 1.2-.2 1.3.5 2.7.8 4.1.8.7 0 1.3.6 1.3 1.3V21c0 .7-.6 1.3-1.3 1.3C10.2 22.3 1.7 13.8 1.7 3.3 1.7 2.6 2.3 2 3 2h3.7C7.4 2 8 2.6 8 3.3c0 1.4.3 2.8.8 4.1.1.4 0 .9-.3 1.2l-1.9 2.2Z"
      : kind === "email"
        ? "M3 5h18v14H3V5Zm1.5 1.5 7.5 6 7.5-6M4.5 17.5l5.2-5m9.8 5-5.2-5"
        : "M12 22s7-6.2 7-13a7 7 0 1 0-14 0c0 6.8 7 13 7 13Zm0-10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z";
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={path} />
    </svg>
  );
}

export function ContactLocations({ branches }: { branches: ContactBranch[] }) {
  const direct = branches.flatMap((branch) => [
    ...(branch.phone
      ? [
          {
            key: `${branch.id}-phone`,
            kind: "phone" as const,
            title: `تماس با ${branch.title}`,
            value: branch.phone,
            href: `tel:${branch.phone}`,
          },
        ]
      : []),
    ...(branch.email
      ? [
          {
            key: `${branch.id}-email`,
            kind: "email" as const,
            title: `ایمیل ${branch.title}`,
            value: branch.email,
            href: `mailto:${branch.email}`,
          },
        ]
      : []),
  ]);
  return (
    <>
      <section className="contact-quick" aria-labelledby="contact-quick-title">
        <div className="contact-section-heading">
          <p className="home-eyebrow">راه سریع ارتباط</p>
          <h2 id="contact-quick-title">چطور می‌توانیم کمک کنیم؟</h2>
        </div>
        {direct.length ? (
          <div className="contact-quick__grid">
            {direct.map((item) => (
              <a className="contact-method" href={item.href} key={item.key}>
                <span className="contact-method__icon">
                  <ContactIcon kind={item.kind} />
                </span>
                <span>
                  <strong>{item.title}</strong>
                  <bdi dir="ltr">{item.value}</bdi>
                </span>
                <span className="contact-method__action">
                  {item.kind === "phone" ? "تماس" : "ارسال ایمیل"}
                </span>
              </a>
            ))}
          </div>
        ) : (
          <p className="contact-empty-note">
            راه تماس مستقیم تأییدشده هنوز منتشر نشده است؛ می‌توانید درخواستتان
            را از فرم زیر ثبت کنید.
          </p>
        )}
      </section>
      {branches.length ? (
        <section
          className="contact-locations"
          aria-labelledby="contact-locations-title"
        >
          <div className="contact-section-heading">
            <p className="home-eyebrow">دسترسی حضوری</p>
            <h2 id="contact-locations-title">شعب و اطلاعات مراجعه</h2>
          </div>
          <div className="contact-locations__grid">
            {branches.map((branch) => (
              <article className="contact-location" key={branch.id}>
                <span className="contact-location__icon">
                  <ContactIcon kind="location" />
                </span>
                <div>
                  <h3>{branch.title}</h3>
                  {branch.shortDescription ? (
                    <p>{branch.shortDescription}</p>
                  ) : null}
                  {branch.address ? (
                    <address>
                      <strong>نشانی</strong>
                      {branch.address}
                    </address>
                  ) : null}
                  <dl>
                    {branch.phone ? (
                      <>
                        <dt>تلفن</dt>
                        <dd>
                          <a href={`tel:${branch.phone}`}>
                            <bdi dir="ltr">{branch.phone}</bdi>
                          </a>
                        </dd>
                      </>
                    ) : null}
                    {branch.email ? (
                      <>
                        <dt>ایمیل</dt>
                        <dd>
                          <a href={`mailto:${branch.email}`}>
                            <bdi dir="ltr">{branch.email}</bdi>
                          </a>
                        </dd>
                      </>
                    ) : null}
                    {branch.businessHours ? (
                      <>
                        <dt>ساعات پاسخ‌گویی</dt>
                        <dd>{branch.businessHours}</dd>
                      </>
                    ) : null}
                  </dl>
                  {branch.mapUrl ? (
                    <a
                      className="contact-location__map"
                      href={branch.mapUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      مسیریابی
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}
