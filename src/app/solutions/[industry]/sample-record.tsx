"use client";

import { useState } from "react";
import { FileText } from "lucide-react";
import { examples, type Example } from "../../industries";
import home from "../../home.module.css";
import styles from "./solution.module.css";

type SampleProps = {
  slug: Example["slug"];
  service: string;
  interval: string;
  note: string;
};

const sections = ["Overview", "Maintenance", "Documents"] as const;

export function SampleRecord({ slug, service, interval, note }: SampleProps) {
  const [selected, setSelected] = useState<typeof sections[number]>("Overview");
  const asset = examples.find(item => item.slug === slug)!;
  const details = [
    ["Location", asset.location],
    [asset.field, asset.value],
    ["Assigned to", asset.status === "Assigned" ? "Aditi Rao" : "Unassigned"],
    ["Last service", "18 Nov 2026"],
  ];

  return (
    <div className={styles.record}>
      <div className={styles.recordHeading}>
        <asset.icon size={25} />
        <div>
          <small>Sample record · {asset.tag}</small>
          <h3>{asset.name}</h3>
        </div>
        <span className={home.status} data-status={asset.status}>{asset.status}</span>
      </div>
      <div role="group" aria-label="Sample record sections" className={styles.controls}>
        {sections.map(label => (
          <button key={label} type="button" aria-pressed={selected === label} onClick={() => setSelected(label)}>
            {label}
          </button>
        ))}
      </div>
      <div aria-live="polite" className={styles.body}>
        {selected === "Overview" && (
          <dl>
            {details.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        )}
        {selected === "Maintenance" && (
          <>
            <h4>{service}</h4>
            <p>Completed 18 Nov 2026 · {interval}</p>
            <p>{note}</p>
          </>
        )}
        {selected === "Documents" && (
          <div className="flex items-center gap-3">
            <FileText size={26} />
            <div>
              <h4>{asset.document}</h4>
              <p>PDF · {asset.tag} · Sample attachment</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
