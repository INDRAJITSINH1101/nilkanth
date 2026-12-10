export default function Loading() {
  return (
    <div className="container section-padding" aria-busy="true" aria-label="Loading page content">
      <div className="ui-skeleton" style={{ height: "42px", width: "45%", marginBottom: "1rem" }} />
      <div className="ui-skeleton" style={{ height: "20px", width: "70%", marginBottom: "2.5rem" }} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.5rem" }}>
        {[1, 2, 3].map((n) => (
          <div key={n} className="ui-skeleton" style={{ height: "290px" }} />
        ))}
      </div>
    </div>
  );
}
