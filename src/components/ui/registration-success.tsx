import Image from "next/image";
import bee from "../../../images/bee.png";
import { LinkButton } from "./actions";
import styles from "./registration-success.module.css";

type Destination = { href: string; label: string };
export function RegistrationSuccess({
  title,
  description,
  reassurance,
  primary,
  secondary,
}: {
  title: string;
  description: string;
  reassurance: string;
  primary: Destination;
  secondary?: Destination;
}) {
  return (
    <div className={styles.success} role="status">
      <div className={styles.mark} aria-hidden="true">
        <Image src={bee} alt="" width={78} height={63} />
        <span>✓</span>
      </div>
      <h1 id="login-title">{title}</h1>
      {description && <p>{description}</p>}
      <strong>{reassurance}</strong>
      <LinkButton size="large" href={primary.href}>
        {primary.label}
      </LinkButton>
      {secondary && (
        <LinkButton variant="outline" href={secondary.href}>
          {secondary.label}
        </LinkButton>
      )}
    </div>
  );
}
