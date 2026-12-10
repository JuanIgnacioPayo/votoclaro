import { Link } from 'react-router-dom';

export default function Logo({ size = 'md' }) {
  const text = size === 'lg' ? 'text-3xl' : 'text-xl';
  return (
    <Link to="/" className="inline-flex items-center gap-2" aria-label="VotoClaro inicio">
      <img src="/favicon.svg" alt="" className={size === 'lg' ? 'h-9 w-9' : 'h-7 w-7'} />
      <span className={`${text} font-extrabold tracking-tight text-white`}>
        Voto<span className="text-gradient">Claro</span>
      </span>
    </Link>
  );
}
