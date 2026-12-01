import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Lock, Mail, Music, UserRound } from 'lucide-react';

const API_BASE = `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/v1`;

interface RegisterResponse {
  accessToken?: string;
  message?: string | string[];
}

export function Signup() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE}/auth/user/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = (await response.json()) as RegisterResponse;

      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join('. ')
          : data.message;
        throw new Error(message || 'No se pudo crear la cuenta.');
      }

      if (!data.accessToken) {
        throw new Error('La respuesta del servidor no contiene una sesión válida.');
      }

      localStorage.setItem('accessToken', data.accessToken);
      navigate('/dashboard', { replace: true });
    } catch (submitError) {
      setError(
        submitError instanceof TypeError
          ? 'No se pudo conectar con el servidor. Intenta de nuevo cuando tengas conexión.'
          : submitError instanceof Error
            ? submitError.message
            : 'No se pudo crear la cuenta.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '0.75rem 1rem 0.75rem 2.75rem',
    borderRadius: '8px',
    border: '1px solid var(--color-border)',
    backgroundColor: 'var(--color-bg-surface)',
    color: 'var(--color-text-main)',
    fontSize: '0.95rem',
  };

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.5rem',
        backgroundColor: 'var(--color-bg-base)',
        backgroundImage: 'radial-gradient(var(--color-border) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <section className="card" style={{ width: '100%', maxWidth: '440px', padding: '2rem' }}>
        <header style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div
            style={{
              display: 'inline-flex',
              padding: '0.85rem',
              borderRadius: '16px',
              color: 'var(--color-primary)',
              backgroundColor: 'var(--color-bg-base)',
              marginBottom: '0.75rem',
            }}
          >
            <Music size={30} />
          </div>
          <h1 style={{ fontSize: '1.8rem' }}>Crear cuenta</h1>
          <p>Regístrate para consultar e inscribirte a eventos.</p>
        </header>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
          {error && (
            <p
              role="alert"
              style={{
                padding: '0.75rem',
                borderRadius: '8px',
                color: '#991B1B',
                backgroundColor: '#FEE2E2',
                border: '1px solid #F87171',
              }}
            >
              {error}
            </p>
          )}

          <label style={{ display: 'grid', gap: '0.4rem', fontWeight: 600 }}>
            Nombre completo
            <span style={{ position: 'relative' }}>
              <UserRound
                size={18}
                aria-hidden="true"
                style={{ position: 'absolute', left: '0.9rem', top: '0.85rem' }}
              />
              <input
                autoComplete="name"
                maxLength={100}
                minLength={2}
                onChange={(event) => setName(event.target.value)}
                placeholder="Tu nombre"
                required
                style={inputStyle}
                value={name}
              />
            </span>
          </label>

          <label style={{ display: 'grid', gap: '0.4rem', fontWeight: 600 }}>
            Correo electrónico
            <span style={{ position: 'relative' }}>
              <Mail
                size={18}
                aria-hidden="true"
                style={{ position: 'absolute', left: '0.9rem', top: '0.85rem' }}
              />
              <input
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="tu@correo.com"
                required
                style={inputStyle}
                type="email"
                value={email}
              />
            </span>
          </label>

          <label style={{ display: 'grid', gap: '0.4rem', fontWeight: 600 }}>
            Contraseña (mínimo 8 caracteres)
            <span style={{ position: 'relative' }}>
              <Lock
                size={18}
                aria-hidden="true"
                style={{ position: 'absolute', left: '0.9rem', top: '0.85rem' }}
              />
              <input
                autoComplete="new-password"
                maxLength={72}
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                required
                style={inputStyle}
                type="password"
                value={password}
              />
            </span>
          </label>

          <label style={{ display: 'grid', gap: '0.4rem', fontWeight: 600 }}>
            Confirmar contraseña
            <span style={{ position: 'relative' }}>
              <Lock
                size={18}
                aria-hidden="true"
                style={{ position: 'absolute', left: '0.9rem', top: '0.85rem' }}
              />
              <input
                autoComplete="new-password"
                maxLength={72}
                minLength={8}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                style={inputStyle}
                type="password"
                value={confirmPassword}
              />
            </span>
          </label>

          <button className="btn-primary" disabled={isLoading} type="submit">
            {isLoading ? (
              <>
                <Loader2 size={18} /> Creando cuenta…
              </>
            ) : (
              <>
                Crear cuenta <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.25rem' }}>
          ¿Ya tienes cuenta?{' '}
          <button
            onClick={() => navigate('/login')}
            style={{
              padding: 0,
              border: 0,
              background: 'none',
              color: 'var(--color-primary-dark)',
              fontWeight: 700,
            }}
            type="button"
          >
            Iniciar sesión
          </button>
        </p>
        <p style={{ textAlign: 'center', marginTop: '0.5rem' }}>
          <button
            onClick={() => navigate('/')}
            style={{
              padding: 0,
              border: 0,
              background: 'none',
              color: 'var(--color-text-muted)',
            }}
            type="button"
          >
            Volver al sitio
          </button>
        </p>
      </section>
    </main>
  );
}
