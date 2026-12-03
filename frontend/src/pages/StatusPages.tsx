import { ArrowLeft, House, ShieldX } from 'lucide-react';
import { Link } from 'react-router';

export function ForbiddenPage() {
  return <main className="status-page"><span className="status-icon"><ShieldX size={31} /></span><span className="eyebrow">ERRO 403</span><h1>Acesso não autorizado</h1>
    <p>Esta área está disponível apenas para usuários do setor responsável.</p><Link className="btn btn-primary" to="/avisos"><ArrowLeft size={17} /> Voltar aos avisos</Link></main>;
}

export function NotFoundPage() {
  return <main className="status-page"><span className="status-icon"><House size={31} /></span><span className="eyebrow">ERRO 404</span><h1>Página não encontrada</h1>
    <p>O endereço acessado não corresponde a uma página do SCAU.</p><Link className="btn btn-primary" to="/avisos"><ArrowLeft size={17} /> Ir para os avisos</Link></main>;
}
