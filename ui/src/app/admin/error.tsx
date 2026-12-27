export default function Error({ reset }: { reset: () => void }) {
  return (
    <section className="panel form-stack">
      <h1>This section could not be loaded.</h1>
      <p>Try loading the section again.</p>
      <button className="button" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
