import Link from 'next/link';
export default function NotFound() {
  return (<main className="narrow"><div className="card empty"><h2>Page not found</h2><Link className="btn" href="/">Go to dashboard</Link></div></main>);
}
