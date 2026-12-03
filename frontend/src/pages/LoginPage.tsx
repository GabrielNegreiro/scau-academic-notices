import { useEffect, useState } from 'react';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { BrandMark } from '../components/AppShell';
import { useAuth } from '../hooks/useAuth';
import { errorMessage } from '../lib/http';

const loginSchema = z.object({
  email: z.email('Informe um e-mail válido').trim(),
  senha: z.string().min(1, 'Informe sua senha'),
});
type LoginInput = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { user, ready, login, message, dismissMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState('');
  const [passwordChanged] = useState(() => sessionStorage.getItem('scau_password_changed') === '1');
  useEffect(() => { if (passwordChanged) sessionStorage.removeItem('scau_password_changed'); }, [passwordChanged]);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema), defaultValues: { email: '', senha: '' },
  });
  const destination = typeof location.state === 'object' && location.state && 'from' in location.state
    && typeof location.state.from === 'string' && location.state.from.startsWith('/')
    && !location.state.from.startsWith('//') ? location.state.from : '/avisos';
  if (!ready) return <div className="min-h-screen grid place-items-center" role="status">Verificando sessão…</div>;
  if (user) return <Navigate to={user.deveAlterarSenha ? '/alterar-senha' : user.perfil === 'ADMIN' ? '/admin' : '/avisos'} replace />;

  const submit = async ({ email, senha }: LoginInput) => {
    setApiError(''); dismissMessage();
    try {
      const identity = await login(email, senha);
      navigate(identity.deveAlterarSenha ? '/alterar-senha' : identity.perfil === 'ADMIN' ? '/admin' : destination, { replace: true });
    } catch (error) {
      setApiError(errorMessage(error));
    }
  };

  return <main className="login-page">
    <section className="login-aside" aria-label="Sobre o SCAU">
      <div className="login-aside-inner">
        <div className="login-brand"><BrandMark /><span>SCAU</span></div>
        <div className="login-message"><span className="login-kicker">CONEXÃO COM A COMUNIDADE UNIVERSITÁRIA</span>
          <h1>Informação que chega <em>mais longe.</em></h1>
          <p>Um espaço único para acompanhar os comunicados que fazem parte da vida acadêmica.</p>
          <div className="login-feature"><ShieldCheck size={21} /><span>Comunicados institucionais, organizados e confiáveis.</span></div>
        </div>
        <div className="login-aside-footer">Sistema Centralizado de Avisos Universitários <span>·</span> Projeto acadêmico UFPI</div>
      </div>
      <div className="login-orbit login-orbit-one" /><div className="login-orbit login-orbit-two" />
    </section>
    <section className="login-form-side">
      <div className="login-form-wrap">
        <div className="login-mobile-brand"><BrandMark /><strong>SCAU</strong></div>
        <div className="login-form-heading"><span className="eyebrow">BEM-VINDO DE VOLTA</span><h2>Entre na sua conta</h2><p>Use suas credenciais para acessar os avisos universitários.</p></div>
        {(message || apiError) && <div className="notice notice-error" role="alert">{apiError || message}</div>}
        {location.state && typeof location.state === 'object' && 'registered' in location.state && location.state.registered && <div className="notice" role="status">Conta criada. Entre com suas credenciais.</div>}
        {passwordChanged && <div className="notice" role="status">Senha alterada. Entre com a nova senha.</div>}
        <form onSubmit={handleSubmit(submit)} noValidate className="login-form">
          <div className="field"><label htmlFor="login-email">E-mail</label><div className="input-icon"><Mail size={18} /><input id="login-email" type="email" autoComplete="username" placeholder="seu.email@universidade.br" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'login-email-error' : undefined} {...register('email')} /></div>{errors.email && <span className="field-error" id="login-email-error">{errors.email.message}</span>}</div>
          <div className="field"><label htmlFor="login-password">Senha</label><div className="input-icon"><LockKeyhole size={18} /><input id="login-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Digite sua senha" aria-invalid={!!errors.senha} aria-describedby={errors.senha ? 'login-password-error' : undefined} {...register('senha')} /><button type="button" className="input-end-button" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{errors.senha && <span className="field-error" id="login-password-error">{errors.senha.message}</span>}</div>
          <button className="btn btn-primary login-button" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Entrando…' : <>Entrar <ArrowRight size={18} /></>}</button>
        </form>
        <p className="login-footnote">Acesso destinado à comunidade universitária autorizada.</p>
        <p className="login-footnote">Não possui uma conta? <Link to="/cadastro">Cadastre-se.</Link></p>
      </div>
    </section>
  </main>;
}
