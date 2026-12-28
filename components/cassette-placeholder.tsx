export function CassettePlaceholder() {
  return (
    <div className="vintage-cassette-fallback" aria-hidden="true">
      <div className="vintage-cassette-fallback__label">
        <b>charmix</b>
        <span>SIDE A</span>
        <div className="vintage-cassette-fallback__stripes" />
        <div className="vintage-cassette-fallback__window">
          <i />
          <i />
        </div>
      </div>
    </div>
  );
}
