import { useState } from 'react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BellRing, Building2, ChevronRight, LayoutDashboard, LogOut, Menu, Plus, Rows3, ShieldCheck, Users, X } from 'lucide-react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../hooks/useAuth';
import { noticesApi, noticeKeys } from '../features/avisos/api';

function Mark({ compact = false }: { compact?: boolean }) {
  return <span className={`mark ${compact ? 'mark-small' : ''}`} aria-hidden="true"><BellRing size={compact ? 20 : 23} strokeWidth={2.2} /></span>;
}

export function AppShell({ children, title, eyebrow }: { children: ReactNode; title: string; eyebrow?: string }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const sectors = useQuery({ queryKey: noticeKeys.sectors,
    queryFn: ({ signal }) => noticesApi.sectors(signal), enabled: !!user?.setorId && !user?.deveAlterarSenha, staleTime: 5 * 60_000 });
  const sector = sectors.data?.data.find((item) => item.id === user?.setorId);
  const links = [
    { to: '/avisos', label: 'Avisos universitários', icon: Rows3 },
    ...(user?.perfil === 'SETOR' ? [
      { to: '/gerenciamento', label: 'Gerenciar avisos', icon: ShieldCheck },
      { to: '/gerenciamento/novo', label: 'Publicar aviso', icon: Plus },
    ] : []),
    ...(user?.perfil === 'ADMIN' ? [
      { to: '/admin', label: 'Painel administrativo', icon: LayoutDashboard },
      { to: '/admin/setores', label: 'Gerenciar setores', icon: Building2 },
      { to: '/admin/setores/novo', label: 'Cadastrar setor', icon: Plus },
      { to: '/admin/usuarios', label: 'Gerenciar usuários', icon: Users },
      { to: '/admin/responsaveis/novo', label: 'Cadastrar responsável', icon: ShieldCheck },
    ] : []),
  ];
  const leave = () => { logout(); navigate('/login', { replace: true }); };

  return <div className="app-frame">
    {menuOpen && <button className="mobile-backdrop" aria-label="Fechar menu" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`} aria-label="Navegação principal">
      <div className="sidebar-top">
        <Link to="/avisos" className="brand" onClick={() => setMenuOpen(false)}>
          <Mark />
          <span><strong>SCAU</strong><small>Central de avisos</small></span>
        </Link>
        <button className="icon-button mobile-close" aria-label="Fechar menu" onClick={() => setMenuOpen(false)}><X size={20} /></button>
      </div>
      <div className="sidebar-caption">MENU PRINCIPAL</div>
      <nav className="sidebar-nav">
        {links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to !== '/avisos'}
          onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'nav-item-active' : ''}`}>
          <Icon size={19} strokeWidth={1.9} /><span>{label}</span>{location.pathname === to && <ChevronRight size={16} className="ml-auto" />}
        </NavLink>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-note"><span className="note-dot" />Informação institucional em um só lugar.</div>
        <div className="sidebar-user">
          <div className="avatar">{user?.nome.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0"><strong className="truncate block">{user?.nome}</strong><small>{user?.perfil === 'SETOR' ? sector?.sigla || 'Setor' : user?.perfil === 'ADMIN' ? 'Admin' : 'Aluno'}</small></div>
          <button className="icon-button ml-auto" title="Sair" aria-label="Sair" onClick={leave}><LogOut size={18} /></button>
        </div>
      </div>
    </aside>
    <div className="main-column">
      <header className="topbar">
        <button className="icon-button mobile-menu" aria-label="Abrir menu" onClick={() => setMenuOpen(true)}><Menu size={23} /></button>
        <div className="topbar-breadcrumb"><span>SCAU</span><ChevronRight size={15} /><strong>{title}</strong></div>
        <div className="topbar-right"><span className="topbar-context">{user?.perfil === 'SETOR' ? sector?.nome || 'Setor institucional' : user?.perfil === 'ADMIN' ? 'Área administrativa' : 'Área do aluno'}</span><span className="topbar-avatar">{user?.nome.slice(0, 1).toUpperCase()}</span></div>
      </header>
      <main className="page-content" id="conteudo">
        <div className="page-heading"><span className="eyebrow">{eyebrow || 'COMUNICADOS INSTITUCIONAIS'}</span><h1>{title}</h1></div>
        {children}
      </main>
      <footer className="app-footer">SCAU · Sistema Centralizado de Avisos Universitários <span>Projeto acadêmico UFPI</span></footer>
    </div>
  </div>;
}

export function BrandMark() { return <Mark compact />; }
