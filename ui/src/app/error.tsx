export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container empty-state">
      <p className="eyebrow">Let’s try that again</p>
      <h1>Something didn’t load.</h1>
      <p>The store could not load this page. Try loading this section again.</p>
      <button className="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
