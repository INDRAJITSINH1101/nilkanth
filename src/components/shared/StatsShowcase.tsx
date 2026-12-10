export function StatsShowcase({
  years = "54+",
  projects = "250+",
  divisions = "4",
  disciplines = "30",
}: {
  years?: string;
  projects?: string;
  divisions?: string;
  disciplines?: string;
}) {
  const items = [
    { val: years, label: "Years Since 1972" },
    { val: projects, label: "Delivered Landmarks" },
    { val: divisions, label: "Integrated Divisions" },
    { val: disciplines, label: "Specialized Disciplines" },
  ];

  return (
    <section className="stats-ribbon" aria-label="Firm track record">
      <div className="container">
        <div className="stats-ribbon-grid">
          {items.map((item) => (
            <div className="stat-box" key={item.label}>
              <div className="stat-val">{item.val}</div>
              <div className="stat-desc">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
