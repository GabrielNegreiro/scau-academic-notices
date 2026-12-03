import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Eye, EyeOff, UserRoundPlus } from 'lucide-react';
import { BrandMark } from '../components/AppShell';
import { useAuth } from '../hooks/useAuth';
import { errorMessage, http } from '../lib/http';

const schema = z.object({
  nome: z.string().trim().min(3, 'Informe seu nome completo').max(120),
  email: z.string().trim().toLowerCase().pipe(z.email('Informe um e-mail válido')),
  senha: z.string().min(8, 'Use pelo menos 8 caracteres')
    .refine((value) => new TextEncoder().encode(value).length <= 72, 'Use no máximo 72 bytes em UTF-8'),
  confirmacao: z.string().min(1, 'Confirme a senha'),
}).refine((value) => value.senha === value.confirmacao,
  { path: ['confirmacao'], message: 'As senhas não coincidem' });
type RegisterInput = z.infer<typeof schema>;

export function RegisterPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [visible, setVisible] = useState(false);
  const [apiError, setApiError] = useState('');
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<RegisterInput>({
    resolver: zodResolver(schema), defaultValues: { nome: '', email: '', senha: '', confirmacao: '' },
  });
  if (!ready) return <div role="status">Verificando sessão…</div>;
  if (user) return <Navigate to={user.perfil === 'ADMIN' ? '/admin' : '/avisos'} replace />;
  const submit = async (values: RegisterInput) => {
    setApiError('');
    try {
      await http('/auth/register', { method: 'POST', authenticated: false,
        body: { nome: values.nome, email: values.email, senha: values.senha } });
      setValue('senha', ''); setValue('confirmacao', '');
      navigate('/login', { replace: true, state: { registered: true } });
    } catch (error) {
      setValue('senha', ''); setValue('confirmacao', '');
      setApiError(errorMessage(error));
    }
  };
  return <main className="login-page register-page">
    <section className="login-aside" aria-label="Sobre o SCAU"><div className="login-aside-inner">
      <div className="login-brand"><BrandMark /><span>SCAU</span></div>
      <div className="login-message"><span className="login-kicker">FAÇA PARTE DA COMUNIDADE</span>
        <h1>Seus avisos em <em>um só lugar.</em></h1>
        <p>Crie sua conta de estudante para acompanhar comunicados oficiais da universidade.</p></div>
      <div className="login-aside-footer">Sistema Centralizado de Avisos Universitários · Projeto acadêmico UFPI</div>
    </div></section>
    <section className="login-form-side"><div className="login-form-wrap">
      <div className="login-mobile-brand"><BrandMark /><strong>SCAU</strong></div>
      <div className="login-form-heading"><span className="eyebrow">CADASTRO DE ESTUDANTE</span><h2>Crie sua conta</h2>
        <p>Preencha seus dados para consultar os avisos universitários.</p></div>
      {apiError && <div className="notice notice-error" role="alert">{apiError}</div>}
      <form className="login-form" onSubmit={handleSubmit(submit)} noValidate>
        <div className="field"><label htmlFor="register-name">Nome completo</label><input id="register-name" autoComplete="name" {...register('nome')} />{errors.nome && <span className="field-error">{errors.nome.message}</span>}</div>
        <div className="field"><label htmlFor="register-email">E-mail</label><input id="register-email" type="email" autoComplete="email" {...register('email')} />{errors.email && <span className="field-error">{errors.email.message}</span>}</div>
        <div className="field"><label htmlFor="register-password">Senha</label><div className="input-icon"><input id="register-password" type={visible ? 'text' : 'password'} autoComplete="new-password" {...register('senha')} /><button type="button" className="input-end-button" aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{errors.senha && <span className="field-error">{errors.senha.message}</span>}</div>
        <p className="field-hint">Use de 8 a 72 bytes em UTF-8. Não reutilize senhas de outros serviços.</p>
        <div className="field"><label htmlFor="register-confirm">Confirme a senha</label><input id="register-confirm" type="password" autoComplete="new-password" {...register('confirmacao')} />{errors.confirmacao && <span className="field-error">{errors.confirmacao.message}</span>}</div>
        <button className="btn btn-primary login-button" disabled={isSubmitting}><UserRoundPlus size={18} />{isSubmitting ? 'Criando conta…' : 'Criar conta'}</button>
      </form><Link className="text-action register-back" to="/login"><ArrowLeft size={16} /> Voltar ao login</Link>
    </div></section>
  </main>;
}
