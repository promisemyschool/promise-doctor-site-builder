'use client';
export default function Error({ reset }: { reset: () => void }) {
  return (<main className="narrow"><div className="card empty"><h2>Something went wrong</h2><p>Your saved data is safe.</p><button onClick={reset}>Try again</button></div></main>);
}
